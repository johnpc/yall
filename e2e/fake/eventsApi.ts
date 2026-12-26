import type {
  EventChange,
  EventDetails,
  HostEvent,
  HostRsvp,
} from '../../src/features/events/eventsApi';
import { newSlug } from '../../shared/slug';
import { fetchHost } from './authApi';
import type { FakeCall } from './world';

type Unowned<Call> = Call extends FakeCall ? Omit<Call, 'owner'> : never;

async function ask(call: Unowned<FakeCall>): Promise<HostEvent[]> {
  const owner = (await fetchHost())?.owner ?? '';
  return (
    await fetch('/fake', { method: 'POST', body: JSON.stringify({ ...call, owner }) })
  ).json();
}

export const fetchEvents = () => ask({ op: 'list' });

export async function createEvent(details: EventDetails): Promise<HostEvent> {
  const event = {
    ...details,
    id: newSlug(),
    canceled: false,
    afterNote: '',
    afterLink: '',
    rsvps: [],
  };
  await ask({ op: 'create', event });
  return event;
}

export const updateEvent = async (input: EventChange) => void (await ask({ op: 'update', input }));
export const deleteEvent = async ({ id }: HostEvent) => void (await ask({ op: 'delete', id }));
export const removeRsvp = async ({ eventId, id }: HostRsvp) =>
  void (await ask({ op: 'removeReply', eventId, id }));
