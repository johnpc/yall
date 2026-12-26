import {
  DeleteCommand,
  GetCommand,
  PutCommand,
  type DynamoDBDocumentClient,
} from '@aws-sdk/lib-dynamodb';
import { ownedBy, queryAll } from '../queryAll';

/** What an app was allowed to do: act on one host's events, through one client, until it expires. */
export interface Grant {
  kind: 'code' | 'access' | 'refresh';
  owner: string;
  /** The host's name, for "hosted by". */
  hostName: string;
  clientId: string;
  /** Codes only: what the token request has to match. */
  callback?: string;
  challenge?: string;
}

/** `id` is the hash of the secret; `expiresAt` is in seconds, for DynamoDB to clear old rows. */
export type GrantRow = Grant & { id: string; expiresAt: number };

export const grantTable = (db: DynamoDBDocumentClient, TableName: string) => ({
  async save(Item: GrantRow): Promise<void> {
    await db.send(new PutCommand({ TableName, Item }));
  },
  async get(id: string): Promise<GrantRow | undefined> {
    const { Item } = await db.send(
      new GetCommand({ TableName, Key: { id }, ConsistentRead: true }),
    );
    return Item as GrantRow | undefined;
  },
  /** Resolves to the row it removed. Of two racing calls, only one gets it. */
  async remove(id: string): Promise<GrantRow | undefined> {
    const { Attributes } = await db.send(
      new DeleteCommand({ TableName, Key: { id }, ReturnValues: 'ALL_OLD' }),
    );
    return Attributes as GrantRow | undefined;
  },
  byOwner: (owner: string) => queryAll<GrantRow>(db, ownedBy(owner, TableName, 'byOwner')),
});
