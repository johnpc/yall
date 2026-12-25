import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { parseRsvp } from '../shared/invite';
import type { Json } from '../shared/json';
import { themeFor } from '../shared/themes';
import type { InviteStore, Refusal } from './inviteStore';

const REFUSAL_STATUS = {
  invite_not_found: 404,
  event_canceled: 409,
  event_over: 409,
  event_full: 409,
} as const satisfies Record<Refusal, number>;

const TOKEN = /^[\w-]{32,128}$/;

/** The caller's guest token, or null when it's missing or malformed. */
function guestToken(c: Context): string | null {
  const token = c.req.header('x-guest-token') ?? '';
  return TOKEN.test(token) ? token : null;
}

/** Live invite data and replies, for the invite page and the App Clip. Never cached. */
export function createApi(store: InviteStore): Hono {
  const api = new Hono();

  api.use(async (c, next) => {
    await next();
    c.header('cache-control', 'private, no-store');
  });

  api.get('/invites/:slug', async (c) => {
    const slug = c.req.param('slug');
    const token = guestToken(c);
    const [invite, reply] = await Promise.all([
      store.find(slug),
      token ? store.findReply(slug, token) : null,
    ]);
    if (!invite) return c.json({ error: 'invite_not_found' }, 404);
    // The App Clip paints with these, so the colours live in one place.
    return c.json({ invite, reply, palette: themeFor(invite.theme) });
  });

  api.post('/invites/:slug/rsvp', bodyLimit({ maxSize: 4096 }), async (c) => {
    const token = guestToken(c);
    const body: Json = await c.req.json<Json>().catch(() => null);
    const rsvp = parseRsvp(body);
    if (!rsvp || !token) return c.json({ error: 'invalid_rsvp' }, 400);
    const refusal = await store.reply(c.req.param('slug'), token, rsvp);
    return refusal ? c.json({ error: refusal }, REFUSAL_STATUS[refusal]) : c.json({ reply: rsvp });
  });

  return api;
}
