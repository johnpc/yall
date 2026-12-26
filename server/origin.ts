import type { Context } from 'hono';

/** The site's address as people see it. TLS ends at the platform's proxy, so only localhost is plain HTTP. */
export function originOf(c: Context): string {
  const url = new URL(c.req.url);
  if (url.hostname !== 'localhost') url.protocol = 'https:';
  return url.origin;
}
