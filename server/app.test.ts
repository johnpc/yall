// @vitest-environment node
import { createHash } from 'node:crypto';
import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it, vi } from 'vitest';
import { sampleInvite } from '../shared/testing/sampleInvite';
import { createApp } from './app';
import { memoryStore } from './testing/memoryStore';

const invite = sampleInvite();
const now = () => new Date('2027-01-11T12:00:00Z');
const appFor = (change = {}, options = {}) =>
  createApp({ store: memoryStore(sampleInvite(change)), now, ...options });
const get = async (path: string, app = appFor()) => app.request(`http://yall.jpc.io${path}`);
const TOKEN = 'a'.repeat(64);

describe('the invite page', () => {
  it('carries everything iMessage needs for its preview', async () => {
    const page = await (await get(`/e/${invite.slug}`)).text();
    expect(page).toContain('<meta property="og:title" content="Sunday supper" />');
    expect(page).toContain('content="Sat, Jan 16, 7:00 PM · Our place"');
    expect(page).toContain(`content="https://yall.jpc.io/og/${invite.slug}/${invite.version}.png"`);
  });

  it('is cached at the edge and allows only its own script', async () => {
    const response = await get(`/e/${invite.slug}`);
    expect(response.headers.get('cache-control')).toContain('s-maxage=30');
    const script = /<script type="module">(.*?)<\/script>/s.exec(await response.text())?.[1] ?? '';
    const hash = createHash('sha256').update(script).digest('base64');
    expect(response.headers.get('content-security-policy')).toContain(
      `script-src 'sha256-${hash}'`,
    );
  });

  it('escapes what the host typed', async () => {
    const page = await (
      await get(`/e/${invite.slug}`, appFor({ title: '<script>alert(1)</script>"' }))
    ).text();
    expect(page).not.toContain('<script>alert(1)');
    expect(page).toContain('&lt;script&gt;alert(1)&lt;/script&gt;&quot;');
  });

  it('stops taking replies once canceled or over', async () => {
    const canceled = await (await get(`/e/${invite.slug}`, appFor({ canceled: true }))).text();
    expect(canceled).toContain('This event is canceled');
    expect(canceled).not.toContain('data-status="going"');
    expect(canceled).not.toContain('Get directions');
    expect(canceled).toContain('Our place');
    const over = await (
      await get(`/e/${invite.slug}`, appFor({}, { now: () => new Date('2027-02-01T00:00:00Z') }))
    ).text();
    expect(over).toContain('This event has ended');
    expect(over).not.toContain('data-status="going"');
  });

  it('shows the host’s thanks and link once it’s over, and never a link that isn’t one', async () => {
    const after = { afterNote: 'Thanks for coming!', afterLink: 'https://photos.example/nye' };
    const over = { now: () => new Date('2027-02-01T00:00:00Z') };
    const page = await (await get(`/e/${invite.slug}`, appFor(after, over))).text();
    expect(page).toContain('<section class="after" id="after" >');
    expect(page).toContain('Thanks for coming!');
    expect(page).toContain('href="https://photos.example/nye"');
    expect(page).toContain('Open photos.example</a>');
    const early = await (await get(`/e/${invite.slug}`, appFor(after))).text();
    expect(early).toContain('<section class="after" id="after" hidden>');
    const sly = await (
      await get(`/e/${invite.slug}`, appFor({ ...after, afterLink: 'javascript:alert(1)' }, over))
    ).text();
    expect(sly).not.toContain('javascript:');
    expect(sly).toContain('id="after-link" href="" target="_blank" rel="noopener" hidden');
  });

  it('makes web addresses in the details tappable, and offers the call beside the place', async () => {
    const page = await (
      await get(
        `/e/${invite.slug}`,
        appFor({
          description: 'Dial in at https://meet.jpc.io/party.',
          callLink: 'https://meet.jpc.io/party',
        }),
      )
    ).text();
    expect(page).toContain(
      'Dial in at <a href="https://meet.jpc.io/party" target="_blank" rel="noopener">meet.jpc.io/party</a>.',
    );
    expect(page).toContain('Join at meet.jpc.io/party');
    expect(page).toContain('Get directions');
  });

  it('offers only the call when the event is online', async () => {
    const page = await (
      await get(
        `/e/${invite.slug}`,
        appFor({ locationName: '', address: '', callLink: 'https://meet.jpc.io/party' }),
      )
    ).text();
    expect(page).toContain('<dt>Where</dt>');
    expect(page).toContain('Join at meet.jpc.io/party');
    expect(page).not.toContain('Get directions');
  });

  it('leaves out what the host didn’t fill in', async () => {
    const page = await (
      await get(`/e/${invite.slug}`, appFor({ locationName: '', address: '', description: '' }))
    ).text();
    expect(page).not.toContain('<dt>Where</dt>');
    expect(page).not.toContain('class="about"');
  });

  it('offers the App Clip once the app has a store ID', async () => {
    expect(await (await get(`/e/${invite.slug}`)).text()).not.toContain('apple-itunes-app');
    expect(
      await (await get(`/e/${invite.slug}`, appFor({}, { appStoreId: '42' }))).text(),
    ).toContain('app-id=42, app-clip-bundle-id=com.johncorser.yall.Clip');
  });

  it.each(['/e/nope', '/e/nope/calendar.ics', '/og/nope/1.png', '/e'])(
    'says so when %s is unknown',
    async (path) => {
      const response = await get(path);
      expect(response.status).toBe(404);
      expect(response.headers.get('cache-control')).toBe('no-store');
      expect(await response.text()).toContain('No invite here');
    },
  );
});

