import {
  GetCommand,
  PutCommand,
  QueryCommand,
  DynamoDBDocumentClient,
} from '@aws-sdk/lib-dynamodb';
import type { EventItem, RsvpItem } from '../../server/items';

/** Two in-memory tables behind the three DynamoDB calls the invite store makes. */
export function fakeTables() {
  const events = new Map<string, EventItem>();
  const rsvps = new Map<string, RsvpItem>();

  const send = async (command: object) => {
    if (command instanceof GetCommand) {
      const { eventId, id } = command.input.Key ?? {};
      return {
        Item: command.input.TableName === 'events' ? events.get(id) : rsvps.get(`${eventId}/${id}`),
      };
    }
    if (command instanceof PutCommand) {
      const item = command.input.Item as RsvpItem;
      rsvps.set(`${item.eventId}/${item.id}`, item);
      return {};
    }
    if (command instanceof QueryCommand) {
      const slug = command.input.ExpressionAttributeValues?.[':slug'];
      return { Items: [...rsvps.values()].filter((rsvp) => rsvp.eventId === slug) };
    }
    throw new Error('The fake tables only get, put and query');
  };

  // The paginator insists on a real client, so borrow its prototype.
  const db = Object.assign(Object.create(DynamoDBDocumentClient.prototype), {
    send,
  }) as DynamoDBDocumentClient;
  return { db, events, rsvps };
}
