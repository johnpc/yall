import type { Context } from 'hono';
import { bannerKey, type BannerStore } from './banners';
import type { InviteStore } from './inviteStore';

/** Served from the edge for 30 s, then refreshed behind the next visitor's back. */
const EDGE_CACHE = 'public, max-age=0, s-maxage=30, stale-while-revalidate=3600';
/** The version is in the path, so an edit changes the URL instead of the content. */
const FOREVER = 'public, max-age=31536000, immutable';

/** The link-preview picture: the version is in the path, so a current one never changes. */
export async function previewRoute(
  c: Context,
  store: InviteStore,
  banners: BannerStore,
  notFound: (c: Context) => Response | Promise<Response>,
): Promise<Response> {
  const invite = await store.find(c.req.param('slug') ?? '');
  if (!invite) return notFound(c);
  const { renderPreviewImage } = await import('./previewImage');
  const current = c.req.param('version') === `${invite.version}.png`;
  const key = bannerKey(invite.banner.replace(/^\/b\//, ''));
  const banner = key ? await banners.read(key) : null;
  return c.body(await renderPreviewImage(invite, banner), 200, {
    'content-type': 'image/png',
    'cache-control': current ? FOREVER : EDGE_CACHE,
  });
}
