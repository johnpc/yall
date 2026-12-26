import { isJsonObject, readString, type Json } from '../../../../shared/json';

/** What Apple hands over. The name comes only the first time someone signs in. */
export interface AppleAnswer {
  token: string;
  name: string;
  /** Good for one exchange, within five minutes. Empty if Apple sent none. */
  code: string;
}

/** The address inside Apple's token. Not a check: Cognito's triggers verify the token itself. */
export function emailInToken(token: string): string {
  const body = (token.split('.')[1] ?? '').replaceAll('-', '+').replaceAll('_', '/');
  const claims: Json = JSON.parse(
    new TextDecoder().decode(Uint8Array.from(atob(body), (char) => char.charCodeAt(0))),
  );
  const email = isJsonObject(claims) ? readString(claims, 'email').toLowerCase() : '';
  if (!email) throw new Error('Apple’s token has no email address');
  return email;
}
