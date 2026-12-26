import { defineFunction, secret } from '@aws-amplify/backend';

/**
 * Deletes a host's account in one place: their events, replies, guest lists, banners and connected
 * apps, the Apple link, and the sign-in itself. Reached only through the signed-in `deleteAccount`
 * mutation; the host comes from the verified token. Table names, the bucket and the user pool are
 * added in backend.ts.
 */
export const eraseAccount = defineFunction({
  name: 'erase-account',
  entry: './handler.ts',
  timeoutSeconds: 60,
  resourceGroupName: 'data',
  environment: {
    APPLE_TEAM_ID: 'JW5SC3NYUV',
    APPLE_KEY_ID: '75PH4JCH6L',
    APPLE_SIGN_IN_KEY: secret('APPLE_SIGN_IN_KEY'),
  },
});