describe('banners the muse drew', () => {
  const png = new Uint8Array(
    new Resvg(
      '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="9"><rect width="16" height="9" fill="#c8371f"/></svg>',
    )
      .render()
      .asPng(),
  );
  const banners = {
    read: async (key: string) =>
      key === 'banners/abc.png' ? { body: png, contentType: 'image/png' } : null,
  };

  it('serves a banner for good, and nothing for a name that isn’t one', async () => {
    const app = createApp({ store: memoryStore(invite), banners });
    const hit = await app.request('/b/abc.png');
    expect(hit.status).toBe(200);
    expect(hit.headers.get('content-type')).toBe('image/png');
    expect(hit.headers.get('cache-control')).toContain('immutable');
    expect((await app.request('/b/nope.png')).status).toBe(404);
    expect((await app.request('/b/../secret')).status).toBe(404);
  });

  it('puts the banner at the top of the invite and in its preview', async () => {
    const drawn = sampleInvite({ banner: '/b/abc.png' });
    const app = createApp({ store: memoryStore(drawn), banners, now });
    const page = await (await app.request(`http://yall.jpc.io/e/${invite.slug}`)).text();
    expect(page).toContain('<img src="/b/abc.png" alt="" />');
    expect(page).not.toContain('<svg');
    const response = await app.request(`/og/${invite.slug}/${invite.version}.png`);
    const bytes = Buffer.from(await response.arrayBuffer());
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 630]);
  });
});

it('answers every other address with the host app', async () => {
  const app = appFor({}, { shell: '<p>host app</p>' });
  expect(await (await get('/events/abc', app)).text()).toBe('<p>host app</p>');
  expect((await get('/e/nope', app)).status).toBe(404);
  expect((await get('/e', app)).status).toBe(404);
});

it('serves a calendar file', async () => {
  const response = await get(`/e/${invite.slug}/calendar.ics`);
  expect(response.headers.get('content-type')).toContain('text/calendar');
  expect(await response.text()).toContain(`URL:https://yall.jpc.io/e/${invite.slug}`);
});

it.each([
  ['Sunday supper', 'supper'],
  ['A considerably longer event name that wraps', 'porch'],
  ['The longest name a host could reasonably type into the title field here', 'snow'],
])('draws a 1200×630 preview for "%s"', async (title, theme) => {
  const response = await get(`/og/${invite.slug}/${invite.version}.png`, appFor({ title, theme }));
  const png = Buffer.from(await response.arrayBuffer());
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  expect(response.headers.get('cache-control')).toContain('immutable');
});

it('never pins an outdated preview address', async () => {
  const response = await get(`/og/${invite.slug}/1.png`, appFor({ canceled: true }));
  expect(response.headers.get('cache-control')).not.toContain('immutable');
});

it('claims invites for the App Clip but never the host app', async () => {
  const response = await get('/.well-known/apple-app-site-association');
  expect(response.headers.get('content-type')).toContain('application/json');
  expect(await response.json()).toEqual({
    appclips: { apps: ['JW5SC3NYUV.com.johncorser.yall.Clip'] },
    webcredentials: { apps: ['JW5SC3NYUV.com.johncorser.yall'] },
  });
});

