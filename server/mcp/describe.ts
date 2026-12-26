import { headcount } from '../../shared/headcount';
import type { Rsvp } from '../../shared/invite';
import { eventPhase } from '../../shared/phase';
import { toZoned } from '../../shared/zonedTime';
import type { EventItem } from '../items';

/** An event in the same words the tools take. */
export const describeEvent = (event: EventItem, origin: string) => ({
  event_id: event.id,
  title: event.title,
  invite_link: `${origin}/e/${event.id}`,
  phase: eventPhase(event, new Date()),
  starts_at: toZoned(event.startsAt, event.timeZone),
  ends_at: toZoned(event.endsAt, event.timeZone),
  time_zone: event.timeZone,
  hosted_by: event.hostName,
  place: event.locationName,
  address: event.address,
  call_link: event.callLink ?? '',
  look: event.theme,
  description: event.description,
  show_guest_list: event.showGuestList,
});

export const describeReplies = (rsvps: Rsvp[]) => ({
  headcount: {
    going: headcount(rsvps, 'going'),
    maybe: headcount(rsvps, 'maybe'),
    cant_go: headcount(rsvps, 'no'),
  },
  replies: rsvps.map(({ name, status, partySize, guests, note }) => ({
    name,
    status,
    party_size: partySize,
    bringing: guests,
    note,
  })),
});
