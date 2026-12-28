import { describe, expect, it } from 'vitest';
import { sampleRsvp } from '../../testing/sampleEvent';
import type { HostGuest } from './guestsApi';
import { filterRows, guestRows } from './rows';

const guest = (id: string, name: string): HostGuest => ({
  eventId: 'event-1',
  id,
  name,
  phone: '989-555-0100',
  textedAt: null,
});
const guests = [
  guest('g-zed', 'Zed Ames'),
  guest('g-kat', 'Katharine Greene'),
  guest('g-shai', 'Shai Madjar'),
  guest('g-bo', 'Bo Chen'),
  guest('g-al', 'Al Diaz'),
];
const rsvps = [
  sampleRsvp({ id: 'r-kat', name: 'Katharine Greene', partySize: 2, guests: ['Shai 🥄'] }),
  sampleRsvp({ id: 'r-bo', name: 'Bo Chen', status: 'no', partySize: 1 }),
  sampleRsvp({ id: 'r-al', name: 'Al Diaz', status: 'maybe', partySize: 1 }),
  sampleRsvp({ id: 'r-new', name: 'Walk In', partySize: 1 }),
];

describe('the guest list rows', () => {
  const rows = guestRows(guests, rsvps);

  it('puts going first, then maybe, can’t go and no reply, by name within each', () => {
    expect(rows.map(({ name, status }) => `${name}: ${status}`)).toEqual([
      'Katharine Greene: going',
      'Shai Madjar: going',
      'Walk In: going',
      'Al Diaz: maybe',
      'Bo Chen: no',
      'Zed Ames: none',
    ]);
  });

  it('says who answered for a plus-one, and lists someone who replied without an invite', () => {
    expect(rows.find(({ key }) => key === 'g-shai')).toMatchObject({
      via: 'Katharine Greene',
      reply: null,
    });
    expect(rows.find(({ key }) => key === 'r-new')).toMatchObject({ guest: null, via: null });
    expect(rows.find(({ key }) => key === 'g-kat')?.reply?.id).toBe('r-kat');
  });

  it('filters by where people stand', () => {
    expect(filterRows(rows, 'none').map(({ name }) => name)).toEqual(['Zed Ames']);
    expect(filterRows(rows, 'going')).toHaveLength(3);
    expect(filterRows(rows, 'all')).toHaveLength(6);
  });

  it('lets a guest’s own reply outrank the answer the host took for them', () => {
    const zed = guest('g-zed', 'Zed Ames');
    const host = sampleRsvp({
      id: 'host-g-zed',
      guestId: 'g-zed',
      name: 'Zed Ames',
      status: 'maybe',
    });
    expect(guestRows([zed], [host])[0]).toMatchObject({
      status: 'maybe',
      reply: { id: 'host-g-zed' },
    });
    const own = sampleRsvp({ id: 'own', guestId: 'g-zed', name: 'Zed Ames', status: 'no' });
    expect(guestRows([zed], [host, own])).toMatchObject([{ status: 'no', reply: { id: 'own' } }]);
  });
});
