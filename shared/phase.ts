import { countdown } from './dates';
import type { Invite } from './invite';

type Clock = Pick<Invite, 'startsAt' | 'endsAt'>;
type Timed = Clock & Pick<Invite, 'canceled'>;

/** Where an event is on the clock. */
export type Timing = 'upcoming' | 'happening' | 'over';
/** Where an event is in its life: canceled wins, then the clock decides. */
export type EventPhase = Timing | 'canceled';

export function timing({ startsAt, endsAt }: Clock, now: Date): Timing {
  if (now.getTime() > Date.parse(endsAt)) return 'over';
  return now.getTime() >= Date.parse(startsAt) ? 'happening' : 'upcoming';
}

export const eventPhase = (event: Timed, now: Date): EventPhase =>
  event.canceled ? 'canceled' : timing(event, now);

/** Guests can reply, and hosts can share, until the event is canceled or over. */
export const isOpen = (phase: EventPhase): phase is 'upcoming' | 'happening' =>
  phase === 'upcoming' || phase === 'happening';

const CLOSED = { canceled: 'This event is canceled', over: 'This event has ended' } as const;

/** The line above the invite's title: why it's closed, or how soon it is. */
export function describePhase(invite: Timed & Pick<Invite, 'timeZone'>, now: Date): string {
  const phase = eventPhase(invite, now);
  return isOpen(phase) ? countdown(invite, now) : CLOSED[phase];
}
