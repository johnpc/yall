import { createHash } from 'node:crypto';
import type { Rsvp } from '../shared/invite';
import { eventPhase } from '../shared/phase';
import type { Refusal } from './inviteStore';
import { hostsOwn, type EventItem, type RsvpItem } from './items';
import type { connectTables } from './tables';

const MAX_REPLIES = 1000;

/** One guest, one reply per event. The secret itself is never stored. */
export const replyId = (slug: string, token: string): string =>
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
export async function placeReply(
  tables: Tables,
  slug: string,
  token: string,
  rsvp: Rsvp,
  guestId: string | undefined,
): Promise<Refusal | null> {
  const id = replyId(slug, token);
  const [event, existing, listed] = await Promise.all([
    tables.event(slug),
    tables.rsvp(slug, id),
    guestId ? tables.guest(slug, guestId) : undefined,
  ]);
  if (!event) return 'invite_not_found';
  const [guest] = hostsOwn(event, listed ? [listed] : []);
  const closed = closedReason(event);
  if (closed) return closed;
  if (!existing && hostsOwn(event, await tables.rsvps(slug)).length >= MAX_REPLIES)
    return 'event_full';
  await tables.save(toItem(event, id, rsvp, existing, guest ? guestId : undefined));
  return null;
}
