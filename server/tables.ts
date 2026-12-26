import { GetCommand, PutCommand, type DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import type { EventItem, GuestItem, RsvpItem } from './items';
import { queryAll } from './queryAll';

export interface TableNames {
  eventTable: string;
  rsvpTable: string;
  /** Older backends have no guest list. */
  guestTable?: string;
}

/** The two tables behind AppSync. Reads are strongly consistent, so guests see their own reply at once. */
export function connectTables(
  db: DynamoDBDocumentClient,
  { eventTable, rsvpTable, guestTable }: TableNames,
) {
  const get = async (TableName: string, Key: Record<string, string>) =>
    (await db.send(new GetCommand({ TableName, Key, ConsistentRead: true }))).Item;

  const ofEvent = <Row>(TableName: string, slug: string) =>
    queryAll<Row>(db, {
      TableName,
      ConsistentRead: true,
      KeyConditionExpression: 'eventId = :slug',
      ExpressionAttributeValues: { ':slug': slug },
    });

  return {
    event: async (slug: string) => (await get(eventTable, { id: slug })) as EventItem | undefined,
    rsvp: async (slug: string, id: string) =>
      (await get(rsvpTable, { eventId: slug, id })) as RsvpItem | undefined,
    /** The invited guest behind a personal link's key. */
    guest: async (slug: string, id: string) =>
      guestTable
        ? ((await get(guestTable, { eventId: slug, id })) as GuestItem | undefined)
        : undefined,
    /** The host's guest list. Its ids are the secrets in personal links: they never leave the server. */
    guests: async (slug: string) => (guestTable ? ofEvent<GuestItem>(guestTable, slug) : []),
    /** Everyone's replies to one event. */
    rsvps: (slug: string) => ofEvent<RsvpItem>(rsvpTable, slug),
    async save(item: RsvpItem): Promise<void> {
      await db.send(new PutCommand({ TableName: rsvpTable, Item: item }));
    },
  };
}
