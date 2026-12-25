import { showGuests } from './guestList';
import { fetchLive, guestToken, type Live } from './replies';
import { showReply } from './replyFields';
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

function show({ invite, reply }: Live, takesReplies: boolean): void {
  if (reloadIfStale(invite.version)) return;
  const guests = document.querySelector<HTMLElement>('#guests');
  if (guests) showGuests(guests, invite);
  if (reply && takesReplies) showReply(reply);
}

/** Brings the cached page to life: who's going, and this guest's own reply. */
export async function startInvite(): Promise<void> {
  const slug = document.body.dataset.slug ?? '';
  const token = guestToken(localStorage);
  const takesReplies = document.querySelector('#bar') !== null;
  const refresh = async () => {
    const live = await fetchLive(slug, token).catch(() => null);
    if (live) show(live, takesReplies);
  };
  if (takesReplies) setUpReplies(slug, token, () => void refresh());
  await refresh();
}
