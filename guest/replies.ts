import { parseInvite, parseRsvp, type Invite, type Rsvp } from '../shared/invite';
import { isJsonObject, readString, type Json } from '../shared/json';

const TOKEN_KEY = 'yall:guest';

/** This device's secret, if this browser still has it. */
export const savedToken = (): string | null => localStorage.getItem(TOKEN_KEY);
export const saveToken = (token: string): void => localStorage.setItem(TOKEN_KEY, token);

/** The secret that finds and edits this guest's replies, and nothing else. Made on first use. */
export function guestToken(): string {
  const saved = savedToken();
  if (saved) return saved;
  const token = Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
  saveToken(token);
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
  /** Who the server remembers from this browser's cookies; empty for someone new. */
  guest: { token: string; name: string };
}

/** The key in the host's personal link, if this page was opened from one. */
const guestKey = (): string => new URLSearchParams(location.search).get('g') ?? '';
const keyHeader = (): Record<string, string> => (guestKey() ? { 'x-guest-key': guestKey() } : {});

export async function fetchLive(slug: string): Promise<Live | null> {
  const token = savedToken();
  const response = await fetch(`/api/invites/${slug}`, {
    headers: { ...keyHeader(), ...(token ? { 'x-guest-token': token } : {}) },
  });
  if (!response.ok) return null;
  const body: Json = await response.json();
  const invite = isJsonObject(body) ? parseInvite(body.invite ?? null) : null;
  if (!invite || !isJsonObject(body)) return null;
  const known = isJsonObject(body.guest) ? body.guest : {};
  // A first visit has no cookie yet; the host's personal link still says who this is.
  const name = readString(known, 'name') || readString(body, 'invited');
  const guest = { token: readString(known, 'token'), name };
  return { invite, reply: parseRsvp(body.reply ?? null), guest };
}

/** Sends a reply; resolves to a key of MESSAGES when it didn't go through. */
export async function sendReply(slug: string, reply: Rsvp): Promise<string | null> {
  try {
    const response = await fetch(`/api/invites/${slug}/rsvp`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-guest-token': guestToken(),
        ...keyHeader(),
      },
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
