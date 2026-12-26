import { people, sameName, type Person } from '../shared/headcount';
import type { Invite, Rsvp } from '../shared/invite';
import { waitingOn } from '../shared/roster';
import { bannerPath } from './banners';
import { toRsvp, type EventItem, type GuestItem, type RsvpItem } from './items';

/** Far more than a party; only there so a flood of made-up replies can't bloat the invite. */
const MAX_NAMES = 500;

/** Names on the host's list who haven't answered, nor been spoken for by whoever is bringing them. */
const stillInvited = (guests: GuestItem[], rsvps: RsvpItem[], everyone: Person[]): string[] =>
  waitingOn(
    guests,
    rsvps.map((item) => ({ ...toRsvp(item), guestId: item.guestId })),
  )
    .map(({ name }) => name)
    .filter((name) => !everyone.some((person) => sameName(person.name, name)));

/** The invite as guests see it: no owner, no notes, and names only when the host shares the list. */
export function toInvite(event: EventItem, rsvps: RsvpItem[], guests: GuestItem[]): Invite {
  const replies = [...rsvps].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map(toRsvp);
  const everyone = people(replies);
  const going = everyone.filter((person) => person.status === 'going');
  const names = (status: Rsvp['status']) =>
    event.showGuestList
      ? everyone
          .filter((person) => person.status === status && person.name)
          .map((person) => person.name)
          .slice(0, MAX_NAMES)
      : [];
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
    guests: names('going'),
    maybes: names('maybe'),
    invited: event.showGuestList ? stillInvited(guests, rsvps, everyone).slice(0, MAX_NAMES) : [],
  };
}
