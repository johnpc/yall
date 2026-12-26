import type { Rsvp } from '../../../shared/invite';
import { isRsvpStatus } from '../../../shared/invite';
import { backend } from '../../lib/backend';
import { fetchHost } from '../auth/authApi';
import { newSlug } from './slug';

export interface EventDetails {
  title: string;
  hostName: string;
  description: string;
  locationName: string;
  address: string;
  callLink: string;
  startsAt: string;
  endsAt: string;
  timeZone: string;
  theme: string;
  showGuestList: boolean;
}

export type HostRsvp = Rsvp & { id: string; eventId: string; createdAt: string };
/** `id` is also the slug in the invite's link. */
export type HostEvent = EventDetails & { id: string; canceled: boolean; rsvps: HostRsvp[] };

interface Answer<Data> {
  data: Data;
  errors?: { message: string }[];
}

/** Unwraps an AppSync answer, which reports failure beside the data instead of throwing. */
async function unwrap<Data>(call: Promise<Answer<Data>>, sentence: string): Promise<Answer<Data>> {
  const answer = await call;
  if (!answer.errors?.length) return answer;
  console.error(answer.errors);
  throw new Error(sentence);
}

type Page<Row> = Answer<Row[]> & { nextToken?: string | null };

async function allPages<Row>(
  fetchPage: (nextToken?: string) => Promise<Page<Row>>,
): Promise<Row[]> {
  const rows: Row[] = [];
  let nextToken: string | undefined;
  do {
    const page: Page<Row> = await unwrap(fetchPage(nextToken), 'Couldn’t load your events.');
    rows.push(...page.data);
    nextToken = page.nextToken ?? undefined;
  } while (nextToken);
  return rows;
}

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
    rsvps.flatMap((rsvp) =>
      isRsvpStatus(rsvp.status)
        ? [{ ...rsvp, status: rsvp.status, guests: (rsvp.guests ?? []).filter((g) => g !== null) }]
        : [],
    ),
    (rsvp) => rsvp.eventId,
  );
  return events.map((event) => ({
    ...event,
    callLink: event.callLink ?? '',
    rsvps: replies.get(event.id) ?? [],
  }));
}

export async function createEvent(details: EventDetails): Promise<HostEvent> {
  const event = { ...details, id: newSlug(), canceled: false };
  await unwrap(backend.models.Event.create(event), 'Couldn’t create the event. Try again.');
  return { ...event, rsvps: [] };
}

export type EventChange = { id: string; change: Partial<EventDetails & { canceled: boolean }> };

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
