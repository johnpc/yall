import { find } from './replyFields';

/**
 * Lets a guest pass the invite on. Always the plain link: this page's own address may be the host's
 * personal link for this guest, and a friend who opened that would be greeted as them.
 */
export function setUpFriends(slug: string): void {
  const url = `${location.origin}/e/${slug}`;
  const share = async () => {
    // Closing the share sheet rejects; that isn't a failure.
    if (typeof navigator.share === 'function')
      return navigator.share({ url }).catch(() => undefined);
    const copied = await navigator.clipboard.writeText(url).then(
      () => true,
      () => false,
    );
    find('#friend-state').textContent = copied ? 'Link copied. Send it to your friend.' : url;
  };
  find('#invite-friend').addEventListener('click', () => void share());
  find<HTMLElement>('#friends').hidden = false;
}
