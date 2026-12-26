import { randomBytes } from 'node:crypto';
import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { sameName } from '../shared/headcount';
import { parseRsvp, type Invite, type Rsvp } from '../shared/invite';
import type { Json } from '../shared/json';
import { describePhase, eventPhase, isOpen } from '../shared/phase';
import { themeFor } from '../shared/themes';
import { readGuest, rememberGuest } from './guestIdentity';
import type { InviteStore, Refusal } from './inviteStore';

const REFUSAL_STATUS = {
  invite_not_found: 404,
  event_canceled: 409,
  event_over: 409,
  event_full: 409,
} as const satisfies Record<Refusal, number>;

/** The key in a personal link, when the page or Clip sends one along and it looks like ours. */
const guestKey = (c: Context): string | undefined => {
  const key = c.req.header('x-guest-key') ?? c.req.query('g') ?? '';
  return /^[a-z0-9]{12}$/.test(key) ? key : undefined;
};

/** Where the event is, decided here so the Clip renders it instead of working it out in Swift. */
function phaseOf(invite: Invite, now: Date) {
  const state = eventPhase(invite, now);
  return { state, open: isOpen(state), label: describePhase(invite, now) };
}

type Guest = ReturnType<typeof readGuest>;

/**
 * Who is asking, and which reply is theirs. Someone else's personal link on a device that already
 * replied means a new guest, not a change of name: they get a token of their own, and the first
 * guest's reply stays theirs. Otherwise the personal link names them, else what they replied as.
 */
function whoIsAsking(guest: Guest, reply: Rsvp | null, invited: string | null) {
  const remembered = guest?.name || reply?.name || '';
  if (remembered && invited && !sameName(remembered, invited))
    return { known: { token: randomBytes(32).toString('hex'), name: invited }, reply: null };
  const known = guest && { ...guest, name: guest.name || (reply?.name ?? invited ?? '') };
  return { known, reply };
}

/** The invite as it is now, this guest's reply to it, and who we remember them as. */
async function answerLive(c: Context, store: InviteStore, slug: string, now: () => Date) {
  const guest = readGuest(c);
  const key = guestKey(c);
  const [invite, found, invited] = await Promise.all([
    store.find(slug),
    guest ? store.findReply(slug, guest.token) : null,
    key ? store.invited(slug, key) : null,
  ]);
  if (!invite) return c.json({ error: 'invite_not_found' }, 404);
  const { known, reply } = whoIsAsking(guest, found, invited);
  if (known) rememberGuest(c, known);
  // The App Clip paints with the palette, so the colours live in one place.
  return c.json({
    invite,
    reply,
    guest: known,
    invited,
    palette: themeFor(invite.theme),
    phase: phaseOf(invite, now()),
  });
}

async function takeReply(c: Context, store: InviteStore, slug: string) {
  const guest = readGuest(c);
  const body: Json = await c.req.json<Json>().catch(() => null);
  const rsvp = parseRsvp(body);
  if (!rsvp || !guest) return c.json({ error: 'invalid_rsvp' }, 400);
  const refusal = await store.reply(slug, guest.token, rsvp, guestKey(c));
  if (refusal) return c.json({ error: refusal }, REFUSAL_STATUS[refusal]);
  rememberGuest(c, { token: guest.token, name: rsvp.name });
  return c.json({ reply: rsvp });
}

/** Live invite data and replies, for the invite page and the App Clip. Never cached. */
export function createApi(store: InviteStore, now: () => Date = () => new Date()): Hono {
  const api = new Hono();
  api.use(async (c, next) => {
    await next();
    c.header('cache-control', 'private, no-store');
  });
  api.get('/invites/:slug', (c) => answerLive(c, store, c.req.param('slug'), now));
  api.post('/invites/:slug/rsvp', bodyLimit({ maxSize: 4096 }), (c) =>
    takeReply(c, store, c.req.param('slug')),
  );
  return api;
}
