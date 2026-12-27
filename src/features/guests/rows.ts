import { latestByName } from '../../../shared/headcount';
import { replyOf, standing, type RosterStatus } from '../../../shared/roster';
import type { HostRsvp } from '../events/eventsApi';
import type { HostGuest } from './guestsApi';

/** One person on the event page's guest list: someone the host invited, someone who replied, or both. */
export interface PersonRow {
  key: string;
  name: string;
  status: RosterStatus;
  guest: HostGuest | null;
  reply: HostRsvp | null;
  /** Who answered for them, when they're someone's plus-one. */
  via: string | null;
}

export type RowFilter = 'all' | RosterStatus;

/** Going, then maybe, then can't go, then the ones still to answer; by name within each. */
const ORDER: RosterStatus[] = ['going', 'maybe', 'no', 'none'];

const byStanding = (a: PersonRow, b: PersonRow): number =>
  ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || a.name.localeCompare(b.name);

/** Everyone invited, and everyone who replied without being on the list, each once. */
export function guestRows(guests: HostGuest[], rsvps: HostRsvp[]): PersonRow[] {
  const claimed = new Set<string>();
  const invited = guests.map((guest): PersonRow => {
    const reply = replyOf(guest, guests, rsvps);
    if (reply) claimed.add(reply.id);
    return { key: guest.id, name: guest.name, guest, reply, ...standing(guest, guests, rsvps) };
  });
  const uninvited = latestByName(rsvps)
    .filter((reply) => !claimed.has(reply.id))
    .map((reply): PersonRow => {
      const { id: key, name, status } = reply;
      return { key, name, status, guest: null, reply, via: null };
    });
  return [...invited, ...uninvited].sort(byStanding);
}

export const filterRows = (rows: PersonRow[], filter: RowFilter): PersonRow[] =>
  filter === 'all' ? rows : rows.filter((row) => row.status === filter);
