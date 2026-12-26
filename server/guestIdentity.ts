import type { Context } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';
import { MAX_NAME } from '../shared/invite';

const TOKEN = /^[\w-]{32,128}$/;
const TOKEN_COOKIE = 'yall_guest';
const NAME_COOKIE = 'yall_name';
/** The longest browsers allow. Renewed on every visit. */
const MAX_AGE = 400 * 24 * 60 * 60;

export interface Guest {
  token: string;
  /** What they last replied as; empty until they have. */
  name: string;
}

/**
 * Who is asking. Cookies carry it between visits, because Safari erases a page's own storage after
 * a week away. The header is how the page and the App Clip say it themselves, and it wins.
 */
export function readGuest(c: Context): Guest | null {
  const token = c.req.header('x-guest-token') ?? getCookie(c, TOKEN_COOKIE) ?? '';
  const name = (getCookie(c, NAME_COOKIE) ?? '').slice(0, MAX_NAME);
  return TOKEN.test(token) ? { token, name } : null;
}

/** Keeps the guest for their next invite, whoever is hosting. Only `/api` ever sees the cookies. */
export function rememberGuest(c: Context, { token, name }: Guest): void {
  const secure = new URL(c.req.url).hostname !== 'localhost';
  const options = {
    path: '/api',
    maxAge: MAX_AGE,
    httpOnly: true,
    sameSite: 'Lax',
    secure,
  } as const;
  setCookie(c, TOKEN_COOKIE, token, options);
  if (name) setCookie(c, NAME_COOKIE, name, options);
}
