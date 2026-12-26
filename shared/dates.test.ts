import { describe, expect, it } from 'vitest';
import { countdown, longDate, shortDateTime, timeRange } from './dates';
import { sampleInvite } from './testing/sampleInvite';

const invite = sampleInvite();

describe('dates', () => {
  it('uses the event’s own time zone', () => {
    expect(longDate(invite)).toBe('Saturday, January 16');
    expect(shortDateTime(invite)).toBe('Sat, Jan 16, 7:00 PM');
    expect(shortDateTime({ ...invite, timeZone: 'America/Los_Angeles' })).toBe(
      'Sat, Jan 16, 4:00 PM',
    );
  });

  it('names the end day only when the event really spans days', () => {
    expect(timeRange(invite)).toBe('7:00 PM to 10:00 PM EST');
    expect(timeRange({ ...invite, endsAt: '2027-01-17T06:00:00Z' })).toBe(
      '7:00 PM to Sun 1:00 AM EST',
    );
    expect(timeRange({ ...invite, endsAt: '2027-01-18T17:00:00Z' })).toBe(
      '7:00 PM to Jan 18, 12:00 PM EST',
    );
  });

  it.each([
    ['2027-01-11T12:00:00Z', 'In 5 days'],
    ['2027-01-16T03:00:00Z', 'Tomorrow'],
    ['2027-01-16T15:00:00Z', 'Today'],
    ['2027-01-17T01:00:00Z', 'Happening now'],
    ['2027-01-17T04:00:00Z', ''],
  ])('counts down from %s: %s', (now, expected) => {
    expect(countdown(invite, new Date(now))).toBe(expected);
  });
});
