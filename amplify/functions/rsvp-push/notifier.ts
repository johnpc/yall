import { GetCommand, type DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import type { EventItem, RsvpItem } from '../../../server/items';
import { byHost } from '../../../shared/hostAnswer';
import { replyNews } from '../../../shared/replyNews';
import type { Devices } from '../devices/devices';
import type { Push } from './pusher';

/** A reply as it was and as it is now; there is no `before` for a new one. */
export interface Change {
  before?: RsvpItem;
  after?: RsvpItem;
}

/** Sending the same answer again isn't news. */
const isNews = ({ before, after }: Change): boolean =>
  !before ||
  before.status !== after?.status ||
  before.partySize !== after.partySize ||
  before.note !== after.note;

interface Deps {
  db: DynamoDBDocumentClient;
  eventTable: string;
  devices: Devices;
  push: Push;
}

export function createNotifier({ db, eventTable, devices, push }: Deps) {
  return async (change: Change): Promise<void> => {
    const { before, after } = change;
    // The host typed this one in themselves; telling them about it is noise.
    if (!after || byHost(after) || !isNews(change)) return;
    const tokens = await devices.of(after.owner);
    if (!tokens.length) return;
    const { Item } = await db.send(
      new GetCommand({ TableName: eventTable, Key: { id: after.eventId } }),
    );
    if (!Item) return;
    const news = replyNews(after, Boolean(before));
    const notice = {
      title: (Item as EventItem).title,
      body: after.note ? `${news}\n“${after.note}”` : news,
      eventId: after.eventId,
    };
    await Promise.all(
      tokens.map(async (token) => {
        if (!(await push(token, notice))) await devices.drop(token);
      }),
    );
  };
}
