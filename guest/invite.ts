import { describePhase, eventPhase, isOpen } from '../shared/phase';
import { showAfter } from './after';
import { setUpFriends } from './friends';
import { showEveryone, showGuests } from './guestList';
import { fetchLive, saveToken, savedToken, type Live } from './replies';
import { showName, showReply } from './replyFields';
import { setUpReplies } from './replySheet';

/** The edge may hand out a page from before the host's last edit: reload it, once. */
function reloadIfStale(version: number): boolean {
  const key = `yall:reloaded:${version}`;
  if (Number(document.body.dataset.version) === version || sessionStorage.getItem(key))
    return false;
  sessionStorage.setItem(key, '1');
  location.reload();
  return true;
}

const byId = (id: string) => document.querySelector<HTMLElement>(`#${id}`);

/** The page was drawn for one moment; the live answer says where the event is now. */
function showPhase(live: Live, now: Date): boolean {
  const phase = eventPhase(live.invite, now);
  const open = isOpen(phase);
  const badge = byId('badge');
  if (badge) badge.textContent = describePhase(live.invite, now);
  for (const id of ['bar', 'calendar', 'friends']) {
    const section = byId(id);
    if (section) section.hidden = !open;
  }
  const after = byId('after');
  if (after) showAfter(after, live.invite, phase === 'over');
  return open;
}

function show(live: Live): void {
  if (reloadIfStale(live.invite.version)) return;
  const guests = byId('guests');
  if (guests) showGuests(guests, live.invite);
  const everyone = byId('everyone');
  if (everyone) showEveryone(everyone, live.invite);
  const open = showPhase(live, new Date());
  if (!open || !byId('bar')) return;
  if (live.reply) showReply(live.reply);
  else showName(live.guest.name);
}

/** Brings the cached page to life: who's going, this guest's own reply, and whether it's still on. */
export async function startInvite(): Promise<void> {
  const slug = document.body.dataset.slug ?? '';
  const refresh = async () => {
    const live = await fetchLive(slug).catch(() => null);
    if (!live) return;
    // The server's word on who this is wins: a cookie Safari kept when storage was cleared, or a
    // fresh token when a personal link named someone other than the guest this device remembers.
    if (live.guest.token && live.guest.token !== savedToken()) saveToken(live.guest.token);
    show(live);
  };
  const ready = refresh();
  if (byId('bar')) {
    setUpReplies(slug, ready, () => void refresh());
    setUpFriends(slug);
  }
  await ready;
}
