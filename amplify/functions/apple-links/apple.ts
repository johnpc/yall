import { importPKCS8, SignJWT } from 'jose';
import { z } from 'zod';

const APPLE = 'https://appleid.apple.com';
const Tokens = z.object({ refresh_token: z.string() });

/** Who asked Apple: the iOS app, or the website's Services ID. Each can only use its own codes. */
const CLIENTS = {
  app: { id: 'com.johncorser.yall' },
  web: { id: 'com.johncorser.yall.signin', redirect_uri: 'https://yall.jpc.io/' },
} as const;
export type ClientName = keyof typeof CLIENTS;

export interface AppleKey {
  teamId: string;
  keyId: string;
  /** The `.p8` file's text. */
  privateKey: string;
}

/** Apple's idea of a password: a short-lived note signed with our key. */
async function clientSecret(
  clientId: string,
  { teamId, keyId, privateKey }: AppleKey,
): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'ES256', kid: keyId })
    .setIssuer(teamId)
    .setSubject(clientId)
    .setAudience(APPLE)
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(await importPKCS8(privateKey, 'ES256'));
}

async function post(
  path: string,
  clientId: string,
  key: AppleKey,
  form: Record<string, string>,
): Promise<Response> {
  const client_secret = await clientSecret(clientId, key);
  const response = await fetch(`${APPLE}/auth/${path}`, {
    method: 'POST',
    body: new URLSearchParams({ client_id: clientId, client_secret, ...form }),
    signal: AbortSignal.timeout(6000),
  });
  // Apple's answer names the problem and holds nothing secret.
  if (!response.ok) throw new Error(`Apple ${path} ${response.status}: ${await response.text()}`);
  return response;
}

/** Trades the one-time code from a sign-in for a token that lasts until it is revoked. */
export async function refreshTokenFor(
  name: ClientName,
  code: string,
  key: AppleKey,
): Promise<string> {
  const { id, ...redirect } = CLIENTS[name];
  const response = await post('token', id, key, {
    grant_type: 'authorization_code',
    code,
    ...redirect,
  });
  return Tokens.parse(await response.json()).refresh_token;
}

/** Removes yall from the person's Apple Account. Revoking twice is fine with Apple. */
export async function revoke(name: ClientName, token: string, key: AppleKey): Promise<void> {
  await post('revoke', CLIENTS[name].id, key, { token, token_type_hint: 'refresh_token' });
}
