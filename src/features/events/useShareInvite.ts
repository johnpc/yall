import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { inviteLink } from '../../lib/inviteLink';
import { showToast } from '../../lib/toast';
import type { HostEvent } from './eventsApi';

/**
 * The share sheet, which has Copy in it too; where there's no sheet, the link is copied.
 * Sharing only the link, with no extra text, is what makes iMessage draw the full preview.
 */
export function useShareInvite(event: HostEvent) {
  const url = inviteLink(event.id);
  const share = async () => {
    const canShare = Capacitor.isNativePlatform() || 'share' in navigator;
    if (!canShare) {
      await navigator.clipboard.writeText(url);
      return showToast('Invite link copied');
    }
    // Closing the share sheet rejects; that isn't a failure.
    await Share.share({ url }).catch(() => null);
  };
  return { url, share: () => void share() };
}
