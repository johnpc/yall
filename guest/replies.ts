import { parseInvite, parseRsvp, type Invite, type Rsvp } from '../shared/invite';
import { isJsonObject, readString, type Json } from '../shared/json';

const TOKEN_KEY = 'yall:guest';

/** This device's secret: it finds and edits this guest's replies, and nothing else. */
export function guestToken(storage: Storage): string {
  const saved = storage.getItem(TOKEN_KEY);
  if (saved) return saved;
  const token = Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
  storage.setItem(TOKEN_KEY, token);
  return token;
}

/** What each refusal means to the guest. Anything else reads as a connection problem. */
export const MESSAGES: Record<string, string> = {
  invite_not_found: 'This invite no longer exists.',
  event_canceled: 'The host canceled this event.',
  event_over: 'This event has already ended.',
  event_full: 'This event isn’t taking more replies.',
  invalid_rsvp: 'Check your name and note, then send again.',
  offline: 'Your reply didn’t send. Check your connection and try again.',
};

/** Refusals that mean the page itself is out of date: the event is no longer open. */
export const CLOSES_INVITE = new Set(['event_canceled', 'event_over']);

export interface Live {
  invite: Invite;
  reply: Rsvp | null;
}

export async function fetchLive(slug: string, token: string): Promise<Live | null> {
  const response = await fetch(`/api/invites/${slug}`, { headers: { 'x-guest-token': token } });
  if (!response.ok) return null;
  const body: Json = await response.json();
  const invite = isJsonObject(body) ? parseInvite(body.invite ?? null) : null;
  return invite && isJsonObject(body) ? { invite, reply: parseRsvp(body.reply ?? null) } : null;
}

/** Sends a reply; resolves to a key of MESSAGES when it didn't go through. */
export async function sendReply(slug: string, token: string, reply: Rsvp): Promise<string | null> {
  try {
    const response = await fetch(`/api/invites/${slug}/rsvp`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-guest-token': token },
      body: JSON.stringify(reply),
    });
    if (response.ok) return null;
    const body: Json = await response.json().catch(() => null);
    const error = isJsonObject(body) ? readString(body, 'error') : '';
    return error in MESSAGES ? error : 'offline';
  } catch {
    return 'offline';
  }
}
