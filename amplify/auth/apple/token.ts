import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';

const ISSUER = 'https://appleid.apple.com';
const appleKeys = createRemoteJWKSet(new URL('https://appleid.apple.com/auth/keys'));

/**
 * The email address Apple vouches for, lower-cased. Null unless the token is genuine, current,
 * meant for one of our apps, and Apple verified the address (its relay addresses count).
 */
export async function emailFromApple(
  token: string,
  audience: string[],
  keys: JWTVerifyGetKey = appleKeys,
): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, keys, {
      issuer: ISSUER,
      audience,
      algorithms: ['RS256'],
    });
    // Apple sends the flag as a boolean or as text.
    const isVerified = String(payload.email_verified) === 'true';
    return isVerified && typeof payload.email === 'string' ? payload.email.toLowerCase() : null;
  } catch (error) {
    // The reason only, never the token.
    console.warn('Apple token refused:', error instanceof Error ? error.message : 'unreadable');
    return null;
  }
}
