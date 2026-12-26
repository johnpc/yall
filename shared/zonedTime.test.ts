import { expect, it } from 'vitest';
import { fromZoned, isTimeZone, toZoned } from './zonedTime';

it.each([
  ['2027-01-16T19:00', 'America/Detroit', '2027-01-17T00:00:00.000Z'],
  ['2027-07-16T19:00', 'America/Detroit', '2027-07-16T23:00:00.000Z'],
  ['2027-01-16T09:30', 'Asia/Kolkata', '2027-01-16T04:00:00.000Z'],
  // Either side of the clock change on March 14, 2027.
  ['2027-03-14T01:30', 'America/Detroit', '2027-03-14T06:30:00.000Z'],
  ['2027-03-14T03:30', 'America/Detroit', '2027-03-14T07:30:00.000Z'],
])('%s in %s is %s, and back', (local, zone, instant) => {
  expect(fromZoned(local, zone)).toBe(instant);
  expect(toZoned(instant, zone)).toBe(local);
});

it('knows a time zone from a guess', () => {
  expect(isTimeZone('America/Detroit')).toBe(true);
  expect(isTimeZone('Ann Arbor')).toBe(false);
});
