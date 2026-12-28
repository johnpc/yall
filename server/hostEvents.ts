import {
  PutCommand,
  type DynamoDBDocumentClient,
  type PutCommandInput,
} from '@aws-sdk/lib-dynamodb';
import type { Rsvp } from '../shared/invite';
import { newSlug } from '../shared/slug';
import { hostsOwn, toRsvp, type EventItem } from './items';
import { ownedBy, queryAll } from './queryAll';
import { connectTables, type TableNames } from './tables';

/** The parts of an event a host fills in. */
export type EventFields = Omit<
  EventItem,
  'id' | 'owner' | 'createdAt' | 'updatedAt' | '__typename'
>;

/** One host's events, for apps they connected. Every call names the owner, and only theirs answer. */
export function createHostEvents(db: DynamoDBDocumentClient, names: TableNames) {
  const { eventTable } = names;
  const tables = connectTables(db, names);
  /** Writes a whole event, if `rule` holds for the row that's there now. */
  const save = async (Item: EventItem, rule: Partial<PutCommandInput>): Promise<EventItem> => {
    await db.send(new PutCommand({ TableName: eventTable, Item, ...rule }));
    return Item;
  };

  return {
    async get(owner: string, id: string): Promise<EventItem | null> {
      const event = await tables.event(id);
      return event?.owner === owner ? event : null;
    },
    list: (owner: string) =>
      queryAll<EventItem>(db, ownedBy(owner, eventTable, 'eventsByOwnerAndStartsAt')),
    replies: async (event: EventItem): Promise<Rsvp[]> =>
      hostsOwn(event, await tables.rsvps(event.id)).map(toRsvp),
    create(owner: string, fields: EventFields): Promise<EventItem> {
      const now = new Date().toISOString();
      const event = {
        ...fields,
        id: newSlug(),
        owner,
        createdAt: now,
        updatedAt: now,
        __typename: 'Event',
      };
      return save(event, { ConditionExpression: 'attribute_not_exists(id)' });
    },
    /** Fails when the event changed since `event` was read, rather than undo that change. */
    update: (event: EventItem, change: Partial<EventFields>): Promise<EventItem> =>
      save(
        { ...event, ...change, updatedAt: new Date().toISOString() },
        {
          ConditionExpression: 'updatedAt = :seen',
          ExpressionAttributeValues: { ':seen': event.updatedAt },
        },
      ),
  };
}

export type HostEvents = ReturnType<typeof createHostEvents>;
