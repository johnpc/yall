import { defineFunction } from '@aws-amplify/backend';

/** The four Cognito triggers behind Sign in with Apple, in one function so one warm-up serves all. */
export const apple = defineFunction({
  name: 'apple-sign-in',
  entry: './handler.ts',
  resourceGroupName: 'auth',
  // Cognito gives up on a trigger after 5 s.
  timeoutSeconds: 5,
  memoryMB: 512,
  environment: {
    // Who Apple may issue a token for: the iOS app, and the website's Services ID. Not secrets.
    APPLE_AUDIENCES: 'com.johncorser.yall,com.johncorser.yall.signin',
  },
});
