// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeTables } from '../e2e/fake/tables';
import type { Rsvp } from '../shared/invite';
import { createInviteStore } from './inviteStore';
import type { EventItem } from './items';

const rsvp: Rsvp = {
  name: 'Ana Ruiz',
  status: 'going',
  partySize: 2,
  note: 'Bringing salad',
  guests: [],
};
const event: EventItem = {
  id: 'abc',
  owner: 'sub::june',
  title: 'Supper',
  hostName: 'June',
  description: '',
  locationName: 'Our place',
  address: '',
  startsAt: '2027-01-17T00:00:00.000Z',
  endsAt: '2027-01-17T03:00:00.000Z',
  timeZone: 'America/Detroit',
  theme: 'supper',
  showGuestList: true,
  canceled: false,
  createdAt: '2027-01-01T00:00:00.000Z',
  updatedAt: '2027-01-01T00:00:00.000Z',
  __typename: 'Event',
};

function setUp(change: Partial<EventItem> = {}) {
  const { db, events, rsvps } = fakeTables();
  events.set(event.id, { ...event, ...change });
  return { rsvps, store: createInviteStore(db, { eventTable: 'events', rsvpTable: 'rsvps' }) };
}

beforeEach(() => vi.useFakeTimers({ now: new Date('2027-01-10T00:00:00Z'), toFake: ['Date'] }));
afterEach(() => vi.useRealTimers());

describe('finding an invite', () => {
  it('counts people and names who’s going, first reply first', async () => {
    const { store } = setUp();
    await store.reply('abc', 'token-a', rsvp);
    vi.setSystemTime('2027-01-11T00:00:00Z');
    await store.reply('abc', 'token-b', { ...rsvp, name: 'Ben', partySize: 1 });
    await store.reply('abc', 'token-c', { ...rsvp, name: 'Cy', status: 'maybe' });
    expect(await store.find('abc')).toMatchObject({
      slug: 'abc',
      goingCount: 3,
      guests: ['Ana Ruiz', 'Ben'],
      version: Date.parse(event.updatedAt),
    });
  });

  it('never sends guests the owner, notes, or a list the host keeps private', async () => {
    const { store } = setUp({ showGuestList: false });
    await store.reply('abc', 'token-a', rsvp);
    const sent = JSON.stringify(await store.find('abc'));
    for (const secret of ['sub::june', 'Bringing salad', 'Ana']) expect(sent).not.toContain(secret);
  });

  it('is null for an unknown slug', async () => {
    expect(await setUp().store.find('nope')).toBeNull();
  });
});

describe('replying', () => {
  it('keeps one reply per guest, found only with their token', async () => {
    const { store, rsvps } = setUp();
    await store.reply('abc', 'token-a', rsvp);
    await store.reply('abc', 'token-a', { ...rsvp, status: 'no' });
    expect(rsvps.size).toBe(1);
    expect(await store.findReply('abc', 'token-a')).toEqual({ ...rsvp, status: 'no' });
    expect(await store.findReply('abc', 'token-b')).toBeNull();
  });

  it('files the reply under the event’s host and never stores the token', async () => {
    const { store, rsvps } = setUp();
    await store.reply('abc', 'token-a', rsvp);
    const [saved] = rsvps.values();
    expect(saved).toMatchObject({ owner: 'sub::june', eventId: 'abc', __typename: 'Rsvp' });
    expect(JSON.stringify(saved)).not.toContain('token-a');
  });

  it.each([
    [{ canceled: true }, 'event_canceled'],
    [{ endsAt: '2027-01-01T00:00:00Z' }, 'event_over'],
  ])('refuses when the event is %o', async (change, reason) => {
    const { store, rsvps } = setUp(change);
    expect(await store.reply('abc', 'token-a', rsvp)).toBe(reason);
    expect(rsvps.size).toBe(0);
  });

  it('refuses an unknown event', async () => {
    expect(await setUp().store.reply('nope', 'token-a', rsvp)).toBe('invite_not_found');
  });

  it('stops new guests at the limit but lets earlier ones change their mind', async () => {
    const { store } = setUp();
    for (let guest = 0; guest < 1000; guest += 1) await store.reply('abc', `token-${guest}`, rsvp);
    expect(await store.reply('abc', 'one-more', rsvp)).toBe('event_full');
    expect(await store.reply('abc', 'token-5', { ...rsvp, status: 'no' })).toBeNull();
  });
});
