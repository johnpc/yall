import {
  DeleteCommand,
  GetCommand,
  PutCommand,
  QueryCommand,
  DynamoDBDocumentClient,
} from '@aws-sdk/lib-dynamodb';
import type { EventItem, GuestItem, RsvpItem } from '../../server/items';

type Row = Record<string, string | number | boolean | string[] | undefined>;

/** In-memory tables behind the DynamoDB calls the server makes. */
export function fakeTables() {
  const events = new Map<string, EventItem>();
  const rsvps = new Map<string, RsvpItem>();
  const guests = new Map<string, GuestItem>();
  const grants = new Map<string, Row>();

  const tableOf = (name = ''): Map<string, Row> =>
    ({ events, rsvps, guests, grants })[name] as Map<string, Row>;
  /** Replies and guests are keyed by event and id, everything else by id. */
  const keyOf = (table: string | undefined, { eventId, id }: Row) =>
    table === 'rsvps' || table === 'guests' ? `${eventId}/${id}` : String(id);

  /** The two conditions the server writes: "it's new" and "it hasn't changed since". */
  const passes = (
    row: Row | undefined,
    { ConditionExpression: rule, ExpressionAttributeValues: values }: PutCommand['input'],
  ) => {
    if (rule === 'attribute_not_exists(id)') return !row;
    return rule !== 'updatedAt = :seen' || row?.updatedAt === values?.[':seen'];
  };

  const send = async (command: object) => {
    if (command instanceof GetCommand) {
      const { TableName, Key = {} } = command.input;
      return { Item: tableOf(TableName).get(keyOf(TableName, Key)) };
    }
    if (command instanceof PutCommand) {
      const { TableName, Item = {} } = command.input;
      const [table, key] = [tableOf(TableName), keyOf(TableName, Item)];
      if (!passes(table.get(key), command.input)) throw new Error('The conditional request failed');
      table.set(key, Item);
      return {};
    }
    if (command instanceof DeleteCommand) {
      const { TableName, Key = {} } = command.input;
      const [table, key] = [tableOf(TableName), keyOf(TableName, Key)];
      const Attributes = table.get(key);
      table.delete(key);
      return { Attributes };
    }
    if (command instanceof QueryCommand) {
      const { TableName, ExpressionAttributeValues: values = {} } = command.input;
      const [field, value] =
        ':owner' in values ? ['owner', values[':owner']] : ['eventId', values[':slug']];
      return { Items: [...tableOf(TableName).values()].filter((row) => row[field] === value) };
    }
    throw new Error('The fake tables only get, put, delete and query');
  };

  // The paginator insists on a real client, so borrow its prototype.
  const db = Object.assign(Object.create(DynamoDBDocumentClient.prototype), {
    send,
  }) as DynamoDBDocumentClient;
  return { db, events, rsvps, guests, grants };
}
