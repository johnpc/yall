import { createHash, randomBytes } from 'node:crypto';
import type { APIRequestContext, Page } from '@playwright/test';

const CALLBACK = 'https://claude.ai/api/mcp/auth_callback';

/** Connects the way Claude does: register, send the host to say yes, trade the code for a token. */
export async function connectClaude(page: Page): Promise<string> {
  const { request } = page;
  const { client_id } = await (
    await request.post('/oauth/register', { data: { redirect_uris: [CALLBACK] } })
  ).json();
  const verifier = randomBytes(32).toString('base64url');
  const code_challenge = createHash('sha256').update(verifier).digest('base64url');
  const query = new URLSearchParams({
    response_type: 'code',
    client_id,
    redirect_uri: CALLBACK,
    code_challenge,
    code_challenge_method: 'S256',
    state: 'e2e',
  });
  await page.route(`${CALLBACK}**`, (route) => route.fulfill({ body: 'Back at Claude' }));
  await page.goto(`/connect?${query}`);
  await page.getByText('Allow', { exact: true }).click();
  await page.waitForURL(`${CALLBACK}**`);
  const code = new URL(page.url()).searchParams.get('code') ?? '';
  const form = {
    grant_type: 'authorization_code',
    code,
    client_id,
    redirect_uri: CALLBACK,
    code_verifier: verifier,
  };
  return (await (await request.post('/oauth/token', { form })).json()).access_token;
}

export const callTool = (request: APIRequestContext, token: string, name: string, args: object) =>
  request.post('/mcp', {
    headers: { authorization: `Bearer ${token}`, accept: 'application/json, text/event-stream' },
    data: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } },
  });
