import { a, defineData, type ClientSchema } from '@aws-amplify/backend';

/**
 * Hosts reach their own rows through AppSync. Guests have no access here at all:
 * the invite server reads and writes for them with its own IAM role (backend.ts).
 */
const schema = a.schema({
  Event: a
    .model({
      /** The invite link's random slug. */
      id: a.id().required(),
      owner: a.string().authorization((allow) => [allow.owner().to(['read', 'delete'])]),
      title: a.string().required(),
      hostName: a.string().required(),
      description: a.string().required(),
      locationName: a.string().required(),
      address: a.string().required(),
      /** A video call or similar to join, when the host gave one. */
      callLink: a.string(),
      startsAt: a.datetime().required(),
      endsAt: a.datetime().required(),
      timeZone: a.string().required(),
      theme: a.string().required(),
      showGuestList: a.boolean().required(),
      canceled: a.boolean().required(),
    })
    .secondaryIndexes((index) => [
      index('owner').sortKeys(['startsAt']).queryField('eventsByOwner'),
    ])
    .authorization((allow) => [allow.owner()]),

  /** Written only by the invite server, which copies `owner` from the event. */
  Rsvp: a
    .model({
      eventId: a.id().required(),
      /** A hash of the guest's secret token and the event, so one guest has one reply. */
      id: a.id().required(),
      owner: a.string(),
      name: a.string().required(),
      status: a.string().required(),
      partySize: a.integer().required(),
      note: a.string().required(),
      /** Names of the people the guest brings, when given. */
      guests: a.string().array(),
    })
    .identifier(['eventId', 'id'])
    .secondaryIndexes((index) => [index('owner').queryField('rsvpsByOwner')])
    .authorization((allow) => [allow.ownerDefinedIn('owner').to(['read', 'delete'])]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: { defaultAuthorizationMode: 'userPool' },
});
