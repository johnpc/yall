import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { parseRsvp, type Invite } from '../shared/invite';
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

/** The invite as it is now, this guest's reply to it, and who we remember them as. */
async function answerLive(c: Context, store: InviteStore, slug: string, now: () => Date) {
  const guest = readGuest(c);
  const key = guestKey(c);
  const [invite, reply, invited] = await Promise.all([
    store.find(slug),
    guest ? store.findReply(slug, guest.token) : null,
    key ? store.invited(slug, key) : null,
  ]);
  if (!invite) return c.json({ error: 'invite_not_found' }, 404);
  // The host's personal link names them; otherwise what they replied as, here or elsewhere.
  const known = guest && { ...guest, name: guest.name || (reply?.name ?? invited ?? '') };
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
