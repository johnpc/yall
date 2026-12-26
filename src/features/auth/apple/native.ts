import { registerPlugin } from '@capacitor/core';
import type { AppleAnswer } from './identity';

interface AppleSignInPlugin {
  /** Shows the system sheet. An empty token means the person closed it. */
  authorize(): Promise<AppleAnswer>;
}

/** `ios/App/App/AppleSignInPlugin.swift` */
const AppleSignIn = registerPlugin<AppleSignInPlugin>('AppleSignIn');

export async function askNatively(): Promise<AppleAnswer | null> {
  const answer = await AppleSignIn.authorize();
  return answer.token ? answer : null;
}