describe('the API', () => {
  const reply = { name: 'Ana', status: 'going', partySize: 2, note: '' };
  const send = (app: ReturnType<typeof createApp>, body: string, token = TOKEN) =>
    app.request(`https://yall.jpc.io/api/invites/${invite.slug}/rsvp`, {
      method: 'POST',
      body,
      headers: { 'x-guest-token': token },
    });

  it('saves a reply and gives it back to the same guest only', async () => {
    const app = appFor();
    expect((await send(app, JSON.stringify(reply))).status).toBe(200);
    const read = async (token: string) =>
      (
        await app.request(`https://yall.jpc.io/api/invites/${invite.slug}`, {
          headers: { 'x-guest-token': token },
        })
      ).json();
    expect(await read(TOKEN)).toMatchObject({
      reply,
      invite: { slug: invite.slug },
      palette: { bg: '#c8371f' },
      // The Clip shows the phase as the server says it, not as Swift works it out.
      phase: { state: 'upcoming', open: true, label: expect.stringMatching(/^In \d+ days$/) },
    });
    expect(await read('b'.repeat(64))).toMatchObject({ reply: null });
  });

  it('remembers a guest across invites by cookie, even with nothing saved in the page', async () => {
    const app = appFor();
    const sent = await send(app, JSON.stringify(reply));
    const cookies = sent.headers.getSetCookie();
    for (const cookie of cookies) {
      for (const part of ['Max-Age=34560000', 'Path=/api', 'HttpOnly', 'Secure', 'SameSite=Lax']) {
        expect(cookie.split('; ')).toContain(part);
      }
    }
    const cookie = cookies.map((line) => line.split(';')[0]).join('; ');
    const back = await app.request(`https://yall.jpc.io/api/invites/${invite.slug}`, {
      headers: { cookie },
    });
    expect(await back.json()).toMatchObject({ guest: { token: TOKEN, name: 'Ana' }, reply });
  });

  it('starts strangers with no identity and no cookie', async () => {
    const response = await get(`/api/invites/${invite.slug}`);
    expect(await response.json()).toMatchObject({ guest: null, reply: null });
    expect(response.headers.getSetCookie()).toEqual([]);
  });

  it('treats someone else’s personal link on a replied device as a new guest', async () => {
    const app = appFor();
    // Ana replied from this device; then Sam's personal link is opened on it.
    await send(app, JSON.stringify(reply));
    const live = await (
      await app.request(`/api/invites/${invite.slug}?g=invitedkey01`, {
        headers: { 'x-guest-token': TOKEN },
      })
    ).json();
    expect(live.guest.name).toBe('Sam Lee');
    expect(live.guest.token).not.toBe(TOKEN);
    expect(live.guest.token).toMatch(/^[0-9a-f]{64}$/);
    expect(live.reply).toBeNull();
    // Ana's reply is untouched under her own token.
    const anas = await (
      await app.request(`/api/invites/${invite.slug}`, { headers: { 'x-guest-token': TOKEN } })
    ).json();
    expect(anas.reply).toMatchObject({ name: 'Ana' });
  });

  it('names an invited guest from their personal link, and ties their reply to it', async () => {
    const app = appFor();
    const live = await (
      await app.request(`/api/invites/${invite.slug}?g=invitedkey01`, {
        headers: { 'x-guest-token': TOKEN },
      })
    ).json();
    expect(live).toMatchObject({ invited: 'Sam Lee', guest: { name: 'Sam Lee' } });
    const plain = await (await app.request(`/api/invites/${invite.slug}?g=nope`)).json();
    expect(plain.invited).toBeNull();
  });

  it('refuses malformed replies and tokens', async () => {
    expect((await send(appFor(), 'not json')).status).toBe(400);
    expect((await send(appFor(), JSON.stringify({ ...reply, name: '' }))).status).toBe(400);
    expect((await send(appFor(), JSON.stringify(reply), 'short')).status).toBe(400);
    expect(
      (await send(appFor(), JSON.stringify({ ...reply, note: 'x'.repeat(5000) }))).status,
    ).toBe(413);
  });

  it('passes on why an event isn’t taking replies', async () => {
    const response = await send(
      createApp({ store: memoryStore(invite, 'event_canceled') }),
      JSON.stringify(reply),
    );
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: 'event_canceled' });
  });

  it('is never cached', async () => {
    expect((await get(`/api/invites/${invite.slug}`)).headers.get('cache-control')).toBe(
      'private, no-store',
    );
    expect((await get('/api/invites/nope')).status).toBe(404);
  });

  it('hides backend faults from guests', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const store = {
      ...memoryStore(invite),
      find: () => Promise.reject(new Error('database password is hunter2')),
    };
    const response = await createApp({ store }).request(`/e/${invite.slug}`);
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain('hunter2');
    expect(log).toHaveBeenCalled();
  });
});
