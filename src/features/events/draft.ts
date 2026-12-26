import type { EventDetails } from './eventsApi';
import { THEMES } from '../../../shared/themes';

/** The form's fields: times are the device's local clock, as a datetime input holds them. */
export interface Draft {
  title: string;
  hostName: string;
  description: string;
  locationName: string;
  address: string;
  callLink: string;
  starts: string;
  ends: string;
  theme: string;
  showGuestList: boolean;
}

const HOUR = 3_600_000;
const deviceZone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** 2027-01-16T19:00, in the device's zone. */
function toLocalInput(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  const day = [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-');
  return `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Next Saturday evening, a week out if today is Saturday. */
export function newDraft(hostName: string, now: Date): Draft {
  const start = new Date(now);
  start.setDate(now.getDate() + (6 - now.getDay() || 7));
  start.setHours(19, 0, 0, 0);
  return {
    title: '',
    hostName,
    description: '',
    locationName: '',
    address: '',
    callLink: '',
    starts: toLocalInput(start),
    ends: toLocalInput(new Date(start.getTime() + 3 * HOUR)),
    theme: THEMES[0].id,
    showGuestList: true,
  };
}

export const draftFrom = (event: EventDetails): Draft => ({
  title: event.title,
  hostName: event.hostName,
  description: event.description,
  locationName: event.locationName,
  address: event.address,
  callLink: event.callLink,
  starts: toLocalInput(new Date(event.startsAt)),
  ends: toLocalInput(new Date(event.endsAt)),
  theme: event.theme,
  showGuestList: event.showGuestList,
});

/** Moving the start carries the end along, keeping the event's length. */
export function moveStart(draft: Draft, starts: string): Draft {
  const length = Date.parse(draft.ends) - Date.parse(draft.starts);
  const moved = new Date(Date.parse(starts) + (length > 0 ? length : 3 * HOUR));
  return Number.isNaN(moved.getTime())
    ? { ...draft, starts }
    : { ...draft, starts, ends: toLocalInput(moved) };
}

export function draftProblem(draft: Draft): string {
  if (!draft.title.trim()) return 'Give your event a name.';
  if (!draft.hostName.trim()) return 'Add who’s hosting.';
  const [starts, ends] = [Date.parse(draft.starts), Date.parse(draft.ends)];
  if (Number.isNaN(starts) || Number.isNaN(ends)) return 'Pick a start and end time.';
  if (draft.callLink.trim() && !/^https?:\/\/\S+$/.test(draft.callLink.trim()))
    return 'The call link needs to start with https://';
  return ends > starts ? '' : 'The end needs to be after the start.';
}

/** An edit that leaves the times alone also keeps the event's own time zone. */
export function detailsFrom(draft: Draft, original?: EventDetails): EventDetails {
  const before = original && draftFrom(original);
  const sameTimes = before?.starts === draft.starts && before.ends === draft.ends;
  return {
    title: draft.title.trim(),
    hostName: draft.hostName.trim(),
    description: draft.description.trim(),
    locationName: draft.locationName.trim(),
    address: draft.address.trim(),
    callLink: draft.callLink.trim(),
    startsAt: new Date(draft.starts).toISOString(),
    endsAt: new Date(draft.ends).toISOString(),
    timeZone: original && sameTimes ? original.timeZone : deviceZone(),
    theme: draft.theme,
    showGuestList: draft.showGuestList,
  };
}
