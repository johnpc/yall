import { sameName } from './headcount';
import type { Rsvp, RsvpStatus } from './invite';
import { dialable } from './sms';

/** Someone the host invited by name and number. */
export interface Invited {
  id: string;
  name: string;
  phone: string;
  /** When the host texted them the invite, or null while they haven't. */
  textedAt: string | null;
}

/** What it takes to tell whose reply is whose. */
type Named = Pick<Invited, 'id' | 'name'>;
type Reply = Rsvp & { guestId?: string };

/** Where an invited guest stands: their answer, or 'none' while the host waits. */
export type RosterStatus = RsvpStatus | 'none';

/**
 * The reply that is this guest's: the one that came through their personal link, else one whose
 * name matches theirs. Null while they haven't answered.
 */
export const replyOf = <R extends Reply>(guest: Named, replies: R[]): R | null =>
  replies.find((reply) => reply.guestId === guest.id) ??
  replies.find((reply) => !reply.guestId && sameName(reply.name, guest.name)) ??
  null;

export const rosterStatus = (guest: Named, replies: Reply[]): RosterStatus =>
  replyOf(guest, replies)?.status ?? 'none';

/** Invited guests who haven't answered, in the order they were added. */
export const waitingOn = <G extends Named>(guests: G[], replies: Reply[]): G[] =>
  guests.filter((guest) => rosterStatus(guest, replies) === 'none');

/** Guests the invite still has to go out to: not texted, no answer yet, and a number to text. */
export const untexted = <G extends Invited>(guests: G[], replies: Reply[]): G[] =>
  waitingOn(guests, replies).filter((guest) => !guest.textedAt && dialable(guest.phone));

/** Invited guests who said yes or maybe: who a reminder goes to. */
export const coming = <G extends Invited>(guests: G[], replies: Reply[]): G[] =>
  guests.filter((guest) => ['going', 'maybe'].includes(rosterStatus(guest, replies)));
