import { Capacitor } from '@capacitor/core';
import { openSession } from './apple/cognito';
import { linkApple } from './apple/links';
import { askNatively } from './apple/native';
import { askOnWeb, prepareWeb } from './apple/web';

/** The website's identifier with Apple. Unset hides the web button, since Apple would refuse it. */
const SERVICES_ID: string = import.meta.env.VITE_APPLE_SERVICES_ID ?? '';

const isIos = (): boolean => Capacitor.getPlatform() === 'ios';

/** The system sheet on iOS, Apple's popup on the web. Android has neither. */
export const canUseApple = (): boolean =>
  isIos() || (Capacitor.getPlatform() === 'web' && SERVICES_ID !== '');

export function prepareApple(): void {
  if (canUseApple() && !isIos()) prepareWeb(SERVICES_ID);
}

/** Resolves to false when the person closes Apple's sheet. */
export async function signInWithApple(): Promise<boolean> {
  try {
    const answer = await (isIos() ? askNatively() : askOnWeb());
    if (!answer) return false;
    await openSession(answer);
    // In the background: they're signed in either way.
    if (answer.code) void linkApple(isIos() ? 'app' : 'web', answer.code);
    return true;
  } catch (error) {
    console.error(error);
    throw new Error('Apple sign-in didn’t go through. Try again, or use your email.', {
      cause: error,
    });
  }
}
