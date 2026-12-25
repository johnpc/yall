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

const MESSAGES: Record<string, string> = {
  invite_not_found: 'This invite no longer exists.',
  event_canceled: 'The host canceled this event.',
  event_over: 'This event has already ended.',
  event_full: 'This event isn’t taking more replies.',
  invalid_rsvp: 'Check your name and note, then send again.',
};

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

/** Sends a reply; resolves to a message for the guest when it didn't go through. */
export async function sendReply(slug: string, token: string, reply: Rsvp): Promise<string | null> {
  const offline = 'Your reply didn’t send. Check your connection and try again.';
  try {
    const response = await fetch(`/api/invites/${slug}/rsvp`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-guest-token': token },
      body: JSON.stringify(reply),
    });
    if (response.ok) return null;
    const body: Json = await response.json();
    return MESSAGES[isJsonObject(body) ? readString(body, 'error') : ''] ?? offline;
  } catch {
    return offline;
  }
}
