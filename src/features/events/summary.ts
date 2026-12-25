import { shortDateTime } from '../../../shared/dates';
import type { RsvpStatus } from '../../../shared/invite';
import type { EventDetails } from '../../../shared/database';
import type { HostEvent, HostRsvp } from './eventsApi';

const people = (rsvps: HostRsvp[]): number =>
  rsvps.reduce((total, rsvp) => total + rsvp.party_size, 0);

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
  const isPast = (event: HostEvent) => Date.parse(event.ends_at) < now.getTime();
  const ordered = [...events].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  return {
    upcoming: ordered.filter((event) => !isPast(event)),
    past: ordered.filter(isPast).reverse(),
  };
}

export const eventWhen = (
  event: Pick<EventDetails, 'starts_at' | 'ends_at' | 'time_zone'>,
): string =>
  shortDateTime({ startsAt: event.starts_at, endsAt: event.ends_at, timeZone: event.time_zone });
