import type { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import type { Invite, Rsvp } from '../shared/invite';
import { hostsOwn, toRsvp } from './items';
import { placeReply, replyId } from './placeReply';
import { connectTables, type TableNames } from './tables';
import { toInvite } from './toInvite';

export type Refusal = 'invite_not_found' | 'event_canceled' | 'event_over' | 'event_full';

export interface InviteStore {
  find(slug: string): Promise<Invite | null>;
  findReply(slug: string, token: string): Promise<Rsvp | null>;
  /** The name on the host's guest list behind a personal link's key, or null. */
  invited(slug: string, key: string): Promise<string | null>;
  reply(slug: string, token: string, rsvp: Rsvp, guestId?: string): Promise<Refusal | null>;
}

/** What guests can do, straight on DynamoDB. */
export function createInviteStore(db: DynamoDBDocumentClient, names: TableNames): InviteStore {
  const tables = connectTables(db, names);
  return {
    async find(slug) {
      const [event, rsvps, guests] = await Promise.all([
        tables.event(slug),
        tables.rsvps(slug),
        tables.guests(slug),
      ]);
      return event ? toInvite(event, hostsOwn(event, rsvps), hostsOwn(event, guests)) : null;
    },
    async findReply(slug, token) {
      const item = await tables.rsvp(slug, replyId(slug, token));
      return item ? toRsvp(item) : null;
    },
    async invited(slug, key) {
      const [event, guest] = await Promise.all([tables.event(slug), tables.guest(slug, key)]);
      return hostsOwn(event, guest ? [guest] : [])[0]?.name ?? null;
    },
    reply: (slug, token, rsvp, guestId) => placeReply(tables, slug, token, rsvp, guestId),
  };
}
