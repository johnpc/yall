import { expect, it } from 'vitest';
import { sampleEvent, sampleRsvp } from '../../testing/sampleEvent';
import { groupReplies, splitByTime } from './summary';

it('counts people, not replies', () => {
  const groups = groupReplies([
    sampleRsvp(),
    sampleRsvp({ id: '2', party_size: 1 }),
    sampleRsvp({ id: '3', status: 'no', party_size: 1 }),
  ]);
  expect(groups.map(({ label, people }) => [label, people])).toEqual([
    ['Going', 3],
    ['Maybe', 0],
    ['Can’t go', 1],
  ]);
});

it('lists the next event first and the latest past event first', () => {
  const on = (id: string, day: string) =>
    sampleEvent({ id, starts_at: `${day}T00:00:00Z`, ends_at: `${day}T03:00:00Z` });
  const events = [
    on('later', '2027-03-01'),
    on('old', '2026-01-01'),
    on('soon', '2027-02-01'),
    on('recent', '2026-12-01'),
  ];
  const { upcoming, past } = splitByTime(events, new Date('2027-01-01'));
  expect(upcoming.map(({ id }) => id)).toEqual(['soon', 'later']);
  expect(past.map(({ id }) => id)).toEqual(['recent', 'old']);
});
