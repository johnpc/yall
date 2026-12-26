// @vitest-environment node
import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeTables } from '../../e2e/fake/tables';
import type { Json } from '../../shared/json';
import { createApp } from '../app';
import { createGrants } from '../connect/grants';
import { OAUTH_PER_MINUTE } from '../connect/routes';
import { createHostEvents } from '../hostEvents';
import { createInviteStore } from '../inviteStore';
import { dynamoQuota, type Quota } from '../quota';

const SITE = 'https://yall.jpc.io';
const CALLBACK = 'https://claude.ai/api/mcp/auth_callback';
const VERIFIER = 'v'.repeat(50);
const CHALLENGE = createHash('sha256').update(VERIFIER).digest('base64url');
const names = { eventTable: 'events', rsvpTable: 'rsvps' };

function setUp(quota?: Quota) {
  const { db, events, rsvps, grants } = fakeTables();
  const app = createApp({
    store: createInviteStore(db, names),
    shell: 'app',
    mcp: {
      events: createHostEvents(db, names),
      grants: createGrants(db, 'grants'),
      quota,
      // "june" and "ned" are signed in; anyone else isn't.
      verifyHost: async (token) =>
        ['june', 'ned'].includes(token)
          ? { owner: token, hostName: token === 'june' ? 'June Park' : '' }
          : null,
    },
  });
  const post = (path: string, body: object, token = '') =>
    app.request(`${SITE}${path}`, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${token}`,
        accept: 'application/json, text/event-stream',
      },
    });
  const token = async (form: Record<string, string>) => {
    const response = await app.request(`${SITE}/oauth/token`, {
      method: 'POST',
      body: new URLSearchParams(form),
    });
    return { status: response.status, body: await response.json() };
  };
  const register = async (callback = CALLBACK) =>
    (await (await post('/oauth/register', { redirect_uris: [callback] })).json()).client_id;
  const request = async (change: Record<string, string> = {}) =>
    new URLSearchParams({
      response_type: 'code',
      client_id: await register(),
      redirect_uri: CALLBACK,
      code_challenge: CHALLENGE,
      code_challenge_method: 'S256',
      state: 's1',
      ...change,
    }).toString();
  const codeFor = async (host: string) => {
    const { redirect } = await (
      await post('/oauth/decide', { request: await request(), allow: true }, host)
    ).json();
    return new URL(redirect).searchParams.get('code') ?? '';
  };
  const spend = async (code: string, change: Record<string, string> = {}) =>
    token({
      grant_type: 'authorization_code',
      code,
      client_id: await register(),
      redirect_uri: CALLBACK,
      code_verifier: VERIFIER,
      ...change,
    });
  const connect = async (host: string) => (await spend(await codeFor(host))).body;
  /** One JSON-RPC call. The answer comes as JSON, or as an event stream holding the same JSON. */
  const rpc = async (access: string, method: string, params: object = {}) => {
    const response = await post('/mcp', { jsonrpc: '2.0', id: 1, method, params }, access);
    const text = await response.text();
    return JSON.parse(/^data: (\{.*)$/m.exec(text)?.[1] ?? text);
  };
  const call = async (access: string, name: string, args: object = {}) => {
    const { result } = await rpc(access, 'tools/call', { name, arguments: args });
    const text: string = result.content[0].text;
    return {
      isError: result.isError === true,
      text,
      value: result.isError ? null : JSON.parse(text),
    };
  };
  return { app, post, token, request, codeFor, spend, connect, rpc, call, events, rsvps, grants };
}

beforeEach(() => vi.useFakeTimers({ now: new Date('2027-01-10T12:00:00Z'), toFake: ['Date'] }));
afterEach(() => vi.useRealTimers());

describe('finding the way in', () => {
  it('points a client without a token to the documents, which agree with each other', async () => {
    const { app, post } = setUp();
    const refused = await post('/mcp', { jsonrpc: '2.0', id: 1, method: 'tools/list' });
    expect(refused.status).toBe(401);
    const where =
      /resource_metadata="([^"]+)"/.exec(refused.headers.get('www-authenticate') ?? '')?.[1] ?? '';
    const resource = await (await app.request(where)).json();
    expect(resource).toMatchObject({
      resource: `${SITE}/mcp`,
      authorization_servers: [expect.stringContaining(SITE)],
    });
    const server = await (
      await app.request(`${SITE}/.well-known/oauth-authorization-server`)
    ).json();
    expect(server).toMatchObject({
      issuer: SITE,
      authorization_endpoint: `${SITE}/connect`,
      code_challenge_methods_supported: ['S256'],
    });
  });

  it('registers Claude and apps on the host’s computer, and no one else', async () => {
    const { post } = setUp();
    for (const uri of [CALLBACK, 'http://localhost:3118/callback'])
      expect((await post('/oauth/register', { redirect_uris: [uri] })).status).toBe(201);
    for (const uris of [
      ['https://evil.example/cb'],
      [CALLBACK, 'https://evil.example/cb'],
      ['http://localhost.evil.example/cb'],
      [],
    ])
      expect((await post('/oauth/register', { redirect_uris: uris })).status).toBe(400);
  });

  it('can’t be framed', async () => {
    const { app } = setUp();
    expect((await app.request(`${SITE}/connect`)).headers.get('x-frame-options')).toBe('DENY');
  });
});

describe('the host’s answer', () => {
  it('needs a signed-in host', async () => {
    const { post, request } = setUp();
    expect(
      (await post('/oauth/decide', { request: await request(), allow: true }, 'stranger')).status,
    ).toBe(401);
  });

  it.each([
    ['another site’s callback', { redirect_uri: 'https://evil.example/cb' }],
    ['a callback it didn’t register', { redirect_uri: 'https://claude.com/api/mcp/auth_callback' }],
    ['a made-up client', { client_id: 'nonsense' }],
    [
      'a client id that smuggles in a callback',
      { client_id: btoa('["https://evil.example/cb"]'), redirect_uri: 'https://evil.example/cb' },
    ],
    ['no proof of who started it', { code_challenge: '' }],
    ['a plain challenge', { code_challenge_method: 'plain' }],
  ])('is refused for %s', async (_label, change) => {
    const { post, request } = setUp();
    expect(
      (await post('/oauth/decide', { request: await request(change), allow: true }, 'june')).status,
    ).toBe(400);
  });

  it('sends a no back without a code', async () => {
    const { post, request } = setUp();
    const { redirect } = await (
      await post('/oauth/decide', { request: await request(), allow: false }, 'june')
    ).json();
    expect(redirect).toBe(`${CALLBACK}?state=s1&error=access_denied`);
  });
});

describe('codes and tokens', () => {
  it('a code works once', async () => {
    const { codeFor, spend } = setUp();
    const code = await codeFor('june');
    expect((await spend(code)).body).toMatchObject({ token_type: 'Bearer', expires_in: 3600 });
    expect(await spend(code)).toEqual({ status: 400, body: { error: 'invalid_grant' } });
  });

  it.each([
    ['the wrong proof', { code_verifier: 'w'.repeat(50) }],
    ['another callback', { redirect_uri: 'http://localhost:1/cb' }],
    ['another client', { client_id: 'someone' }],
  ])('a stolen code is useless with %s', async (_label, change) => {
    const { codeFor, spend } = setUp();
    expect((await spend(await codeFor('june'), change)).body).toEqual({ error: 'invalid_grant' });
  });

  it('a code lasts five minutes and access an hour', async () => {
    const { codeFor, spend, connect, rpc } = setUp();
    const [code, { access_token }] = [await codeFor('june'), await connect('june')];
    vi.setSystemTime('2027-01-10T12:06:00Z');
    expect((await spend(code)).status).toBe(400);
    expect((await rpc(access_token, 'tools/list')).result.tools).toHaveLength(6);
    vi.setSystemTime('2027-01-10T13:01:00Z');
    expect((await rpc(access_token, 'tools/list')).error).toBe('invalid_token');
  });

  it('refreshing gives new tokens and soon retires the old one', async () => {
    const { connect, token } = setUp();
    const { refresh_token } = await connect('june');
    const client_id = btoa(JSON.stringify([CALLBACK])).replaceAll('=', '');
    const refresh = () => token({ grant_type: 'refresh_token', refresh_token, client_id });
    expect((await refresh()).status).toBe(200);
    expect((await refresh()).status).toBe(200); // the answer to the first may have been lost
    vi.setSystemTime('2027-01-10T12:02:00Z');
    expect((await refresh()).body).toEqual({ error: 'invalid_grant' });
    expect(
      (
        await token({
          grant_type: 'refresh_token',
          refresh_token: (await connect('june')).refresh_token,
          client_id: 'other',
        })
      ).status,
    ).toBe(400);
  });

  it('refuses other kinds of request, and one token standing in for another', async () => {
    const { connect, token, rpc } = setUp();
    expect((await token({ grant_type: 'password' })).body).toEqual({
      error: 'unsupported_grant_type',
    });
    expect((await token({ grant_type: 'constructor' })).body).toEqual({
      error: 'unsupported_grant_type',
    });
    expect((await rpc((await connect('june')).refresh_token, 'tools/list')).error).toBe(
      'invalid_token',
    );
  });

  it('tells an address that keeps asking for tokens to slow down', async () => {
    const { db } = fakeTables();
    const { token, codeFor } = setUp(dynamoQuota(db, 'quota'));
    const code = await codeFor('june');
    const tries = [];
    for (let i = 0; i < OAUTH_PER_MINUTE + 1; i += 1)
      tries.push((await token({ grant_type: 'refresh_token', refresh_token: 'nope' })).status);
    // Registering counts too: the code above registered a client.
    expect(tries.filter((status) => status === 429)).toHaveLength(2);
    expect(tries.slice(0, -2)).not.toContain(429);
    // Then the honest request has to wait as well.
    expect((await token({ grant_type: 'authorization_code', code })).status).toBe(429);
  });

  it('stores no secret', async () => {
    const { connect, grants } = setUp();
    const { access_token, refresh_token } = await connect('june');
    const stored = JSON.stringify([...grants.values()]);
    expect(stored).not.toContain(access_token);
    expect(stored).not.toContain(refresh_token);
  });

  it('disconnecting cuts off every app of that host at once, and only theirs', async () => {
    const { app, connect, rpc } = setUp();
    const [june, ned] = [await connect('june'), await connect('ned')];
    const connections = (method: string) =>
      app.request(`${SITE}/oauth/connections`, {
        method,
        headers: { authorization: 'Bearer june' },
      });
    expect(await (await connections('GET')).json()).toEqual({ connected: true });
    await connections('DELETE');
    expect(await (await connections('GET')).json()).toEqual({ connected: false });
    expect((await rpc(june.access_token, 'tools/list')).error).toBe('invalid_token');
    expect((await rpc(ned.access_token, 'tools/list')).result.tools).toHaveLength(6);
  });
});

describe('the tools', () => {
  const party = {
    title: 'Dumpling night',
    starts_at: '2027-01-16T19:00',
    time_zone: 'America/Detroit',
  };

  it('create an event guests can open', async () => {
    const { app, connect, call } = setUp();
    const { value } = await call((await connect('june')).access_token, 'create_event', {
      ...party,
      look: 'porch',
      place: 'Our kitchen',
    });
    expect(value).toMatchObject({
      ends_at: '2027-01-16T22:00',
      hosted_by: 'June Park',
      phase: 'upcoming',
      look: 'porch',
    });
    const invite = await (await app.request(value.invite_link)).text();
    for (const text of [
      'Dumpling night',
      'June Park invited you',
      'Saturday, January 16',
      'Our kitchen',
    ])
      expect(invite).toContain(text);
  });

  it.each([
    [{ starts_at: '2027-01-16T19:00-05:00' }, 'local time without an offset'],
    [{ time_zone: 'Ann Arbor' }, 'IANA time zone'],
    [{ ends_at: '2027-01-16T18:00' }, 'after the start'],
    [{ title: '' }, 'title'],
    [{ call_link: 'javascript:alert(1)' }, 'call_link'],
  ])('explain a mistake: %o', async (change, words) => {
    const { connect, call, events } = setUp();
    const { isError, text } = await call((await connect('june')).access_token, 'create_event', {
      ...party,
      ...change,
    });
    expect(isError).toBe(true);
    expect(text).toContain(words);
    expect(events.size).toBe(0);
  });

  it('ask who’s hosting when the account has no name', async () => {
    const { connect, call } = setUp();
    const { access_token } = await connect('ned');
    expect((await call(access_token, 'create_event', party)).text).toContain('Ask who’s hosting');
    expect(
      (await call(access_token, 'create_event', { ...party, hosted_by: 'Ned' })).value.hosted_by,
    ).toBe('Ned');
  });

  it('change only what was asked, and keep the length when the start moves', async () => {
    const { connect, call } = setUp();
    const { access_token } = await connect('june');
    const { event_id } = (
      await call(access_token, 'create_event', { ...party, description: 'Bring an apron' })
    ).value;
    const { value } = await call(access_token, 'update_event', {
      event_id,
      starts_at: '2027-01-23T18:00',
    });
    expect(value).toMatchObject({
      title: 'Dumpling night',
      description: 'Bring an apron',
      starts_at: '2027-01-23T18:00',
      ends_at: '2027-01-23T21:00',
    });
    const moved = await call(access_token, 'update_event', {
      event_id,
      time_zone: 'America/Chicago',
    });
    expect(moved.value).toMatchObject({
      starts_at: '2027-01-23T18:00',
      ends_at: '2027-01-23T21:00',
    });
    expect((await call(access_token, 'cancel_event', { event_id })).value.phase).toBe('canceled');
    expect((await call(access_token, 'restore_event', { event_id })).value.phase).toBe('upcoming');
  });

  it('show who’s coming', async () => {
    const { app, connect, call } = setUp();
    const { access_token } = await connect('june');
    const { event_id } = (await call(access_token, 'create_event', party)).value;
    const reply = { name: 'Rae', status: 'going', partySize: 2, note: 'Late', guests: ['Sam'] };
    await app.request(`${SITE}/api/invites/${event_id}/rsvp`, {
      method: 'POST',
      body: JSON.stringify(reply),
      headers: { 'x-guest-token': 't'.repeat(40) },
    });
    expect((await call(access_token, 'get_event', { event_id })).value).toMatchObject({
      headcount: { going: 2, maybe: 0, cant_go: 0 },
      replies: [{ name: 'Rae', status: 'going', party_size: 2, bringing: ['Sam'], note: 'Late' }],
    });
  });

  it('never reach another host’s events', async () => {
    const { connect, call, events } = setUp();
    const [june, ned] = [await connect('june'), await connect('ned')];
    const { event_id } = (await call(june.access_token, 'create_event', party)).value;
    for (const tool of ['get_event', 'update_event', 'cancel_event', 'restore_event']) {
      expect(await call(ned.access_token, tool, { event_id, title: 'Mine now' })).toMatchObject({
        isError: true,
      });
    }
    expect((await call(ned.access_token, 'list_events')).value).toEqual({ events: [] });
    expect((await call(june.access_token, 'list_events')).value.events).toHaveLength(1);
    expect(events.get(event_id)).toMatchObject({
      title: 'Dumpling night',
      canceled: false,
      owner: 'june',
    });
  });
});

it('answers clients on last year’s protocol too', async () => {
  const { connect, rpc } = setUp();
  const { access_token } = await connect('june');
  const hello: Json = await rpc(access_token, 'initialize', {
    protocolVersion: '2025-06-18',
    capabilities: {},
    clientInfo: { name: 'claude-ai', version: '1' },
  });
  expect(hello).toMatchObject({
    result: { protocolVersion: '2025-06-18', serverInfo: { name: 'yall' } },
  });
});
