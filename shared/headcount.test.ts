import { describe, expect, it } from 'vitest';
import { answeredThemselves, headcount, people } from './headcount';
import type { Rsvp } from './invite';

const reply = (name: string, change: Partial<Rsvp> = {}): Rsvp => ({
  name,
  status: 'going',
  partySize: 1,
  note: '',
  guests: [],
  ...change,
});

describe('the headcount', () => {
  it('counts a guest and everyone they bring', () => {
    const rsvps = [reply('Ana', { partySize: 3, guests: ['Sam Lee'] })];
    expect(people(rsvps)).toEqual([
      { name: 'Ana', status: 'going', via: null },
      { name: 'Sam Lee', status: 'going', via: 'Ana' },
      { name: '', status: 'going', via: 'Ana' },
    ]);
    expect(headcount(rsvps, 'going')).toBe(3);
  });

  it('counts a friend once when they reply themselves, with their own answer', () => {
    const rsvps = [
      reply('Ana', { partySize: 2, guests: ['Sam Lee'] }),
      reply('sam  lee', { status: 'no' }),
    ];
    expect(headcount(rsvps, 'going')).toBe(1);
    expect(headcount(rsvps, 'no')).toBe(1);
    expect(answeredThemselves(rsvps[0] ?? reply(''), rsvps)).toEqual(['Sam Lee']);
  });

  it('counts a friend two guests both bring once', () => {
    const rsvps = [
      reply('Ana', { partySize: 2, guests: ['Sam'] }),
      reply('Ben', { partySize: 2, guests: ['Sam'] }),
    ];
    expect(headcount(rsvps, 'going')).toBe(3);
  });

  it('counts a name once when it replies again, with the latest answer', () => {
    const again = { ...reply('Sam'), status: 'maybe' as const };
    expect(headcount([reply('Sam'), reply('Ana'), again], 'going')).toBe(1);
    expect(headcount([reply('Sam'), reply('Ana'), again], 'maybe')).toBe(1);
  });
});
