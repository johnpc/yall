import type { HostEvent, HostRsvp } from '../events/eventsApi';

export interface FeedEntry {
  rsvp: HostRsvp;
  event: HostEvent;
  /** The guest has sent this reply more than once; what's shown is the latest. */
  updated: boolean;
}

export interface FeedDay {
  label: string;
  entries: FeedEntry[];
}

const dayOf = (date: Date): string =>
  date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

function labelFor(day: string, now: Date): string {
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (day === dayOf(now)) return 'Today';
  return day === dayOf(yesterday) ? 'Yesterday' : day;
}

/** Every reply to every event, newest first, under the day it came in on the host's clock. */
export function feedDays(events: HostEvent[], now: Date): FeedDay[] {
  const entries = events
    .flatMap((event) =>
      event.rsvps.map((rsvp) => ({ rsvp, event, updated: rsvp.updatedAt !== rsvp.createdAt })),
    )
    .sort((a, b) => b.rsvp.updatedAt.localeCompare(a.rsvp.updatedAt));
  const days = Map.groupBy(entries, ({ rsvp }) => dayOf(new Date(rsvp.updatedAt)));
  return [...days].map(([day, list]) => ({ label: labelFor(day, now), entries: list }));
}

export const timeOf = (iso: string): string =>
  new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
