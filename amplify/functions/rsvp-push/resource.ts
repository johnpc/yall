import { defineFunction } from '@aws-amplify/backend';

/**
 * Tells a host's iPhones about each reply. It listens to the Rsvp table's stream, so a guest's
 * reply never waits for it, and a push that fails never fails the reply. Wired in backend.ts.
 */
export const rsvpPush = defineFunction({
  name: 'rsvp-push',
  entry: './handler.ts',
  timeoutSeconds: 30,
  resourceGroupName: 'data',
});
