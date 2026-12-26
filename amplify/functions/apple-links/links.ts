import {
  DeleteCommand,
  PutCommand,
  QueryCommand,
  type DynamoDBDocumentClient,
} from '@aws-sdk/lib-dynamodb';
import { refreshTokenFor, revoke, type AppleKey, type ClientName } from './apple';

interface Link {
  host: string;
  client: ClientName;
  token: string;
}

const TRIES = 3;

/** Links by host, one for each way they signed in: the app, the website. */
export function createLinks(db: DynamoDBDocumentClient, TableName: string, key: AppleKey) {
  const unlinkOne = async ({ host, client, token }: Link): Promise<void> => {
    for (let attempt = 1; attempt <= TRIES; attempt += 1) {
      const error = await revoke(client, token, key).then(
        () => null,
        (reason: Error) => reason,
      );
      if (!error) break;
      console.error(`Unlinking ${client}, try ${attempt} of ${TRIES}:`, error.message);
    }
    // Gone either way: the account is being deleted, and keeping the token would outlive it.
    await db.send(new DeleteCommand({ TableName, Key: { host, client } }));
  };

  return {
    async link(host: string, client: ClientName, code: string): Promise<void> {
      const Item: Link = { host, client, token: await refreshTokenFor(client, code, key) };
      await db.send(new PutCommand({ TableName, Item }));
    },
    async unlink(host: string): Promise<void> {
      const { Items = [] } = await db.send(
        new QueryCommand({
          TableName,
          KeyConditionExpression: '#host = :host',
          ExpressionAttributeNames: { '#host': 'host' },
          ExpressionAttributeValues: { ':host': host },
        }),
      );
      await Promise.all((Items as Link[]).map(unlinkOne));
    },
  };
}
