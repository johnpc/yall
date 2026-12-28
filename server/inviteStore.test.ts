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
  const { db, events, rsvps, guests } = fakeTables();
  events.set(event.id, { ...event, ...change });
  const names = { eventTable: 'events', rsvpTable: 'rsvps', guestTable: 'guests' };
  return { rsvps, guests, store: createInviteStore(db, names) };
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

  it('names everyone who might come, but not who can’t', async () => {
    const { store } = setUp();
    await store.reply('abc', 'token-a', {
      ...rsvp,
      name: 'Cy Park',
      status: 'maybe',
      partySize: 1,
    });
    await store.reply('abc', 'token-b', { ...rsvp, name: 'Dee Lin', status: 'no', partySize: 1 });
    const invite = await store.find('abc');
    expect(invite).toMatchObject({ maybes: ['Cy Park'] });
    expect(JSON.stringify(invite)).not.toContain('Dee Lin');
  });

  it('ignores replies and guests another host slipped under this event', async () => {
    const { store, rsvps, guests } = setUp();
    const stamp = { createdAt: '', updatedAt: '' };
    rsvps.set('abc/host-keymal000001', {
      ...rsvp,
      ...stamp,
      id: 'host-keymal000001',
      eventId: 'abc',
      owner: 'sub::mallory',
      name: 'Fake Guest',
      partySize: 9,
      __typename: 'Rsvp',
    });
    guests.set('abc/keymal000001', {
      ...stamp,
      id: 'keymal000001',
      eventId: 'abc',
      owner: 'sub::mallory',
      name: 'Planted Name',
      phone: '1',
      __typename: 'Guest',
    });
    const invite = await store.find('abc');
    expect(invite).toMatchObject({ goingCount: 0, invited: [] });
    expect(JSON.stringify(invite)).not.toMatch(/Fake Guest|Planted Name/);
    expect(await store.invited('abc', 'keymal000001')).toBeNull();
  });

  it('names who’s invited until they answer or someone brings them, never their key or number', async () => {
    const { store, guests } = setUp();
    for (const [id, name] of [
      ['keysam000001', 'Sam Lee'],
      ['keydee000001', 'Dee Lin'],
      ['keycy0000001', 'Cy Park'],
      ['keyeve000001', 'Eve Stone'],
    ] as const)
      guests.set(`abc/${id}`, {
        id,
        name,
        eventId: 'abc',
        owner: 'sub::june',
        phone: '989-555-0100',
        createdAt: '',
        updatedAt: '',
        __typename: 'Guest',
      });
    await store.reply('abc', 'token-a', { ...rsvp, guests: ['Cy Park'] });
    await store.reply('abc', 'token-b', { ...rsvp, name: 'Dee', status: 'no' }, 'keydee000001');
    const invite = await store.find('abc');
    expect(invite?.invited).toEqual(['Sam Lee', 'Eve Stone']);
    expect(JSON.stringify(invite)).not.toMatch(/key(sam|dee|cy|eve)0|555-0100/);
    const closed = setUp({ showGuestList: false });
    for (const [key, row] of guests) closed.guests.set(key, row);
    expect((await closed.store.find('abc'))?.invited).toEqual([]);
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

  it('remembers which personal link a reply came through, for good', async () => {
    const { store, rsvps, guests } = setUp();
    guests.set('abc/invitedkey01', {
      id: 'invitedkey01',
      eventId: 'abc',
      owner: 'sub::june',
      name: 'Sam Lee',
      phone: '555',
      createdAt: '',
      updatedAt: '',
      __typename: 'Guest',
    });
    expect(await store.invited('abc', 'invitedkey01')).toBe('Sam Lee');
    expect(await store.invited('abc', 'nope00000000')).toBeNull();
    await store.reply('abc', 'token-a', rsvp, 'invitedkey01');
    await store.reply('abc', 'token-a', { ...rsvp, status: 'maybe' });
    await store.reply('abc', 'token-b', rsvp, 'unknownkey00');
    const rows = [...rsvps.values()];
    expect(rows.find((r) => r.name === rsvp.name && r.status === 'maybe')?.guestId).toBe(
      'invitedkey01',
    );
    expect(rows.filter((r) => r.guestId).length).toBe(1);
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
