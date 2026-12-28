import type { EventChange, HostEvent, HostRsvp } from '../../src/features/events/eventsApi';
import type { HostGuest, Texted } from '../../src/features/guests/guestsApi';
import { createGrants } from '../../server/connect/grants';
import type { VerifyHost } from '../../server/connect/host';
import { createHostEvents } from '../../server/hostEvents';
import { createInviteStore } from '../../server/inviteStore';
import { dynamoQuota } from '../../server/quota';
import { toRsvp } from '../../server/items';
import { fakeTables } from './tables';

/** One request from the fake client: which call, as whom, with what. */
export type FakeCall =
  | { op: 'list'; owner: string }
  | { op: 'create'; owner: string; event: HostEvent }
  | { op: 'update'; owner: string; input: EventChange }
  | { op: 'delete'; owner: string; id: string }
  | { op: 'removeReply'; owner: string; eventId: string; id: string }
  | { op: 'answerFor'; owner: string; reply: HostRsvp }
  | { op: 'listGuests'; owner: string }
  | { op: 'addGuest'; owner: string; guest: HostGuest }
  | { op: 'removeGuest'; owner: string; eventId: string; id: string }
  | ({ op: 'markTexted'; owner: string } & Texted)
  | { op: 'eraseHost'; owner: string };

const GUEST_CALLS = new Set<FakeCall['op']>([
  'listGuests',
  'addGuest',
  'removeGuest',
  'markTexted',
]);

/** Stands in for checking Cognito's signature: the token is the host, spelled out. */
const verifyHost: VerifyHost = async (token) => {
  const host = JSON.parse(token ? decodeURIComponent(atob(token)) : 'null');
  return host && { owner: host.owner, hostName: host.name };
};

/**
 * An in-memory backend for the acceptance tests. The real invite store runs on top of it;
 * only DynamoDB and AppSync are pretend. Hosts reach their own rows only, as in production.
 */
export function createWorld() {
  const { db, events, rsvps, guests, grants } = fakeTables();
  const mine = <Row extends { owner: string }>(rows: Map<string, Row>, owner: string) =>
    [...rows.values()].filter((row) => row.owner === owner);

  /** What erase-account does: every row of the host's, in every table. */
  const eraseHost = (owner: string) => {
    for (const table of [events, rsvps, guests, grants] as Map<string, { owner?: string }>[])
      for (const [key, row] of table) if (row.owner === owner) table.delete(key);
  };

  /** The host's guest lists, after the call did its work. */
  const answerGuests = (call: FakeCall): { guests: HostGuest[] } => {
    const stamp = new Date().toISOString();
    if (call.op === 'addGuest' && events.get(call.guest.eventId)?.owner === call.owner)
      guests.set(`${call.guest.eventId}/${call.guest.id}`, {
        ...call.guest,
        owner: call.owner,
        createdAt: stamp,
        updatedAt: stamp,
        __typename: 'Guest',
      });
    if (call.op === 'removeGuest') {
      const row = guests.get(`${call.eventId}/${call.id}`);
      if (row?.owner === call.owner) guests.delete(`${call.eventId}/${call.id}`);
    }
    if (call.op === 'markTexted')
      for (const id of call.ids) {
        const row = guests.get(`${call.eventId}/${id}`);
        if (row?.owner === call.owner) row.textedAt = call.textedAt;
      }
    return {
      guests: mine(guests, call.owner).map(({ eventId, id, name, phone, textedAt }) => ({
        eventId,
        id,
        name,
        phone,
        textedAt: textedAt ?? null,
      })),
    };
  };

  const answer = (call: FakeCall): HostEvent[] | { guests: HostGuest[] } => {
    if (GUEST_CALLS.has(call.op)) return answerGuests(call);
    if (call.op === 'eraseHost') eraseHost(call.owner);
    const stamp = new Date().toISOString();
    const owned = 'id' in call ? events.get(call.id)?.owner === call.owner : true;
    if (call.op === 'create') {
      const { rsvps: _none, ...details } = call.event;
      events.set(details.id, {
        ...details,
        owner: call.owner,
        createdAt: stamp,
        updatedAt: stamp,
        __typename: 'Event',
      });
    }
    if (call.op === 'update') {
      const event = events.get(call.input.id);
      if (event?.owner === call.owner)
        events.set(event.id, { ...event, ...call.input.change, updatedAt: stamp });
    }
    if (call.op === 'delete' && owned) events.delete(call.id);
    if (call.op === 'removeReply') rsvps.delete(`${call.eventId}/${call.id}`);
    if (call.op === 'answerFor' && events.get(call.reply.eventId)?.owner === call.owner) {
      const key = `${call.reply.eventId}/${call.reply.id}`;
      const createdAt = rsvps.get(key)?.createdAt ?? stamp;
      rsvps.set(key, {
        ...call.reply,
        owner: call.owner,
        createdAt,
        updatedAt: stamp,
        __typename: 'Rsvp',
      });
    }
    const replies = mine(rsvps, call.owner);
    return mine(events, call.owner).map((event) => ({
      ...event,
      callLink: event.callLink ?? '',
      bannerKey: event.bannerKey ?? '',
      afterNote: event.afterNote ?? '',
      afterLink: event.afterLink ?? '',
      rsvps: replies
        .filter((rsvp) => rsvp.eventId === event.id)
        .map((rsvp) => ({ ...rsvp, ...toRsvp(rsvp) })),
    }));
  };

  const names = { eventTable: 'events', rsvpTable: 'rsvps', guestTable: 'guests' };
  const mcp = {
    events: createHostEvents(db, names),
    grants: createGrants(db, 'grants'),
    verifyHost,
    quota: dynamoQuota(db, 'quota'),
  };
  return { answer, store: createInviteStore(db, names), mcp };
}
