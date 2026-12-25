import { shortDateTime } from '../../../shared/dates';
import type { RsvpStatus } from '../../../shared/invite';
import { timing, type EventPhase, type Timing } from '../../../shared/phase';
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

/** Soonest first, except past events, which list the most recent first. */
export function groupByTiming(events: HostEvent[], now: Date): Record<Timing, HostEvent[]> {
  const groups: Record<Timing, HostEvent[]> = { happening: [], upcoming: [], over: [] };
  const ordered = [...events].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  for (const event of ordered) groups[timing(event, now)].push(event);
  groups.over.reverse();
  return groups;
}

/** What the host sees on an event that isn't simply ahead. */
export const PHASE_LABELS: Record<EventPhase, string> = {
  upcoming: '',
  happening: 'Happening now',
  over: 'Ended',
  canceled: 'Canceled',
};

export const eventWhen = (event: Pick<EventDetails, 'startsAt' | 'endsAt' | 'timeZone'>): string =>
  shortDateTime({ startsAt: event.startsAt, endsAt: event.endsAt, timeZone: event.timeZone });
