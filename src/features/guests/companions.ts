import { answeredThemselves } from '../../../shared/headcount';
import type { HostRsvp } from '../events/eventsApi';

/** "with Sam Lee (replied too) and 1 more": who a guest brings, and who has since spoken for themselves. */
export function companions(rsvp: HostRsvp, all: HostRsvp[]): string {
  const replied = answeredThemselves(rsvp, all);
  const named = rsvp.guests.map((g) => (replied.includes(g) ? `${g} (replied too)` : g));
  const unnamed = rsvp.partySize - 1 - rsvp.guests.length;
  const parts = [...named, unnamed > 0 ? `${unnamed} more` : ''].filter(Boolean);
  return parts.length ? `with ${new Intl.ListFormat('en').format(parts)}` : '';
}
