import type { Rsvp, RsvpStatus } from './invite';

/** One person an event's replies account for. */
export interface Person {
  /** Empty for a companion whose name the guest didn't give. */
  name: string;
  status: RsvpStatus;
  /** Who answered for them: null when they replied themselves. */
  via: string | null;
}

/** "Sam  Lee" and "sam lee" are the same person. */
export const sameName = (a: string, b: string): boolean => key(a) === key(b);
const key = (name: string): string => name.trim().toLowerCase().replace(/\s+/g, ' ');

/**
 * Everyone the replies account for, each once. A person's own reply always outranks being
 * listed by someone else, so a friend who was brought along and then answers for themselves
 * is counted once, with their own answer.
 */
export function people(rsvps: Rsvp[]): Person[] {
  const direct: Person[] = rsvps.map(({ name, status }) => ({ name, status, via: null }));
  const seen = new Set(direct.map(({ name }) => key(name)));
  const named: Person[] = [];
  const unnamed: Person[] = [];
  for (const { name, status, partySize, guests } of rsvps) {
    for (const guest of guests) {
      if (seen.has(key(guest))) continue;
      seen.add(key(guest));
      named.push({ name: guest, status, via: name });
    }
    for (let extra = partySize - 1 - guests.length; extra > 0; extra -= 1)
      unnamed.push({ name: '', status, via: name });
  }
  return [...direct, ...named, ...unnamed];
}

export const headcount = (rsvps: Rsvp[], status: RsvpStatus): number =>
  people(rsvps).filter((person) => person.status === status).length;

/** Guests listed in `rsvp` who have since answered for themselves. */
export const answeredThemselves = (rsvp: Rsvp, all: Rsvp[]): string[] =>
  rsvp.guests.filter((guest) => all.some((other) => sameName(other.name, guest)));
