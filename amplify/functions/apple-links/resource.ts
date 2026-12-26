import { defineFunction, secret } from '@aws-amplify/backend';

/**
 * Remembers that a host linked yall to their Apple Account, so deleting their yall account can
 * unlink it (functions/erase-account does that). Reached only through the signed-in `linkApple`
 * mutation.
 */
export const appleLinks = defineFunction({
  name: 'apple-links',
  entry: './handler.ts',
  timeoutSeconds: 25,
  resourceGroupName: 'data',
  environment: {
    APPLE_TEAM_ID: 'JW5SC3NYUV',
    /** Which key `APPLE_SIGN_IN_KEY` is: "yall sign in" in the developer portal. */
    APPLE_KEY_ID: '75PH4JCH6L',
    APPLE_SIGN_IN_KEY: secret('APPLE_SIGN_IN_KEY'),
  },
});
