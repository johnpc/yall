import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { cors } from 'hono/cors';
import { decide, register } from './consent';
import type { Grants } from './grants';
import type { HostIdentity, VerifyHost } from './host';
import { MINUTE, perCaller, unlimited, type Quota } from '../quota';
import { exchange } from './tokens';

export interface ConnectOptions {
  grants: Grants;
  verifyHost: VerifyHost;
  /** Caps what one address may ask of the open endpoints; left out, nothing is capped. */
  quota?: Quota;
}

/** Registering and token requests, per address and minute. Claude does a handful a day. */
export const OAUTH_PER_MINUTE = 60;

/** The OAuth side of the MCP server. The consent page itself is `/connect` in the host app. */
export function connectRoutes({ grants, verifyHost, quota = unlimited }: ConnectOptions): Hono {
  const app = new Hono();
  /** Runs `act` as the signed-in host, or answers 401. */
  const asHost =
    (act: (c: Context, host: HostIdentity) => Promise<Response>) => async (c: Context) => {
      const host = await verifyHost(
        (c.req.header('authorization') ?? '').replace(/^Bearer\s*/, ''),
      );
      return host ? act(c, host) : c.json({ error: 'signed_out' }, 401);
    };

  app.use(bodyLimit({ maxSize: 16_384 }), async (c, next) => {
    await next();
    c.header('cache-control', 'no-store');
  });
  // Anyone may register and anyone may try a token: the one thing they can't do is keep trying.
  app.use('/register', perCaller(quota, 'oauth', OAUTH_PER_MINUTE, MINUTE));
  app.use('/token', perCaller(quota, 'oauth', OAUTH_PER_MINUTE, MINUTE));
  app.post('/register', register);
  app.post('/token', async (c) => {
    const form = await c.req.parseBody();
    const text = Object.entries(form).flatMap(([key, value]) =>
      typeof value === 'string' ? [[key, value]] : [],
    );
    const result = await exchange(grants, Object.fromEntries(text));
    return c.json(result, 'error' in result ? 400 : 200);
  });
  app.post(
    '/decide',
    asHost((c, host) => decide(c, grants, host)),
  );

  // Settings in the native app runs on its own origin.
  app.use(
    '/connections',
    cors({
      origin: 'capacitor://localhost',
      allowHeaders: ['authorization'],
      allowMethods: ['GET', 'DELETE'],
    }),
  );
  app.get(
    '/connections',
    asHost(async (c, { owner }) => c.json({ connected: await grants.isConnected(owner) })),
  );
  app.delete(
    '/connections',
    asHost(async (c, { owner }) => {
      await grants.revokeAll(owner);
      return c.json({ connected: false });
    }),
  );
  return app;
}
