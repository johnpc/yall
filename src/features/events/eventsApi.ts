import type { Rsvp } from '../../../shared/invite';
import { isRsvpStatus } from '../../../shared/invite';
import { backend } from '../../lib/backend';
import { fetchHost } from '../auth/authApi';
import { allPages, unwrap } from './appsync';
import { newSlug } from '../../../shared/slug';

export interface EventDetails {
  title: string;
  hostName: string;
  description: string;
  locationName: string;
  address: string;
  callLink: string;
  /** Key of a banner the muse drew; empty for the drawn theme art. */
  bannerKey: string;
  startsAt: string;
  endsAt: string;
  timeZone: string;
  theme: string;
  showGuestList: boolean;
}

export type HostRsvp = Rsvp & {
  id: string;
  eventId: string;
  createdAt: string;
  updatedAt: string;
  guestId?: string;
};
/** What the host leaves for guests once it's over: a note, and a link to photos or the like. */
interface AfterParty {
  afterNote: string;
  afterLink: string;
}
/** `id` is also the slug in the invite's link. */
export type HostEvent = EventDetails &
  AfterParty & { id: string; canceled: boolean; rsvps: HostRsvp[] };

/** Every event with its replies, so opening an event needs no second trip. */
export async function fetchEvents(): Promise<HostEvent[]> {
  const owner = (await fetchHost())?.owner ?? '';
  const [events, rsvps] = await Promise.all([
    allPages((nextToken) =>
      backend.models.Event.eventsByOwner({ owner }, { limit: 1000, nextToken }),
    ),
    allPages((nextToken) =>
      backend.models.Rsvp.rsvpsByOwner({ owner }, { limit: 1000, nextToken }),
    ),
  ]);
  const replies = Map.groupBy(
    rsvps.flatMap(({ guestId, ...rsvp }) =>
      isRsvpStatus(rsvp.status)
        ? [
            {
              ...rsvp,
              status: rsvp.status,
              guests: (rsvp.guests ?? []).filter((g) => g !== null),
              ...(guestId ? { guestId } : {}),
            },
          ]
        : [],
    ),
    (rsvp) => rsvp.eventId,
  );
  return events.map((event) => ({
    ...event,
    callLink: event.callLink ?? '',
    bannerKey: event.bannerKey ?? '',
    afterNote: event.afterNote ?? '',
    afterLink: event.afterLink ?? '',
    rsvps: (replies.get(event.id) ?? []).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  }));
}

export async function createEvent(details: EventDetails): Promise<HostEvent> {
  const event = { ...details, id: newSlug(), canceled: false, afterNote: '', afterLink: '' };
  await unwrap(backend.models.Event.create(event), 'Couldn’t create the event. Try again.');
  return { ...event, rsvps: [] };
}

export type EventChange = {
  id: string;
  change: Partial<EventDetails & AfterParty & { canceled: boolean }>;
};

export async function updateEvent({ id, change }: EventChange): Promise<void> {
  await unwrap(backend.models.Event.update({ id, ...change }), 'Couldn’t save your changes.');
}

export async function removeRsvp({ eventId, id }: Pick<HostRsvp, 'eventId' | 'id'>): Promise<void> {
  await unwrap(backend.models.Rsvp.delete({ eventId, id }), 'Couldn’t remove that reply.');
}

/** The event goes first, so its link stops taking replies before they're cleared. */
export async function deleteEvent({ id, rsvps }: HostEvent): Promise<void> {
  await unwrap(backend.models.Event.delete({ id }), 'Couldn’t delete the event.');
  await Promise.all(rsvps.map(removeRsvp));
}
