import {
  GetCommand,
  PutCommand,
  paginateQuery,
  type DynamoDBDocumentClient,
} from '@aws-sdk/lib-dynamodb';
import type { EventItem, RsvpItem } from './items';

export interface TableNames {
  eventTable: string;
  rsvpTable: string;
}

/** The two tables behind AppSync. Reads are strongly consistent, so guests see their own reply at once. */
export function connectTables(db: DynamoDBDocumentClient, { eventTable, rsvpTable }: TableNames) {
  const get = async (TableName: string, Key: Record<string, string>) =>
    (await db.send(new GetCommand({ TableName, Key, ConsistentRead: true }))).Item;

  return {
    event: async (slug: string) => (await get(eventTable, { id: slug })) as EventItem | undefined,
    rsvp: async (slug: string, id: string) =>
      (await get(rsvpTable, { eventId: slug, id })) as RsvpItem | undefined,
    async rsvps(slug: string): Promise<RsvpItem[]> {
      const query = {
        TableName: rsvpTable,
        ConsistentRead: true,
        KeyConditionExpression: 'eventId = :slug',
        ExpressionAttributeValues: { ':slug': slug },
      };
      const items: RsvpItem[] = [];
      for await (const page of paginateQuery({ client: db }, query))
        items.push(...((page.Items ?? []) as RsvpItem[]));
      return items;
    },
    async save(item: RsvpItem): Promise<void> {
      await db.send(new PutCommand({ TableName: rsvpTable, Item: item }));
    },
  };
}
