import { a, defineData, type ClientSchema } from '@aws-amplify/backend';
import { appleLinks } from '../functions/apple-links/resource';
import { devices } from '../functions/devices/resource';
import { eraseAccount } from '../functions/erase-account/resource';
import { muse } from '../functions/muse/resource';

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
      /** A banner the muse drew, as a key in the banners bucket; the drawn theme art otherwise. */
      bannerKey: a.string(),
      /** After the party: a thank-you for the invite to show once it's over, and a link (photos). */
      afterNote: a.string(),
      afterLink: a.string(),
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
      /** The guest-list entry this reply came through, when the host's personal link was used. */
      guestId: a.string(),
    })
    .identifier(['eventId', 'id'])
    .secondaryIndexes((index) => [index('owner').queryField('rsvpsByOwner')])
    // Hosts write only the answers they take for a guest in person (`shared/hostAnswer.ts`).
    .authorization((allow) => [
      allow.ownerDefinedIn('owner').to(['create', 'read', 'update', 'delete']),
    ]),

  /** The host's guest list: who they invited, with a personal link each. Written by the host. */
  Guest: a
    .model({
      eventId: a.id().required(),
      /** The secret in the guest's personal link, and nothing else. */
      id: a.id().required(),
      owner: a.string().authorization((allow) => [allow.owner().to(['read', 'delete'])]),
      name: a.string().required(),
      /** Where the host texts them, as typed. */
      phone: a.string().required(),
      /** When the host texted them the invite; empty until then. */
      textedAt: a.datetime(),
    })
    .identifier(['eventId', 'id'])
    .secondaryIndexes((index) => [index('owner').queryField('guestsByOwner')])
    .authorization((allow) => [allow.owner()]),

  /** The muse writes the details blurb in a vibe. Signed-in hosts only. */
  writeDetails: a
    .mutation()
    .arguments({
      title: a.string().required(),
      vibe: a.string().required(),
      when: a.string().required(),
      place: a.string(),
      callLink: a.string(),
      hints: a.string(),
    })
    .returns(a.customType({ description: a.string().required() }))
    .handler(a.handler.function(muse))
    .authorization((allow) => [allow.authenticated()]),

  /** After signing in with Apple: trades the one-time code for the means to unlink later. */
  linkApple: a
    .mutation()
    .arguments({ code: a.string().required(), client: a.string().required() })
    .returns(a.boolean())
    .handler(a.handler.function(appleLinks))
    .authorization((allow) => [allow.authenticated()]),

  /** Tells this iPhone about replies from now on, or with `keep` false, stops. */
  rememberDevice: a
    .mutation()
    .arguments({ token: a.string().required(), keep: a.boolean().required() })
    .returns(a.boolean())
    .handler(a.handler.function(devices))
    .authorization((allow) => [allow.authenticated()]),

  /** Deletes the signed-in host's account and everything in it (functions/erase-account). */
  deleteAccount: a
    .mutation()
    .returns(a.boolean())
    .handler(a.handler.function(eraseAccount))
    .authorization((allow) => [allow.authenticated()]),

  /** The muse draws a banner and answers with its key. Signed-in hosts only. */
  makeBanner: a
    .mutation()
    .arguments({
      title: a.string().required(),
      vibe: a.string().required(),
      theme: a.string().required(),
    })
    .returns(a.customType({ key: a.string().required() }))
    .handler(a.handler.function(muse))
    .authorization((allow) => [allow.authenticated()]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: { defaultAuthorizationMode: 'userPool' },
});
