import type { Invite } from './invite';

type When = Pick<Invite, 'startsAt' | 'endsAt' | 'timeZone'>;

const format = (iso: string, timeZone: string, options: Intl.DateTimeFormatOptions): string =>
  new Intl.DateTimeFormat('en-US', { timeZone, ...options })
    .format(new Date(iso))
    .replaceAll(' ', ' ');

/** "Saturday, January 16" in the event's own time zone. */
export const longDate = ({ startsAt, timeZone }: When): string =>
  format(startsAt, timeZone, { weekday: 'long', month: 'long', day: 'numeric' });

/** "Sat, Jan 16, 7:00 PM", for previews and lists. */
export const shortDateTime = ({ startsAt, timeZone }: When): string =>
  format(startsAt, timeZone, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

/** "7:00 PM to 10:00 PM EST"; "to Sun 1:00 AM" past midnight; "to Jan 18, 12:00 PM" for a longer span. */
export function timeRange({ startsAt, endsAt, timeZone }: When): string {
  const clock = { hour: 'numeric', minute: '2-digit' } as const;
  const day = { month: 'short', day: 'numeric' } as const;
  const sameDay = format(startsAt, timeZone, day) === format(endsAt, timeZone, day);
  const lateNight = Date.parse(endsAt) - Date.parse(startsAt) < 12 * 3_600_000;
  const endStyle = sameDay
    ? clock
    : lateNight
      ? { weekday: 'short' as const, ...clock }
      : { ...day, ...clock };
  const end = format(endsAt, timeZone, endStyle);
  const zone = format(startsAt, timeZone, { hour: 'numeric', timeZoneName: 'short' })
    .split(' ')
    .at(-1);
  return `${format(startsAt, timeZone, clock)} to ${end} ${zone}`;
}

/** "Tomorrow", "In 5 days", "Happening now"; empty once it is over. */
export function countdown({ startsAt, endsAt, timeZone }: When, now: Date): string {
  if (now.getTime() > Date.parse(endsAt)) return '';
  if (now.getTime() >= Date.parse(startsAt)) return 'Happening now';
  const dayNumber = (iso: string) =>
    Date.parse(format(iso, timeZone, { year: 'numeric', month: 'long', day: 'numeric' }));
  const days = Math.round((dayNumber(startsAt) - dayNumber(now.toISOString())) / 86_400_000);
  if (days <= 0) return 'Today';
  return days === 1 ? 'Tomorrow' : `In ${days} days`;
}
