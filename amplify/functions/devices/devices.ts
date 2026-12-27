import {
  DeleteCommand,
  GetCommand,
  PutCommand,
  type DynamoDBDocumentClient,
} from '@aws-sdk/lib-dynamodb';
import { ownedBy, queryAll } from '../../../server/queryAll';

/** `id` is the device's push token, so a phone belongs to whoever signed in on it last. */
interface Device {
  id: string;
  owner: string;
}

/** What Apple's tokens look like. */
const TOKEN = /^[0-9a-f]{64,200}$/i;

export function createDevices(db: DynamoDBDocumentClient, TableName: string) {
  const drop = (id: string) => db.send(new DeleteCommand({ TableName, Key: { id } }));
  return {
    async remember(owner: string, id: string): Promise<void> {
      if (!TOKEN.test(id)) throw new Error('Not a push token');
      const Item: Device = { id, owner };
      await db.send(new PutCommand({ TableName, Item }));
    },
    /** Only its own host can have a device forgotten. */
    async forget(owner: string, id: string): Promise<void> {
      const { Item } = await db.send(new GetCommand({ TableName, Key: { id } }));
      if (Item?.owner === owner) await drop(id);
    },
    /** For a device Apple says is gone: the app was deleted, or notifications turned off. */
    drop,
    of: async (owner: string): Promise<string[]> =>
      (await queryAll<Device>(db, ownedBy(owner, TableName, 'byOwner'))).map(({ id }) => id),
  };
}

export type Devices = ReturnType<typeof createDevices>;
