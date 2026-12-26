import { sameName } from './headcount';
import type { Rsvp, RsvpStatus } from './invite';

/** Someone the host invited by name and number. */
export interface Invited {
  id: string;
  name: string;
  phone: string;
}

type Reply = Rsvp & { guestId?: string };

/** Where an invited guest stands: their answer, or 'none' while the host waits. */
export type RosterStatus = RsvpStatus | 'none';

/**
 * The reply that is this guest's: the one that came through their personal link, else one whose
 * name matches theirs. Null while they haven't answered.
 */
export const replyOf = <R extends Reply>(guest: Invited, replies: R[]): R | null =>
  replies.find((reply) => reply.guestId === guest.id) ??
  replies.find((reply) => !reply.guestId && sameName(reply.name, guest.name)) ??
  null;

export const rosterStatus = (guest: Invited, replies: Reply[]): RosterStatus =>
  replyOf(guest, replies)?.status ?? 'none';

/** Invited guests who haven't answered, in the order they were added. */
export const waitingOn = <G extends Invited>(guests: G[], replies: Reply[]): G[] =>
  guests.filter((guest) => rosterStatus(guest, replies) === 'none');

/** Invited guests who said yes or maybe: who a reminder goes to. */
export const coming = <G extends Invited>(guests: G[], replies: Reply[]): G[] =>
  guests.filter((guest) => ['going', 'maybe'].includes(rosterStatus(guest, replies)));
