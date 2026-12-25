import { shortDateTime } from '../../../shared/dates';
import type { RsvpStatus } from '../../../shared/invite';
import type { EventDetails } from './eventsApi';
import type { HostEvent, HostRsvp } from './eventsApi';

const people = (rsvps: HostRsvp[]): number =>
  rsvps.reduce((total, rsvp) => total + rsvp.partySize, 0);

export interface ReplyGroup {
  status: RsvpStatus;
  label: string;
  rsvps: HostRsvp[];
  people: number;
}

const LABELS: Record<RsvpStatus, string> = { going: 'Going', maybe: 'Maybe', no: 'Can’t go' };

export function groupReplies(rsvps: HostRsvp[]): ReplyGroup[] {
  return (['going', 'maybe', 'no'] as const).map((status) => {
    const matching = rsvps.filter((rsvp) => rsvp.status === status);
    return { status, label: LABELS[status], rsvps: matching, people: people(matching) };
  });
}

export function splitByTime(
  events: HostEvent[],
  now: Date,
): { upcoming: HostEvent[]; past: HostEvent[] } {
  const isPast = (event: HostEvent) => Date.parse(event.endsAt) < now.getTime();
  const ordered = [...events].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  return {
    upcoming: ordered.filter((event) => !isPast(event)),
    past: ordered.filter(isPast).reverse(),
  };
}

export const eventWhen = (event: Pick<EventDetails, 'startsAt' | 'endsAt' | 'timeZone'>): string =>
  shortDateTime({ startsAt: event.startsAt, endsAt: event.endsAt, timeZone: event.timeZone });
