import { shortDateTime } from '../../../shared/dates';
import { headcount } from '../../../shared/headcount';
import type { RsvpStatus } from '../../../shared/invite';
import { timing, type EventPhase, type Timing } from '../../../shared/phase';
import type { EventDetails } from './eventsApi';
import type { HostEvent, HostRsvp } from './eventsApi';

export interface ReplyTotal {
  status: RsvpStatus;
  label: string;
  people: number;
}

const LABELS: Record<RsvpStatus, string> = { going: 'Going', maybe: 'Maybe', no: 'Can’t go' };

/** How many people each answer accounts for, plus-ones included. */
export const replyTotals = (rsvps: HostRsvp[]): ReplyTotal[] =>
  (['going', 'maybe', 'no'] as const).map((status) => ({
    status,
    label: LABELS[status],
    people: headcount(rsvps, status),
  }));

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
