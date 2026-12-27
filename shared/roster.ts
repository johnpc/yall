import { latestByName, people } from './headcount';
import type { Rsvp, RsvpStatus } from './invite';
import { resolve } from './names';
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

export interface Standing {
  status: RosterStatus;
  /** Who answered for them, when someone else is bringing them. */
  via: string | null;
}

const means = (typed: string, guest: Named, list: Named[]): boolean =>
  resolve(typed, list).some(({ id }) => id === guest.id);

/**
 * The guest's own reply: the one that came through their personal link, else one whose name
 * means them and no one else on the list (`shared/names.ts`). The latest under each name stands,
 * since that's how a guest changes their mind. Null while they haven't answered.
 */
export function replyOf<R extends Reply>(guest: Named, list: Named[], replies: R[]): R | null {
  const latest = latestByName(replies).reverse();
  return (
    latest.find((reply) => reply.guestId === guest.id) ??
    latest.find((reply) => !reply.guestId && means(reply.name, guest, list)) ??
    null
  );
}

/** Their own answer first; else the answer of whoever named them as a plus-one. */
export function standing(guest: Named, list: Named[], replies: Reply[]): Standing {
  const own = replyOf(guest, list, replies);
  if (own) return { status: own.status, via: null };
  const brought = people(replies).find(
    (person) => person.via && person.name && means(person.name, guest, list),
  );
  return brought ? { status: brought.status, via: brought.via } : { status: 'none', via: null };
}

export const rosterStatus = (guest: Named, list: Named[], replies: Reply[]): RosterStatus =>
  standing(guest, list, replies).status;

/** Invited guests nobody has answered for, in the order they were added. */
export const waitingOn = <G extends Named>(guests: G[], replies: Reply[]): G[] =>
  guests.filter((guest) => rosterStatus(guest, guests, replies) === 'none');

/** Guests the invite still has to go out to: not texted, no answer yet, and a number to text. */
export const untexted = <G extends Invited>(guests: G[], replies: Reply[]): G[] =>
  waitingOn(guests, replies).filter((guest) => !guest.textedAt && dialable(guest.phone));

/** Invited guests who said yes or maybe, or were brought by someone who did: who a reminder goes to. */
export const coming = <G extends Invited>(guests: G[], replies: Reply[]): G[] =>
  guests.filter((guest) => ['going', 'maybe'].includes(rosterStatus(guest, guests, replies)));
