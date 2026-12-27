import { expect, it } from 'vitest';
import { sampleEvent, sampleRsvp } from '../../testing/sampleEvent';
import { feedDays } from './feed';

it('lists replies to every event newest first, by the day they came in', () => {
  const at = (id: string, createdAt: string, updatedAt = createdAt) =>
    sampleRsvp({ id, createdAt, updatedAt });
  const events = [
    sampleEvent({
      rsvps: [
        at('old', '2026-12-20T15:00:00Z'),
        // First came in long ago, changed today.
        at('changed', '2026-12-18T15:00:00Z', '2026-12-27T14:00:00Z'),
      ],
    }),
    sampleEvent({
      id: 'event-2',
      // Late evening in Detroit, already the 27th in UTC.
      rsvps: [at('late', '2026-12-27T03:00:00Z'), at('new', '2026-12-27T15:00:00Z')],
    }),
  ];
  const days = feedDays(events, new Date('2026-12-27T17:00:00Z'));
  expect(days.map(({ label, entries }) => [label, entries.map((e) => e.rsvp.id)])).toEqual([
    ['Today', ['new', 'changed']],
    ['Yesterday', ['late']],
    ['Sunday, December 20', ['old']],
  ]);
  expect(days[0]?.entries.map((e) => e.updated)).toEqual([false, true]);
});
