import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { inviteLink } from '../../lib/inviteLink';
import { showToast } from '../../lib/toast';
import type { HostEvent } from './eventsApi';

/** Sharing only the link, with no extra text, is what makes iMessage draw the full preview. */
export function useShareInvite(event: HostEvent) {
  const url = inviteLink(event.slug);
  const copy = async () => {
    await navigator.clipboard.writeText(url);
    showToast('Link copied');
  };
  const share = async () => {
    const canShare = Capacitor.isNativePlatform() || 'share' in navigator;
    // Closing the share sheet rejects; that isn't a failure.
    await (canShare ? Share.share({ url }).catch(() => null) : copy());
  };
  return { url, share: () => void share(), copy: () => void copy() };
}
