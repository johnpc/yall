// @vitest-environment node
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DeleteCommand,
  DynamoDBDocumentClient,
  PutCommand,
  QueryCommand,
} from '@aws-sdk/lib-dynamodb';
import { decodeJwt, decodeProtectedHeader, exportPKCS8, generateKeyPair } from 'jose';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handler } from './handler';
import { createLinks } from './links';

const { privateKey } = await generateKeyPair('ES256', { extractable: true });
const pem = await exportPKCS8(privateKey);
const rows = new Map<string, Record<string, string>>();
const fetch = vi.fn<typeof globalThis.fetch>();
const answer = (body: object, status = 200) => new Response(JSON.stringify(body), { status });
/** What was sent to Apple on call `index`. */
const sent = (index = 0) => {
  const [url, init] = fetch.mock.calls[index] ?? [];
  return { url: String(url), form: Object.fromEntries(new URLSearchParams(String(init?.body))) };
};
const call = (fieldName: string, args = {}, sub = 'june') =>
  handler({ fieldName, arguments: args, identity: { sub } });
/** What erase-account does with a leaving host. */
const unlink = (host = 'june') =>
  createLinks(DynamoDBDocumentClient.from(new DynamoDBClient()), 'links', {
    teamId: 'TEAM',
    keyId: 'KEY',
    privateKey: pem,
  }).unlink(host);

beforeEach(() => {
  rows.clear();
  fetch.mockReset().mockImplementation(async () => answer({ refresh_token: 'r3fresh' }));
  vi.stubGlobal('fetch', fetch);
  const env = {
    APPLE_TEAM_ID: 'TEAM',
    APPLE_KEY_ID: 'KEY',
    APPLE_SIGN_IN_KEY: pem,
    LINK_TABLE: 'links',
    AWS_REGION: 'us-west-2',
  };
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  vi.spyOn(DynamoDBDocumentClient.prototype, 'send').mockImplementation(async (command: object) => {
    if (command instanceof PutCommand)
      rows.set(
        `${command.input.Item?.host}/${command.input.Item?.client}`,
        command.input.Item ?? {},
      );
    if (command instanceof DeleteCommand)
      rows.delete(`${command.input.Key?.host}/${command.input.Key?.client}`);
    if (command instanceof QueryCommand) {
      const host = command.input.ExpressionAttributeValues?.[':host'];
      return { Items: [...rows.values()].filter((row) => row.host === host) };
    }
    return {};
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('linking', () => {
  it('trades the app’s code for a token, signed with our key', async () => {
    await call('linkApple', { code: 'c0de', client: 'app' });
    const { url, form } = sent();
    expect(url).toBe('https://appleid.apple.com/auth/token');
    expect(form).toMatchObject({
      client_id: 'com.johncorser.yall',
      code: 'c0de',
      grant_type: 'authorization_code',
    });
    expect(form).not.toHaveProperty('redirect_uri');
    expect(decodeProtectedHeader(form.client_secret ?? '')).toMatchObject({
      alg: 'ES256',
      kid: 'KEY',
    });
    expect(decodeJwt(form.client_secret ?? '')).toMatchObject({
      iss: 'TEAM',
      sub: 'com.johncorser.yall',
      aud: 'https://appleid.apple.com',
    });
    expect(rows.get('june/app')).toEqual({ host: 'june', client: 'app', token: 'r3fresh' });
  });

  it('uses the website’s id and address for the website’s code', async () => {
    await call('linkApple', { code: 'c0de', client: 'web' });
    expect(sent().form).toMatchObject({
      client_id: 'com.johncorser.yall.signin',
      redirect_uri: 'https://yall.jpc.io/',
    });
  });

  it('keeps nothing when Apple refuses the code', async () => {
    fetch.mockImplementation(async () => answer({ error: 'invalid_grant' }, 400));
    await expect(call('linkApple', { code: 'old', client: 'app' })).rejects.toThrow(
      'invalid_grant',
    );
    expect(rows.size).toBe(0);
  });

  it.each([
    ['linkApple', {}],
    ['linkApple', { code: 'c', client: 'other' }],
    ['somethingElse', {}],
  ])('refuses %s with %o', async (field, args) => {
    await expect(call(field, args)).rejects.toThrow('Nothing to do');
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('unlinking', () => {
  const link = (host: string, client: string) =>
    rows.set(`${host}/${client}`, { host, client, token: `${host}-${client}` });

  it('revokes every way this host signed in, and no one else’s', async () => {
    link('june', 'app');
    link('june', 'web');
    link('ned', 'app');
    await unlink();
    expect(
      [sent(0), sent(1)].map(({ url, form }) => [url, form.client_id, form.token]).sort(),
    ).toEqual([
      ['https://appleid.apple.com/auth/revoke', 'com.johncorser.yall', 'june-app'],
      ['https://appleid.apple.com/auth/revoke', 'com.johncorser.yall.signin', 'june-web'],
    ]);
    expect([...rows.keys()]).toEqual(['ned/app']);
  });

  it('tries again when Apple stumbles', async () => {
    link('june', 'app');
    fetch.mockRejectedValueOnce(new Error('timeout'));
    await unlink();
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(rows.size).toBe(0);
  });

  it('forgets the token even if Apple never answers, without logging it', async () => {
    link('june', 'app');
    fetch.mockRejectedValue(new Error('down'));
    await unlink();
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(rows.size).toBe(0);
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain('june-app');
  });

  it('does nothing for a host who never used Apple', async () => {
    await unlink();
    expect(fetch).not.toHaveBeenCalled();
  });
});
