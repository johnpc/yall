import type { APIRequestContext } from '@playwright/test';
import type { HostEvent } from '../../src/features/events/eventsApi';
import { newSlug } from '../../shared/slug';
import type { FakeCall } from '../fake/world';

export const PASSWORD = 'Fake-backend-only-1';
export const newEmail = () => `host-${newSlug()}@example.com`;

const HOUR = 3_600_000;

/** Has a host of its own throw an event in five days. */
export async function throwEvent(request: APIRequestContext, title: string, place: string) {
  const owner = newEmail();
  const start = Date.now() + 5 * 24 * HOUR;
  const event: HostEvent = {
    id: newSlug(),
    title,
    hostName: 'June Park',
    description: '',
    locationName: place,
    address: '',
    callLink: '',
    bannerKey: '',
    afterNote: '',
    afterLink: '',
    startsAt: new Date(start).toISOString(),
    endsAt: new Date(start + 3 * HOUR).toISOString(),
    timeZone: 'America/Detroit',
    theme: 'porch',
    showGuestList: true,
    canceled: false,
    rsvps: [],
  };
  const ask = (data: FakeCall) => request.post('/fake', { data });
  await ask({ op: 'create', owner, event });
  const cancel = async () =>
    void (await ask({ op: 'update', owner, input: { id: event.id, change: { canceled: true } } }));
  return { slug: event.id, owner, cancel };
}

/** Moves the host's event into the past, as the clock would. */
export async function endEvent(request: APIRequestContext, owner: string, slug: string) {
  const change = {
    startsAt: new Date(Date.now() - 5 * HOUR).toISOString(),
    endsAt: new Date(Date.now() - 2 * HOUR).toISOString(),
  };
  await request.post('/fake', { data: { op: 'update', owner, input: { id: slug, change } } });
}
