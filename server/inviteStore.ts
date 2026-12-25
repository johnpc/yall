import { createHash } from 'node:crypto';
import type { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import type { Invite, Rsvp } from '../shared/invite';
import { eventPhase } from '../shared/phase';
import { toInvite, toRsvp, type EventItem, type RsvpItem } from './items';
import { connectTables, type TableNames } from './tables';

const MAX_REPLIES = 1000;

export type Refusal = 'invite_not_found' | 'event_canceled' | 'event_over' | 'event_full';

export interface InviteStore {
  find(slug: string): Promise<Invite | null>;
  findReply(slug: string, token: string): Promise<Rsvp | null>;
  reply(slug: string, token: string, rsvp: Rsvp): Promise<Refusal | null>;
}

/** One guest, one reply per event. The secret itself is never stored. */
const replyId = (slug: string, token: string): string =>
  createHash('sha256').update(`${slug}:${token}`).digest('hex');

function closedReason(event: EventItem): Refusal | null {
  const phase = eventPhase(event, new Date());
  if (phase === 'canceled') return 'event_canceled';
  return phase === 'over' ? 'event_over' : null;
}

/** The row AppSync would have written, filed under the event's host. */
function toItem(event: EventItem, id: string, rsvp: Rsvp, createdAt?: string): RsvpItem {
  const now = new Date().toISOString();
  return {
    ...rsvp,
    id,
    eventId: event.id,
    owner: event.owner,
    createdAt: createdAt ?? now,
    updatedAt: now,
    __typename: 'Rsvp',
  };
}

/** What guests can do, straight on DynamoDB. */
export function createInviteStore(db: DynamoDBDocumentClient, names: TableNames): InviteStore {
  const tables = connectTables(db, names);
  return {
    async find(slug) {
      const [event, rsvps] = await Promise.all([tables.event(slug), tables.rsvps(slug)]);
      return event ? toInvite(event, rsvps) : null;
    },
    async findReply(slug, token) {
      const item = await tables.rsvp(slug, replyId(slug, token));
      return item ? toRsvp(item) : null;
    },
    async reply(slug, token, rsvp) {
      const id = replyId(slug, token);
      const [event, existing] = await Promise.all([tables.event(slug), tables.rsvp(slug, id)]);
      if (!event) return 'invite_not_found';
      const closed = closedReason(event);
      if (closed) return closed;
      if (!existing && (await tables.rsvps(slug)).length >= MAX_REPLIES) return 'event_full';
      await tables.save(toItem(event, id, rsvp, existing?.createdAt));
      return null;
    },
  };
}
