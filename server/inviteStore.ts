import { createHash } from 'node:crypto';
import type { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import type { Invite, Rsvp } from '../shared/invite';
import { eventPhase } from '../shared/phase';
import { toRsvp, type EventItem, type RsvpItem } from './items';
import { connectTables, type TableNames } from './tables';
import { toInvite } from './toInvite';

const MAX_REPLIES = 1000;

export type Refusal = 'invite_not_found' | 'event_canceled' | 'event_over' | 'event_full';

export interface InviteStore {
  find(slug: string): Promise<Invite | null>;
  findReply(slug: string, token: string): Promise<Rsvp | null>;
  /** The name on the host's guest list behind a personal link's key, or null. */
  invited(slug: string, key: string): Promise<string | null>;
  reply(slug: string, token: string, rsvp: Rsvp, guestId?: string): Promise<Refusal | null>;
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
function toItem(
  event: EventItem,
  id: string,
  rsvp: Rsvp,
  existing: RsvpItem | undefined,
  guestId: string | undefined,
): RsvpItem {
  const now = new Date().toISOString();
  return {
    ...rsvp,
    id,
    eventId: event.id,
    owner: event.owner,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    __typename: 'Rsvp',
    // The link they first replied through sticks, so a later plain-link reply stays theirs.
    ...((guestId ?? existing?.guestId) ? { guestId: guestId ?? existing?.guestId } : {}),
  };
}

type Tables = ReturnType<typeof connectTables>;

/** Saves one guest's reply to an event, or says why the event won't take it. */
async function placeReply(
  tables: Tables,
  slug: string,
  token: string,
  rsvp: Rsvp,
  guestId: string | undefined,
): Promise<Refusal | null> {
  const id = replyId(slug, token);
  const [event, existing, guest] = await Promise.all([
    tables.event(slug),
    tables.rsvp(slug, id),
    guestId ? tables.guest(slug, guestId) : undefined,
  ]);
  if (!event) return 'invite_not_found';
  const closed = closedReason(event);
  if (closed) return closed;
  if (!existing && (await tables.rsvps(slug)).length >= MAX_REPLIES) return 'event_full';
  await tables.save(toItem(event, id, rsvp, existing, guest ? guestId : undefined));
  return null;
}

/** What guests can do, straight on DynamoDB. */
export function createInviteStore(db: DynamoDBDocumentClient, names: TableNames): InviteStore {
  const tables = connectTables(db, names);
  return {
    async find(slug) {
      const [event, rsvps, guests] = await Promise.all([
        tables.event(slug),
        tables.rsvps(slug),
        tables.guests(slug),
      ]);
      return event ? toInvite(event, rsvps, guests) : null;
    },
    async findReply(slug, token) {
      const item = await tables.rsvp(slug, replyId(slug, token));
      return item ? toRsvp(item) : null;
    },
    async invited(slug, key) {
      const guest = await tables.guest(slug, key);
      return guest?.name ?? null;
    },
    reply: (slug, token, rsvp, guestId) => placeReply(tables, slug, token, rsvp, guestId),
  };
}
