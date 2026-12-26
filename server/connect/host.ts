import { createRemoteJWKSet, jwtVerify } from 'jose';

/** A signed-in host, as AppSync records ownership. */
export interface HostIdentity {
  owner: string;
  hostName: string;
}

export type VerifyHost = (idToken: string) => Promise<HostIdentity | null>;

/** Checks the Cognito identity token the host app sends along. */
export function cognitoHosts(region: string, poolId: string, clientId: string): VerifyHost {
  const issuer = `https://cognito-idp.${region}.amazonaws.com/${poolId}`;
  const keys = createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`));
  return async (idToken) => {
    try {
      const { payload } = await jwtVerify(idToken, keys, {
        issuer,
        audience: clientId,
        algorithms: ['RS256'],
      });
      if (payload.token_use !== 'id') return null;
      return {
        owner: `${payload.sub}::${payload['cognito:username']}`,
        hostName: String(payload.name ?? ''),
      };
    } catch {
      return null;
    }
  };
}
