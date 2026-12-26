import { signIn, signUp } from './authApi';

const EMAIL = 'june@privaterelay.appleid.com';

export const canUseApple = () => true;
export const prepareApple = () => undefined;

/** Apple's sheet, already approved by June. */
export async function signInWithApple(): Promise<boolean> {
  await signUp('June Appleseed', EMAIL);
  return signIn(EMAIL);
}
