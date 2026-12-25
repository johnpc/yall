import { PostgrestClient } from '@aws-amplifygen3/postgrest-js';
import type { Database } from '../shared/database';
import { parseInvite, parseRsvp, type Invite, type Rsvp } from '../shared/invite';

/** Reasons `submit_rsvp` refuses a reply; anything else is a fault. */
const REFUSALS = ['invite_not_found', 'event_canceled', 'event_over', 'event_full'] as const;
export type Refusal = (typeof REFUSALS)[number];

export interface InviteStore {
  find(slug: string): Promise<Invite | null>;
  findReply(slug: string, token: string): Promise<Rsvp | null>;
  reply(slug: string, token: string, rsvp: Rsvp): Promise<Refusal | null>;
}

/**
 * The Data API alone, as a signed-out visitor. The full SDK would look up a session
 * before each call, and guests never have one: that's a wasted trip per invite.
 */
export function connectAsGuest(fetch?: typeof globalThis.fetch): PostgrestClient<Database> {
  const { AMPLIFY_BACKEND_URL: url = '', AMPLIFY_BACKEND_PUBLISHABLE_KEY: apikey = '' } =
    process.env;
  return new PostgrestClient<Database>(`${url}/rest`, { headers: { apikey }, fetch });
}

/** Reads and writes invites; only the functions granted to guests answer. */
export function createInviteStore(backend = connectAsGuest()): InviteStore {
  return {
    async find(slug) {
      const { data, error } = await backend.rpc('get_invite', { p_slug: slug });
      if (error) throw new Error(`get_invite: ${error.message}`);
      return parseInvite(data);
    },
    async findReply(slug, token) {
      const { data, error } = await backend.rpc('get_my_rsvp', { p_slug: slug, p_token: token });
      if (error) throw new Error(`get_my_rsvp: ${error.message}`);
      return parseRsvp(data);
    },
    async reply(slug, token, rsvp) {
      const { error } = await backend.rpc('submit_rsvp', {
        p_slug: slug,
        p_token: token,
        p_name: rsvp.name,
        p_status: rsvp.status,
        p_party_size: rsvp.partySize,
        p_note: rsvp.note,
      });
      if (!error) return null;
      const refusal = REFUSALS.find((reason) => error.message === reason);
      if (!refusal) throw new Error(`submit_rsvp: ${error.message}`);
      return refusal;
    },
  };
}
