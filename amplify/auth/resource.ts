import { defineAuth } from '@aws-amplify/backend';

/** Hosts sign in with email and password. Guests never do. */
export const auth = defineAuth({
  loginWith: {
    email: {
      verificationEmailStyle: 'CODE',
      verificationEmailSubject: 'Your yall code',
      verificationEmailBody: (createCode) => `Your yall code is ${createCode()}`,
    },
  },
});
