import type { AppleAnswer } from './identity';

const SCRIPT =
  'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js';

interface AppleSdk {
  init(options: { clientId: string; scope: string; redirectURI: string; usePopup: boolean }): void;
  signIn(): Promise<{
    authorization: { id_token: string; code?: string };
    user?: { name?: { firstName?: string; lastName?: string } };
  }>;
}

declare global {
  interface Window {
    AppleID?: { auth: AppleSdk };
  }
}

/** Fetches Apple's script ahead of the tap: Safari only allows a popup straight after one. */
export function prepareWeb(clientId: string): void {
  if (window.AppleID || document.querySelector(`script[src="${SCRIPT}"]`)) return;
  const script = document.createElement('script');
  script.src = SCRIPT;
  script.onload = () =>
    window.AppleID?.auth.init({
      clientId,
      scope: 'name email',
      redirectURI: `${window.location.origin}/`,
      usePopup: true,
    });
  // Gone again on failure, so the next visit to the page retries.
  script.onerror = () => script.remove();
  document.head.append(script);
}

const CLOSED = ['popup_closed_by_user', 'user_cancelled_authorize'];

/** Apple rejects with `{ error: code }`, not an Error. */
interface AppleRefusal {
  error?: string;
}

export async function askOnWeb(): Promise<AppleAnswer | null> {
  if (!window.AppleID) throw new Error('Apple’s script has not loaded');
  try {
    const { authorization, user } = await window.AppleID.auth.signIn();
    const name = [user?.name?.firstName, user?.name?.lastName].filter(Boolean).join(' ');
    return { token: authorization.id_token, name, code: authorization.code ?? '' };
  } catch (refusal) {
    const { error = '' } = refusal as AppleRefusal;
    if (CLOSED.includes(error)) return null;
    throw new Error(`Apple refused: ${error}`, { cause: refusal });
  }
}
