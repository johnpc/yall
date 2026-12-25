import type { EventDetails, EventRow, RsvpRow } from '../../../shared/database';
import { backend } from '../../lib/backend';

export type HostRsvp = Omit<RsvpRow, 'event_id' | 'updated_at'>;
export type HostEvent = EventRow & { rsvps: HostRsvp[] };

interface DataFailure {
  message: string;
}

function check(error: DataFailure | null, sentence: string): void {
  if (!error) return;
  console.error(error.message);
  throw new Error(sentence);
}

/** Every event with its replies in one request, so opening an event needs no second trip. */
export async function fetchEvents(): Promise<HostEvent[]> {
  const { data, error } = await backend
    .from('events')
    .select('*, rsvps(id, name, status, party_size, note, created_at)')
    .order('starts_at', { ascending: true });
  check(error, 'Couldn’t load your events.');
  return data ?? [];
}

export async function createEvent(details: EventDetails): Promise<HostEvent> {
  const { data, error } = await backend.from('events').insert(details).select('*').single();
  check(error, 'Couldn’t create the event. Try again.');
  if (!data) throw new Error('Couldn’t create the event. Try again.');
  return { ...data, rsvps: [] };
}

export type EventChange = { id: string; change: Partial<EventDetails & { canceled: boolean }> };

export async function updateEvent({ id, change }: EventChange): Promise<void> {
  const { error } = await backend.from('events').update(change).eq('id', id);
  check(error, 'Couldn’t save your changes.');
}

export async function deleteEvent(id: string): Promise<void> {
  const { error } = await backend.from('events').delete().eq('id', id);
  check(error, 'Couldn’t delete the event.');
}

export type RsvpRemoval = { eventId: string; rsvpId: string };

export async function removeRsvp({ rsvpId }: RsvpRemoval): Promise<void> {
  const { error } = await backend.from('rsvps').delete().eq('id', rsvpId);
  check(error, 'Couldn’t remove that reply.');
}
