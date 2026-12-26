import { defineAuth } from '@aws-amplify/backend';
import { apple } from './apple/resource';

/**
 * Hosts sign in with Apple, or with email and password. Guests never do.
 * Apple's own sheet hands the app an identity token and the triggers check it, so the website and
 * the iOS app reach the same account, and one email address is one host however they sign in.
 */
export const auth = defineAuth({
  loginWith: {
    email: {
      verificationEmailStyle: 'CODE',
      verificationEmailSubject: 'Your yall code',
      verificationEmailBody: (createCode) => `Your yall code is ${createCode()}`,
    },
  },
  triggers: {
    preSignUp: apple,
    defineAuthChallenge: apple,
    createAuthChallenge: apple,
    verifyAuthChallengeResponse: apple,
  },
});
