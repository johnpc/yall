import { people } from '../shared/headcount';
import { bannerPath } from './banners';
import type { Invite, Rsvp } from '../shared/invite';

/** Rows as AppSync stores them. Hosts' rows come through its schema; replies through `parseRsvp`. */
interface Stored {
  id: string;
  owner: string;
  createdAt: string;
  updatedAt: string;
  __typename: string;
}

export interface EventItem extends Stored {
  title: string;
  hostName: string;
  description: string;
  locationName: string;
  address: string;
  /** Events made before the fields existed have neither. */
  callLink?: string;
  bannerKey?: string;
  afterNote?: string;
  afterLink?: string;
  startsAt: string;
  endsAt: string;
  timeZone: string;
  theme: string;
  showGuestList: boolean;
  canceled: boolean;
}

export interface RsvpItem extends Stored, Omit<Rsvp, 'guests'> {
  eventId: string;
  guests?: string[];
  /** Set when the reply came through the host's personal link for this guest. */
  guestId?: string;
}

/** A guest-list entry the host wrote; the server only ever reads the name behind a key. */
export interface GuestItem extends Stored {
  eventId: string;
  name: string;
  phone: string;
}

const MAX_NAMES = 50;

/** The invite as guests see it: no owner, no notes, and names only when the host shares the list. */
export function toInvite(event: EventItem, rsvps: RsvpItem[]): Invite {
  const replies = [...rsvps].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map(toRsvp);
  const going = people(replies).filter((person) => person.status === 'going');
  return {
    slug: event.id,
    title: event.title,
    hostName: event.hostName,
    description: event.description,
    locationName: event.locationName,
    address: event.address,
    callLink: event.callLink ?? '',
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    timeZone: event.timeZone,
    theme: event.theme,
    banner: bannerPath(event.bannerKey),
    afterNote: event.afterNote ?? '',
    afterLink: event.afterLink ?? '',
    canceled: event.canceled,
    version: Date.parse(event.updatedAt),
    showGuestList: event.showGuestList,
    goingCount: going.length,
    guests: event.showGuestList
      ? going.flatMap((person) => (person.name ? [person.name] : [])).slice(0, MAX_NAMES)
      : [],
  };
}

/** Rows written before guests could name who they bring have no `guests`. */
export const toRsvp = ({ name, status, partySize, note, guests }: RsvpItem): Rsvp => ({
  name,
  status,
  partySize,
  note,
  guests: guests ?? [],
});
