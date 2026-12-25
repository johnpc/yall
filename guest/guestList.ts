import type { Invite } from '../shared/invite';

const SHOWN = 6;

/** "Ana, Ben, Cy and 4 more": names are people, the count includes who they bring. */
export function describeGuests(guests: string[]): string {
  const first = guests.map((name) => name.split(/\s+/)[0] ?? name);
  if (first.length <= SHOWN) return new Intl.ListFormat('en').format(first);
  return `${first.slice(0, SHOWN).join(', ')} and ${first.length - SHOWN} more`;
}

/** Fills the "who's going" block; stays hidden when the host keeps the list private. */
export function showGuests(target: HTMLElement, invite: Invite): void {
  const visible = invite.showGuestList && invite.goingCount > 0;
  target.hidden = !visible;
  if (!visible) return;
  const count = document.createElement('strong');
  count.textContent = `${invite.goingCount} going`;
  target.replaceChildren(count, describeGuests(invite.guests));
}
