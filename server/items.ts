import type { Rsvp } from '../shared/invite';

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

/** A guest-list entry the host wrote. Guests may see the name; the id and phone stay here. */
export interface GuestItem extends Stored {
  eventId: string;
  name: string;
  phone: string;
  textedAt?: string | null;
}

/** Rows written before guests could name who they bring have no `guests`. */
export const toRsvp = ({ name, status, partySize, note, guests }: RsvpItem): Rsvp => ({
  name,
  status,
  partySize,
  note,
  guests: guests ?? [],
});
