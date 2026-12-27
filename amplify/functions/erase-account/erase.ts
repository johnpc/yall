import {
  AdminDeleteUserCommand,
  type CognitoIdentityProviderClient,
} from '@aws-sdk/client-cognito-identity-provider';
import { DeleteObjectCommand, type S3Client } from '@aws-sdk/client-s3';
import { DeleteCommand, type DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { ownedBy, queryAll } from '../../../server/queryAll';

/** Who is leaving, as the token names them. AppSync records ownership as `<sub>::<username>`. */
export interface Account {
  sub: string;
  username: string;
}

export const ownerOf = ({ sub, username }: Account): string => `${sub}::${username}`;

interface Tables {
  events: string;
  rsvps: string;
  guests: string;
  grants: string;
  devices: string;
}

interface Deps {
  db: DynamoDBDocumentClient;
  s3: S3Client;
  cognito: CognitoIdentityProviderClient;
  tables: Tables;
  bucket: string;
  userPoolId: string;
  /** Removes yall from the host's Apple Account; nothing to do for hosts who never used it. */
  unlinkApple: (sub: string) => Promise<void>;
}

/** Enough of a row to delete it, and to find its banner. */
interface Row {
  id: string;
  eventId?: string;
  bannerKey?: string;
}

const byId = ({ id }: Row) => ({ id });
const byEvent = ({ eventId, id }: Row) => ({ eventId, id });

/**
 * Erases one host. Connected apps go first, so none can add an event while the rest goes; the
 * sign-in goes last, so a failure part-way leaves an account that can try again.
 */
export function createEraser({ db, s3, cognito, tables, bucket, userPoolId, unlinkApple }: Deps) {
  const drop = (TableName: string, Key: Record<string, string | undefined>) =>
    db.send(new DeleteCommand({ TableName, Key }));
  const dropAll = async (
    table: string,
    index: string,
    owner: string,
    keyOf: (row: Row) => Record<string, string | undefined>,
  ): Promise<Row[]> => {
    const rows = await queryAll<Row>(db, ownedBy(owner, table, index));
    await Promise.all(rows.map((row) => drop(table, keyOf(row))));
    return rows;
  };
  const dropBanner = (Key: string) => s3.send(new DeleteObjectCommand({ Bucket: bucket, Key }));

  return async (account: Account): Promise<void> => {
    const owner = ownerOf(account);
    await dropAll(tables.grants, 'byOwner', owner, byId);
    await dropAll(tables.devices, 'byOwner', owner, byId);
    const events = await dropAll(tables.events, 'eventsByOwnerAndStartsAt', owner, byId);
    await Promise.all(
      events.flatMap(({ bannerKey }) => (bannerKey ? [dropBanner(bannerKey)] : [])),
    );
    await dropAll(tables.rsvps, 'rsvpsByOwner', owner, byEvent);
    await dropAll(tables.guests, 'guestsByOwner', owner, byEvent);
    await unlinkApple(account.sub);
    await cognito.send(
      new AdminDeleteUserCommand({ UserPoolId: userPoolId, Username: account.username }),
    );
  };
}
