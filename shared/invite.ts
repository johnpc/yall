import { isJsonObject, readNumber, readString, readStrings, type Json } from './json';

const RSVP_STATUSES = ['going', 'maybe', 'no'] as const;
export type RsvpStatus = (typeof RSVP_STATUSES)[number];

/** What a guest sees: exactly the fields `get_invite` returns. */
export interface Invite {
  slug: string;
  title: string;
  hostName: string;
  description: string;
  locationName: string;
  address: string;
  /** A video call or similar to join, when the host gave one. */
  callLink: string;
  startsAt: string;
  endsAt: string;
  timeZone: string;
  theme: string;
  /** Path of the banner the muse drew (served by /b/), or empty for the drawn theme art. */
  banner: string;
  /** What the host left for guests once it's over: a note, and a link to photos or the like. */
  afterNote: string;
  afterLink: string;
  canceled: boolean;
  /** Changes whenever the host edits; keys the preview image and stale-page check. */
  version: number;
  showGuestList: boolean;
  goingCount: number;
  /** Everyone going, and everyone who might, by name; both empty when the host keeps the list private. */
  guests: string[];
  maybes: string[];
  /** Names on the host's guest list still to answer; empty when the list is private. */
  invited: string[];
}

export interface Rsvp {
  name: string;
  status: RsvpStatus;
  /** Everyone this reply speaks for, the guest included. */
  partySize: number;
  note: string;
  /** Names of the others, when the guest gave them: at most `partySize - 1`. */
  guests: string[];
}

export const MAX_PARTY = 20;
export const MAX_NAME = 60;

export function isRsvpStatus(value: Json | undefined): value is RsvpStatus {
  return RSVP_STATUSES.some((status) => status === value);
}

export function parseInvite(value: Json): Invite | null {
  if (!isJsonObject(value) || !readString(value, 'slug')) return null;
  return {
    slug: readString(value, 'slug'),
    title: readString(value, 'title'),
    hostName: readString(value, 'hostName'),
    description: readString(value, 'description'),
    locationName: readString(value, 'locationName'),
    address: readString(value, 'address'),
    callLink: readString(value, 'callLink'),
    startsAt: readString(value, 'startsAt'),
    endsAt: readString(value, 'endsAt'),
    timeZone: readString(value, 'timeZone'),
    theme: readString(value, 'theme'),
    banner: readString(value, 'banner'),
    afterNote: readString(value, 'afterNote'),
    afterLink: readString(value, 'afterLink'),
    canceled: value.canceled === true,
    version: readNumber(value, 'version'),
    showGuestList: value.showGuestList === true,
    goingCount: readNumber(value, 'goingCount'),
    guests: readStrings(value, 'guests'),
    maybes: readStrings(value, 'maybes'),
    invited: readStrings(value, 'invited'),
  };
}

/** A usable reply, or null when a field is missing or out of range. */
export function parseRsvp(value: Json): Rsvp | null {
  if (!isJsonObject(value) || !isRsvpStatus(value.status)) return null;
  const name = readString(value, 'name').trim();
  const partySize = readNumber(value, 'partySize');
  const note = readString(value, 'note').trim();
  const guests = readStrings(value, 'guests').map((guest) => guest.trim());
  const sized = Number.isInteger(partySize) && partySize >= 1 && partySize <= MAX_PARTY;
  const namedOk = guests.length < partySize && guests.every((g) => g && g.length <= MAX_NAME);
  if (!name || name.length > MAX_NAME || note.length > 280 || !sized || !namedOk) return null;
  return { name, status: value.status, partySize, note, guests };
}
