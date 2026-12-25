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
  startsAt: string;
  endsAt: string;
  timeZone: string;
  theme: string;
  showGuestList: boolean;
  canceled: boolean;
}

export interface RsvpItem extends Stored, Rsvp {
  eventId: string;
}

const MAX_NAMES = 50;

/** The invite as guests see it: no owner, no notes, and names only when the host shares the list. */
export function toInvite(event: EventItem, rsvps: RsvpItem[]): Invite {
  const going = rsvps
    .filter((rsvp) => rsvp.status === 'going')
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return {
    slug: event.id,
    title: event.title,
    hostName: event.hostName,
    description: event.description,
    locationName: event.locationName,
    address: event.address,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    timeZone: event.timeZone,
    theme: event.theme,
    canceled: event.canceled,
    version: Date.parse(event.updatedAt),
    showGuestList: event.showGuestList,
    goingCount: going.reduce((total, rsvp) => total + rsvp.partySize, 0),
    guests: event.showGuestList ? going.slice(0, MAX_NAMES).map((rsvp) => rsvp.name) : [],
  };
}

export const toRsvp = ({ name, status, partySize, note }: RsvpItem): Rsvp => ({
  name,
  status,
  partySize,
  note,
});
