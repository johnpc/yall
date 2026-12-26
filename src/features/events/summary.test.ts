import { expect, it } from 'vitest';
import { sampleEvent, sampleRsvp } from '../../testing/sampleEvent';
import { groupByTiming, groupReplies } from './summary';

it('counts people, not replies', () => {
  const groups = groupReplies([
    sampleRsvp(),
    sampleRsvp({ id: '2', name: 'Ben Osei', partySize: 1 }),
    sampleRsvp({ id: '3', name: 'Cy Park', status: 'no', partySize: 1 }),
  ]);
  expect(groups.map(({ label, people }) => [label, people])).toEqual([
    ['Going', 3],
    ['Maybe', 0],
    ['Can’t go', 1],
  ]);
});

it('lists the next event first, the latest past event first, and tonight on its own', () => {
  const on = (id: string, day: string) =>
    sampleEvent({ id, startsAt: `${day}T00:00:00Z`, endsAt: `${day}T03:00:00Z` });
  const events = [
    on('later', '2027-03-01'),
    on('old', '2026-01-01'),
    on('soon', '2027-02-01'),
    on('tonight', '2027-01-01'),
    on('recent', '2026-12-01'),
  ];
  const { happening, upcoming, over } = groupByTiming(events, new Date('2027-01-01T01:00:00Z'));
  expect(happening.map(({ id }) => id)).toEqual(['tonight']);
  expect(upcoming.map(({ id }) => id)).toEqual(['soon', 'later']);
  expect(over.map(({ id }) => id)).toEqual(['recent', 'old']);
});
