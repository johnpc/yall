import { beforeEach, expect, it, vi } from 'vitest';
import { sampleEvent, sampleRsvp } from '../../testing/sampleEvent';
import * as authApi from '../auth/authApi';
import { createEvent, deleteEvent, fetchEvents, updateEvent } from './eventsApi';
import { answerFor, removeRsvp } from './repliesApi';

const { Event, Rsvp } = vi.hoisted(() => ({
  Event: { eventsByOwner: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
  Rsvp: { rsvpsByOwner: vi.fn(), delete: vi.fn(), create: vi.fn(), update: vi.fn() },
}));
vi.mock('../../lib/backend', () => ({ backend: { models: { Event, Rsvp } } }));

const { rsvps: _none, ...row } = sampleEvent();

beforeEach(() => {
  vi.spyOn(authApi, 'fetchHost').mockResolvedValue({
    owner: 'sub::june',
    name: 'June',
    email: 'june@example.com',
  });
  for (const call of [...Object.values(Event), ...Object.values(Rsvp)])
    call.mockReset().mockResolvedValue({ data: null });
});

it('joins the host’s events with every page of replies', async () => {
  Event.eventsByOwner.mockResolvedValue({ data: [row] });
  Rsvp.rsvpsByOwner
    .mockResolvedValueOnce({ data: [sampleRsvp()], nextToken: 'more' })
    .mockResolvedValueOnce({
      data: [sampleRsvp({ id: 'rsvp-2' }), sampleRsvp({ id: 'stray', eventId: 'gone' })],
    });
  const [event] = await fetchEvents();
  expect(event?.rsvps.map(({ id }) => id)).toEqual(['rsvp-1', 'rsvp-2']);
  expect(Event.eventsByOwner).toHaveBeenCalledWith({ owner: 'sub::june' }, expect.anything());
  expect(Rsvp.rsvpsByOwner).toHaveBeenLastCalledWith(
    { owner: 'sub::june' },
    { limit: 1000, nextToken: 'more' },
  );
});

it('gives each event an unguessable address', async () => {
  const [first, second] = [await createEvent(row), await createEvent(row)];
  expect(first.id).toMatch(/^[a-z2-9]{12}$/);
  expect(first.id).not.toBe(second.id);
  expect(Event.create).toHaveBeenCalledWith(
    expect.objectContaining({ id: first.id, canceled: false }),
  );
});

it('changes only what it was given', async () => {
  await updateEvent({ id: 'e1', change: { canceled: true } });
  expect(Event.update).toHaveBeenCalledWith({ id: 'e1', canceled: true });
  await removeRsvp(sampleRsvp());
  expect(Rsvp.delete).toHaveBeenCalledWith({ eventId: 'event-1', id: 'rsvp-1' });
});

it('clears an event’s replies along with it', async () => {
  await deleteEvent(sampleEvent({ rsvps: [sampleRsvp(), sampleRsvp({ id: 'rsvp-2' })] }));
  expect(Event.delete).toHaveBeenCalledWith({ id: 'event-1' });
  expect(Rsvp.delete).toHaveBeenCalledTimes(2);
});

it('turns a failure into a sentence for the host', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const refused = { data: null, errors: [{ message: 'Unauthorized' }] };
  Event.eventsByOwner.mockResolvedValue(refused);
  Event.create.mockResolvedValue(refused);
  await expect(fetchEvents()).rejects.toThrow('Couldn’t load your events.');
  await expect(createEvent(row)).rejects.toThrow('Couldn’t create the event. Try again.');
});

it('writes the host’s answer as one row per guest, replaced when they answer again', async () => {
  Rsvp.create.mockResolvedValue({ data: {}, errors: undefined });
  Rsvp.update.mockResolvedValue({ data: {}, errors: undefined });
  const answer = {
    eventId: 'e1',
    guestId: 'keysam000001',
    name: 'Sam Lee',
    status: 'going' as const,
  };
  await answerFor({ ...answer, again: false });
  expect(Rsvp.create).toHaveBeenCalledWith({
    eventId: 'e1',
    id: 'host-keysam000001',
    guestId: 'keysam000001',
    name: 'Sam Lee',
    status: 'going',
    partySize: 1,
    note: '',
    guests: [],
  });
  await answerFor({ ...answer, status: 'no', again: true });
  expect(Rsvp.update.mock.calls[0]?.[0]).toMatchObject({ id: 'host-keysam000001', status: 'no' });
});
