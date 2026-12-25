import { createClient } from '@aws-amplifygen3/backend-client-js';
import { beforeEach, expect, it, vi } from 'vitest';
import { sampleEvent } from '../../testing/sampleEvent';
import { createEvent, deleteEvent, fetchEvents, removeRsvp, updateEvent } from './eventsApi';

const fetch = vi.hoisted(() => vi.fn<typeof globalThis.fetch>());
vi.mock('../../lib/backend', () => ({
  backend: createClient('http://localhost:1', 'key', { global: { fetch } }),
}));

const answer = (body: object | null, status = 200) =>
  fetch.mockImplementation(
    async () =>
      new Response(body && JSON.stringify(body), {
        status,
        headers: { 'content-type': 'application/json' },
      }),
  );
const lastUrl = () => decodeURIComponent(String(fetch.mock.lastCall?.[0]));

beforeEach(() => fetch.mockReset());

it('loads events with their replies in one request', async () => {
  answer([sampleEvent()]);
  expect(await fetchEvents()).toEqual([sampleEvent()]);
  expect(lastUrl()).toContain('rsvps(id,name,status,party_size,note,created_at)');
});

it('returns the created event, with no replies yet', async () => {
  const { rsvps: _none, ...row } = sampleEvent();
  answer(row, 201);
  expect(await createEvent(row)).toEqual({ ...row, rsvps: [] });
});

it('changes only the row it was given', async () => {
  answer(null, 204);
  await updateEvent({ id: 'e1', change: { canceled: true } });
  expect(lastUrl()).toContain('events?id=eq.e1');
  await deleteEvent('e2');
  expect(lastUrl()).toContain('events?id=eq.e2');
  await removeRsvp({ eventId: 'e1', rsvpId: 'r1' });
  expect(lastUrl()).toContain('rsvps?id=eq.r1');
});

it('turns a failure into a sentence for the host', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  answer({ code: '42501', message: 'permission denied', details: null, hint: null }, 403);
  await expect(fetchEvents()).rejects.toThrow('Couldn’t load your events.');
  await expect(createEvent(sampleEvent())).rejects.toThrow('Couldn’t create the event. Try again.');
});
