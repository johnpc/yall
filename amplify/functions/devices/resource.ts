import { defineFunction } from '@aws-amplify/backend';

/**
 * Remembers which iPhones a host wants told about replies. Reached only through the signed-in
 * `rememberDevice` mutation; functions/rsvp-push reads what it keeps.
 */
export const devices = defineFunction({
  name: 'devices',
  entry: './handler.ts',
  resourceGroupName: 'data',
});
