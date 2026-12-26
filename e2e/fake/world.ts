import type { EventChange, HostEvent } from '../../src/features/events/eventsApi';
import { createGrants } from '../../server/connect/grants';
import type { VerifyHost } from '../../server/connect/host';
import { createHostEvents } from '../../server/hostEvents';
import { createInviteStore } from '../../server/inviteStore';
import { toRsvp } from '../../server/items';
import { fakeTables } from './tables';

/** One request from the fake client: which call, as whom, with what. */
export type FakeCall =
  | { op: 'list'; owner: string }
  | { op: 'create'; owner: string; event: HostEvent }
  | { op: 'update'; owner: string; input: EventChange }
  | { op: 'delete'; owner: string; id: string }
  | { op: 'removeReply'; owner: string; eventId: string; id: string };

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
  const { db, events, rsvps } = fakeTables();
  const mine = <Row extends { owner: string }>(rows: Map<string, Row>, owner: string) =>
    [...rows.values()].filter((row) => row.owner === owner);

  const answer = (call: FakeCall): HostEvent[] => {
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
    const replies = mine(rsvps, call.owner);
    return mine(events, call.owner).map((event) => ({
      ...event,
      callLink: event.callLink ?? '',
      bannerKey: event.bannerKey ?? '',
      rsvps: replies
        .filter((rsvp) => rsvp.eventId === event.id)
        .map((rsvp) => ({ ...rsvp, ...toRsvp(rsvp) })),
    }));
  };

  const names = { eventTable: 'events', rsvpTable: 'rsvps' };
  const mcp = {
    events: createHostEvents(db, names),
    grants: createGrants(db, 'grants'),
    verifyHost,
  };
  return { answer, store: createInviteStore(db, names), mcp };
}
