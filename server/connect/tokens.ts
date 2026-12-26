import { createHash } from 'node:crypto';
import type { Grants } from './grants';
import type { Grant } from './grantTable';

const ACCESS_LIFETIME = 60 * 60;
/** Starts over with every use, so only an app left alone for a year has to ask again. */
const REFRESH_LIFETIME = 365 * 24 * 60 * 60;

export const SCOPE = 'events';

async function answer(grants: Grants, { owner, hostName, clientId }: Grant) {
  const grant = { owner, hostName, clientId };
  const [access_token, refresh_token] = await Promise.all([
    grants.issue({ ...grant, kind: 'access' }, ACCESS_LIFETIME),
    grants.issue({ ...grant, kind: 'refresh' }, REFRESH_LIFETIME),
  ]);
  return {
    access_token,
    refresh_token,
    token_type: 'Bearer',
    expires_in: ACCESS_LIFETIME,
    scope: SCOPE,
  };
}

/** PKCE: only whoever started the request knows the text behind its challenge. */
const proves = (verifier: string, challenge: string | undefined): boolean =>
  createHash('sha256').update(verifier).digest('base64url') === challenge;

type Form = Record<string, string>;

async function fromCode(grants: Grants, form: Form): Promise<Grant | null> {
  const grant = await grants.takeCode(form.code ?? '');
  const isSameRequest = grant?.clientId === form.client_id && grant?.callback === form.redirect_uri;
  return isSameRequest && proves(form.code_verifier ?? '', grant?.challenge) ? grant : null;
}

/** Answers a token request: tokens, or the OAuth error code to send back. */
export async function exchange(grants: Grants, form: Form) {
  const ways: Record<string, () => Promise<Grant | null>> = {
    authorization_code: () => fromCode(grants, form),
    refresh_token: () => grants.takeRefresh(form.refresh_token ?? '', form.client_id ?? ''),
  };
  const way = Object.hasOwn(ways, form.grant_type ?? '') ? ways[form.grant_type ?? ''] : undefined;
  if (!way) return { error: 'unsupported_grant_type' };
  const grant = await way();
  return grant ? answer(grants, grant) : { error: 'invalid_grant' };
}
