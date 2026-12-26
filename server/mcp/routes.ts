import {
  createMcpHandler,
  OAuthError,
  OAuthErrorCode,
  oauthMetadataResponse,
  requireBearerAuth,
  type AuthInfo,
} from '@modelcontextprotocol/server';
import type { Context, Hono } from 'hono';
import { connectRoutes, type ConnectOptions } from '../connect/routes';
import { SCOPE } from '../connect/tokens';
import type { HostEvents } from '../hostEvents';
import { originOf } from '../origin';
import { createMcpServer } from './server';

export interface McpOptions extends ConnectOptions {
  events: HostEvents;
}

const metadataFor = (origin: string) => ({
  issuer: origin,
  authorization_endpoint: `${origin}/connect`,
  token_endpoint: `${origin}/oauth/token`,
  registration_endpoint: `${origin}/oauth/register`,
  response_types_supported: ['code'],
  grant_types_supported: ['authorization_code', 'refresh_token'],
  code_challenge_methods_supported: ['S256'],
  token_endpoint_auth_methods_supported: ['none'],
  scopes_supported: [SCOPE],
});

/** Mounts `/mcp`, the OAuth endpoints behind it and the documents that lead clients to them. */
export function mountMcp(app: Hono, { events, grants, verifyHost, quota }: McpOptions): void {
  const describe = (c: Context) => {
    const origin = originOf(c);
    const options = {
      oauthMetadata: metadataFor(origin),
      resourceServerUrl: new URL('/mcp', origin),
      scopesSupported: [SCOPE],
      resourceName: 'yall',
    };
    // The SDK matches on the address, which behind the proxy says http.
    const request = new Request(new URL(c.req.path, origin), { method: c.req.method });
    return oauthMetadataResponse(request, options) ?? c.notFound();
  };
  app.all('/.well-known/oauth-protected-resource/*', describe);
  app.all('/.well-known/oauth-protected-resource', (c) =>
    c.redirect('/.well-known/oauth-protected-resource/mcp'),
  );
  app.all('/.well-known/oauth-authorization-server', describe);
  app.route('/oauth', connectRoutes({ grants, verifyHost, quota }));

  const verify = async (token: string, resource: URL): Promise<AuthInfo> => {
    const grant = await grants.findAccess(token);
    if (!grant) throw new OAuthError(OAuthErrorCode.InvalidToken, 'Unknown or expired token');
    const { owner, hostName, clientId, expiresAt } = grant;
    return { token, clientId, scopes: [SCOPE], expiresAt, resource, extra: { owner, hostName } };
  };

  // The gate below ran first, so every request here carries a host.
  const mcp = createMcpHandler(({ authInfo }) => {
    const host = {
      owner: String(authInfo?.extra?.owner),
      hostName: String(authInfo?.extra?.hostName),
    };
    return createMcpServer(events, host, authInfo?.resource?.origin ?? '');
  });

  app.all('/mcp', async (c) => {
    const origin = originOf(c);
    const resource = new URL('/mcp', origin);
    const gate = requireBearerAuth({
      verifier: { verifyAccessToken: (token) => verify(token, resource) },
      requiredScopes: [SCOPE],
      resourceMetadataUrl: `${origin}/.well-known/oauth-protected-resource/mcp`,
    });
    const authInfo = await gate(c.req.raw);
    if (authInfo instanceof Response) return authInfo;
    const response = await mcp.fetch(c.req.raw, { authInfo });
    return new Response(response.body, {
      status: response.status,
      headers: { ...Object.fromEntries(response.headers), 'cache-control': 'no-store' },
    });
  });
}
