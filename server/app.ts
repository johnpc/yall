import { Hono, type Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { toIcs } from '../shared/calendar';
import { createApi } from './api';
import { APPLE_APP_SITE_ASSOCIATION } from './appleAppSite';
import { bannerKey, noBanners, type BannerStore } from './banners';
import { previewRoute } from './previewRoute';
import { INVITE_CSP, renderInvitePage } from './invitePage';
import type { InviteStore } from './inviteStore';
import { mountMcp, type McpOptions } from './mcp/routes';
import { originOf } from './origin';
import { notFoundPage } from './notFoundPage';

/** Served from the edge for 30 s, then refreshed behind the next visitor's back. */
const EDGE_CACHE = 'public, max-age=0, s-maxage=30, stale-while-revalidate=3600';
/** The version is in the path, so an edit changes the URL instead of the content. */
const FOREVER = 'public, max-age=31536000, immutable';

const inviteUrl = (c: Context, slug: string): string => `${originOf(c)}/e/${slug}`;

export interface AppOptions {
  store: InviteStore;
  banners?: BannerStore;
  now?: () => Date;
  appStoreId?: string;
  /** Lets hosts connect Claude; left out, there is no `/mcp`. */
  mcp?: McpOptions;
  /** The host app's page, for every address that isn't the server's own. */
  shell?: string;
}

export function createApp({
  store,
  banners = noBanners,
  now = () => new Date(),
  appStoreId,
  mcp,
  shell,
}: AppOptions): Hono {
  const app = new Hono();

  const notFound = (c: Context) => c.html(notFoundPage, 404, { 'cache-control': 'no-store' });

  app.get('/e/:slug', async (c) => {
    const invite = await store.find(c.req.param('slug'));
    if (!invite) return notFound(c);
    return c.html(renderInvitePage(invite, inviteUrl(c, invite.slug), now(), appStoreId), 200, {
      'cache-control': EDGE_CACHE,
      'content-security-policy': INVITE_CSP,
      'referrer-policy': 'no-referrer',
    });
  });

  app.get('/e/:slug/calendar.ics', async (c) => {
    const invite = await store.find(c.req.param('slug'));
    if (!invite) return notFound(c);
    return c.body(toIcs(invite, inviteUrl(c, invite.slug)), 200, {
      'content-type': 'text/calendar; charset=utf-8',
      'content-disposition': 'inline; filename="invite.ics"',
      'cache-control': EDGE_CACHE,
    });
  });

  app.get('/og/:slug/:version', (c) => previewRoute(c, store, banners, notFound));

  /** A banner the muse drew. Its name is unique to one drawing, so it never changes. */
  app.get('/b/:file', async (c) => {
    const key = bannerKey(c.req.param('file'));
    const banner = key ? await banners.read(key) : null;
    if (!banner) return notFound(c);
    return c.body(banner.body, 200, {
      'content-type': banner.contentType,
      'cache-control': FOREVER,
    });
  });

  app.get('/.well-known/apple-app-site-association', (c) => c.json(APPLE_APP_SITE_ASSOCIATION));
  app.route('/api', createApi(store, now));
  if (mcp) mountMcp(app, mcp);
  if (shell) {
    app.get('/e', notFound);
    // Never inside someone else's frame: `/connect` hands out access.
    const headers = { 'cache-control': EDGE_CACHE, 'x-frame-options': 'DENY' };
    app.get('*', (c) => c.html(shell, 200, headers));
  }
  app.notFound(notFound);
  app.onError((error, c) => {
    if (error instanceof HTTPException) return error.getResponse();
    console.error(`${c.req.method} ${c.req.path}`, error);
    return c.json({ error: 'server_error' }, 500, { 'cache-control': 'no-store' });
  });
  return app;
}
