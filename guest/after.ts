import type { Invite } from '../shared/invite';
import { isWebAddress, linkLabel } from '../shared/links';

/** Once it's over, the host's thanks and their link take the reply bar's place. */
export function showAfter(section: HTMLElement, invite: Invite, over: boolean): void {
  const href = isWebAddress(invite.afterLink) ? invite.afterLink : '';
  const note = section.querySelector<HTMLElement>('#after-note');
  const link = section.querySelector<HTMLAnchorElement>('#after-link');
  if (note) note.textContent = invite.afterNote;
  if (link) {
    link.hidden = !href;
    link.href = href;
    link.textContent = href ? linkLabel(href) : '';
  }
  section.hidden = !over || !(invite.afterNote || href);
}
