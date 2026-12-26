import type { Context } from 'hono';
import { clientIdFor, isAllowedCallback, readConnectRequest } from '../../shared/connectRequest';
import { isJsonObject, readString, readStrings, type Json } from '../../shared/json';
import type { Grants } from './grants';
import type { HostIdentity } from './host';

const CODE_LIFETIME = 300;

const bodyOf = (c: Context): Promise<Json> => c.req.json<Json>().catch(() => null);

/** Dynamic client registration (RFC 7591), for the callbacks we accept. */
export async function register(c: Context) {
  const body = await bodyOf(c);
  const callbacks = isJsonObject(body) ? readStrings(body, 'redirect_uris') : [];
  if (!callbacks.length || !callbacks.every(isAllowedCallback))
    return c.json({ error: 'invalid_redirect_uri' }, 400);
  return c.json(
    {
      client_id: clientIdFor(callbacks),
      redirect_uris: callbacks,
      token_endpoint_auth_method: 'none',
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
    },
    201,
  );
}

/** The host said yes or no on the consent page: where to send them, with a code if it was yes. */
export async function decide(c: Context, grants: Grants, host: HostIdentity) {
  const body = await bodyOf(c);
  const request = isJsonObject(body)
    ? readConnectRequest(new URLSearchParams(readString(body, 'request')))
    : null;
  if (!isJsonObject(body) || !request) return c.json({ error: 'invalid_request' }, 400);
  const { clientId, callback, challenge, state } = request;
  const back = new URL(callback);
  if (state) back.searchParams.set('state', state);
  if (body.allow === true) {
    const code = await grants.issue(
      { kind: 'code', ...host, clientId, callback, challenge },
      CODE_LIFETIME,
    );
    back.searchParams.set('code', code);
  } else back.searchParams.set('error', 'access_denied');
  return c.json({ redirect: back.href });
}
