import { describe, expect, it } from 'vitest';
import { parseInvite, parseRsvp } from './invite';
import type { Json } from './json';
import { sampleInvite } from './testing/sampleInvite';

describe('parseInvite', () => {
  it('reads what the backend returns', () => {
    const wire: Json = JSON.parse(JSON.stringify(sampleInvite()));
    expect(parseInvite(wire)).toEqual(sampleInvite());
  });

  it('is null when nothing matched the slug', () => {
    expect(parseInvite(null)).toBeNull();
    expect(parseInvite({})).toBeNull();
    expect(parseInvite([])).toBeNull();
  });

  it('falls back to empty values for fields of the wrong type', () => {
    expect(parseInvite({ slug: 'a', title: 4, goingCount: 'x', guests: 'Ana' })).toMatchObject({
      title: '',
      goingCount: 0,
      guests: [],
      canceled: false,
    });
  });
});

describe('parseRsvp', () => {
  const good = { name: ' Ana ', status: 'going', partySize: 2, note: ' hi ' };

  it('trims a valid reply', () => {
    expect(parseRsvp(good)).toEqual({
      name: 'Ana',
      status: 'going',
      partySize: 2,
      note: 'hi',
      guests: [],
    });
  });

  it('keeps the names of the people a guest brings', () => {
    expect(parseRsvp({ ...good, partySize: 3, guests: [' Sam Lee ', 'Cy'] })?.guests).toEqual([
      'Sam Lee',
      'Cy',
    ]);
  });

  it.each([
    ['a blank name', { ...good, name: '  ' }],
    ['a long name', { ...good, name: 'x'.repeat(61) }],
    ['a long note', { ...good, note: 'x'.repeat(281) }],
    ['an unknown status', { ...good, status: 'perhaps' }],
    ['more names than people', { ...good, partySize: 2, guests: ['Sam', 'Cy'] }],
    ['a blank companion', { ...good, partySize: 2, guests: ['  '] }],
    ['no guests', { ...good, partySize: 0 }],
    ['a crowd', { ...good, partySize: 21 }],
    ['part of a person', { ...good, partySize: 1.5 }],
    ['nothing', null],
  ])('refuses %s', (_label, value) => {
    expect(parseRsvp(value)).toBeNull();
  });
});
