import { THEMES } from '../../shared/themes';
import { fromZoned, toZoned } from '../../shared/zonedTime';
import type { EventFields } from '../hostEvents';
import type { EventItem } from '../items';
import type { NewEventInput } from './schema';

type Changes = Partial<NewEventInput>;
const THREE_HOURS = 3 * 3_600_000;

/** Start, end and zone after a change. `event` is what they were, when there is one. */
function times(
  input: Changes,
  event?: EventItem,
): Pick<EventFields, 'startsAt' | 'endsAt' | 'timeZone'> {
  const zone = input.time_zone ?? event?.timeZone ?? 'UTC';
  // A new zone alone keeps the clock time: 7 PM stays 7 PM.
  const local = input.starts_at ?? (event ? toZoned(event.startsAt, event.timeZone) : '');
  const start = fromZoned(local, zone);
  const length = event ? Date.parse(event.endsAt) - Date.parse(event.startsAt) : THREE_HOURS;
  const end = input.ends_at
    ? fromZoned(input.ends_at, zone)
    : new Date(Date.parse(start) + length).toISOString();
  if (Date.parse(end) <= Date.parse(start)) throw new Error('The end needs to be after the start.');
  return { startsAt: start, endsAt: end, timeZone: zone };
}

/** The tool's words for an event's fields, turned into ours. Leaves out what wasn't given. */
export function changesFrom(input: Changes, event?: EventItem): Partial<EventFields> {
  const given = {
    title: input.title,
    description: input.description?.trim(),
    locationName: input.place?.trim(),
    address: input.address?.trim(),
    callLink: input.call_link,
    theme: input.look,
    hostName: input.hosted_by,
    showGuestList: input.show_guest_list,
  };
  const kept = Object.fromEntries(Object.entries(given).filter(([, value]) => value !== undefined));
  return { ...kept, ...times(input, event) };
}

export function newEventFrom(input: NewEventInput, accountName: string): EventFields {
  const hostName = input.hosted_by ?? accountName;
  if (!hostName)
    throw new Error('This account has no name yet. Ask who’s hosting and pass hosted_by.');
  return {
    title: input.title,
    description: '',
    locationName: '',
    address: '',
    callLink: '',
    bannerKey: '',
    theme: THEMES[0].id,
    showGuestList: true,
    canceled: false,
    ...times(input),
    ...changesFrom(input),
    hostName,
  };
}
