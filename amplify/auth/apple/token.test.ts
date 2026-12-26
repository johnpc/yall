// @vitest-environment node
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT, type JWTPayload } from 'jose';
import { beforeEach, expect, it, vi } from 'vitest';
import { emailFromApple } from './token';

const APP = 'com.johncorser.yall';
const { publicKey, privateKey } = await generateKeyPair('RS256');
const keys = createLocalJWKSet({ keys: [await exportJWK(publicKey)] });
const good = {
  iss: 'https://appleid.apple.com',
  aud: APP,
  email: 'June@Example.com',
  email_verified: true,
};

const read = async (claims: JWTPayload, key = privateKey) =>
  emailFromApple(
    await new SignJWT({ ...good, ...claims })
      .setProtectedHeader({ alg: 'RS256' })
      .setExpirationTime(claims.exp ?? '5m')
      .sign(key),
    [APP, `${APP}.signin`],
    keys,
  );

beforeEach(() => void vi.spyOn(console, 'warn').mockImplementation(() => undefined));

it('reads the address from a token for the app or the website', async () => {
  expect(await read({})).toBe('june@example.com');
  expect(await read({ aud: `${APP}.signin`, email_verified: 'true' })).toBe('june@example.com');
});

it.each([
  ['another app’s', { aud: 'com.evil.app' }],
  ['another issuer’s', { iss: 'https://evil.example' }],
  ['an expired', { exp: 1000 }],
  ['an unverified', { email_verified: 'false' }],
  ['an anonymous', { email: undefined }],
])('refuses %s token', async (_label, claims) => {
  expect(await read(claims)).toBeNull();
});

it('refuses a token Apple didn’t sign, without logging it', async () => {
  const forger = await generateKeyPair('RS256');
  expect(await read({}, forger.privateKey)).toBeNull();
  expect(await emailFromApple('secret-garbage', [APP], keys)).toBeNull();
  expect(JSON.stringify(vi.mocked(console.warn).mock.calls)).not.toContain('secret-garbage');
});
