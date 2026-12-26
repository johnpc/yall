import { showToast } from '../../lib/toast';

/** Opens Messages when the phone can, and says so; otherwise copies the text to paste anywhere. */
export async function sendText(link: string, fallback: string): Promise<boolean> {
  if (link) {
    window.location.assign(link);
    return true;
  }
  await navigator.clipboard.writeText(fallback);
  showToast('Message copied. Paste it into a text.');
  return false;
}
