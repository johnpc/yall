import type { Invite, Rsvp } from '../../shared/invite';
import type { InviteStore, Refusal } from '../inviteStore';

/** An in-memory store holding one invite. */
export function memoryStore(invite: Invite, refusal: Refusal | null = null): InviteStore {
  const replies = new Map<string, Rsvp>();
  return {
    find: async (slug) => (slug === invite.slug ? invite : null),
    findReply: async (_slug, token) => replies.get(token) ?? null,
    invited: async (_slug, key) => (key === 'invitedkey01' ? 'Sam Lee' : null),
    reply: async (_slug, token, rsvp) => {
      if (!refusal) replies.set(token, rsvp);
      return refusal;
    },
  };
}
