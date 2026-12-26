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

/** One heading with everyone under it; nothing when there's no one. `unnamed` came without a name. */
function group(title: string, names: string[], unnamed = 0): Node[] {
  if (!names.length) return [];
  const heading = document.createElement('h2');
  heading.textContent = title;
  const list = document.createElement('ul');
  const lines = unnamed > 0 ? [...names, `and ${unnamed} more`] : names;
  for (const line of lines) {
    const item = document.createElement('li');
    item.textContent = line;
    list.append(item);
  }
  return [heading, list];
}

/** Every name, one tap away: who's going, who might, and who has yet to say. The host's switch hides this too. */
export function showEveryone(target: HTMLElement, invite: Invite): void {
  const { guests, maybes, invited, goingCount } = invite;
  target.hidden = !invite.showGuestList || !(guests.length || maybes.length || invited.length);
  target
    .querySelector('div')
    ?.replaceChildren(
      ...group('Going', guests, goingCount - guests.length),
      ...group('Maybe', maybes),
      ...group('Invited', invited),
    );
}
