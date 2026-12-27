#!/usr/bin/env node
/**
 * Pictures of the real app on the in-memory backend, for looking at UI work before calling it done.
 * Writes screenshots/<size>/<page>.png at phone, tablet and desktop sizes (plus a dark phone), and
 * screenshots/guest-reply.webm, a recording of a guest replying from their phone.
 *
 *   node scripts/screenshots.mjs            # starts its own dev server
 *   BASE_URL=http://localhost:5180 node scripts/screenshots.mjs   # uses one already running
 */
import { spawn } from 'node:child_process';
import { mkdirSync, renameSync, rmSync } from 'node:fs';
import { chromium, devices } from '@playwright/test';

const OUT = 'screenshots';
const PORT = 5181;
const HOUR = 3_600_000;
const HOST = { owner: 'june@example.com', email: 'june@example.com', name: 'June Park' };

const SIZES = {
  phone: { ...devices['iPhone 15'] },
  'phone-dark': { ...devices['iPhone 15'], colorScheme: 'dark' },
  tablet: { ...devices['iPad (gen 7)'] },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
};

/** Boots the dev server on the fake backend unless BASE_URL points at one. */
async function startServer() {
  if (process.env.BASE_URL) return { url: process.env.BASE_URL, stop: () => undefined };
  const child = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], {
    env: { ...process.env, E2E_FAKE: '1' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const url = `http://localhost:${PORT}`;
  for (let tries = 0; tries < 100; tries += 1) {
    if (
      await fetch(url).then(
        (r) => r.ok,
        () => false,
      )
    )
      return { url, stop: () => child.kill() };
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  child.kill();
  throw new Error('The dev server never answered');
}

const post = (url, body) =>
  fetch(url, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
  });

/** One host with an event in every phase, and a few guests on the main one. */
async function seed(base) {
  const slug = () => Math.random().toString(36).slice(2, 14).padEnd(12, 'x');
  const event = (title, theme, startsIn, hours = 3, extra = {}) => {
    const start = Date.now() + startsIn;
    return {
      id: slug(),
      title,
      hostName: HOST.name,
      theme,
      canceled: false,
      rsvps: [],
      description: 'Bring a chair and something to share. Kids and dogs welcome.',
      locationName: 'Our place',
      address: '418 Fountain St, Ann Arbor',
      startsAt: new Date(start).toISOString(),
      endsAt: new Date(start + hours * HOUR).toISOString(),
      timeZone: 'America/Detroit',
      showGuestList: true,
      ...extra,
    };
  };
  const events = {
    main: event('Sunday supper', 'supper', 5 * 24 * HOUR),
    now: event('Porch hang', 'porch', -HOUR, 4),
    canceled: event('Lake day', 'splash', 12 * 24 * HOUR, 6, { canceled: true }),
    ended: event('Snow day', 'snow', -3 * 24 * HOUR),
  };
  for (const e of Object.values(events))
    await post(`${base}/fake`, { op: 'create', owner: HOST.owner, event: e });
  const guests = [
    ['Ana Ruiz', 'going', 2, 'Bringing salad', ['Eli']],
    ['Ben Osei', 'going', 1, ''],
    ['Cy Park', 'maybe', 3, 'Depends on the sitter'],
    ['Dee Lin', 'no', 1, 'Next time!'],
  ];
  for (const [index, [name, status, partySize, note, brings = []]] of guests.entries())
    await fetch(`${base}/api/invites/${events.main.id}/rsvp`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-guest-token': `seed-guest-${index}`.padEnd(64, '0'),
      },
      body: JSON.stringify({ name, status, partySize, note, guests: brings }),
    });
  // The host's list: two who answered, one Ana is bringing, two still to answer.
  const invited = ['Ana Ruiz', 'Ben Osei', 'Eli Brandt', 'Fay Wong', 'Gus Ito'];
  for (const [index, name] of invited.entries()) {
    const guest = { eventId: events.main.id, id: `seedguest${index}`.padEnd(12, '0'), name };
    await post(`${base}/fake`, {
      op: 'addGuest',
      owner: HOST.owner,
      guest: { ...guest, phone: `989-555-010${index}`, textedAt: null },
    });
  }
  return events;
}

/** On failure, keep what the page showed: a picture and its text, beside the error. */
async function evidence(page, dir) {
  await page.screenshot({ path: `${dir}/FAILED.png`, fullPage: true }).catch(() => undefined);
  const text = await page
    .locator('body')
    .innerText()
    .catch(() => '');
  console.error(`Page text at failure:\n${text.slice(0, 800)}`);
}

/** Every host screen, then the invite as a guest sees it. */
async function tour(page, events, snap) {
  const settle = async () => {
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(600);
  };
  const visit = async (path, text, name, fullPage = true) => {
    await page.goto(path);
    if (text) await page.getByText(text, { exact: true }).first().waitFor();
    await settle();
    await snap(name, fullPage);
  };
  await visit('/', 'Sunday supper', 'events');
  await visit(`/events/${events.main.id}`, 'Guest list', 'event');
  await page.locator('details.guest-list summary').click();
  await page.locator('details.more-actions summary').click();
  await settle();
  await snap('event-open', true);
  await visit(`/events/${events.ended.id}`, 'This event has ended', 'event-ended');
  await visit(`/events/${events.canceled.id}`, 'Bring event back', 'event-canceled');
  await visit('/new', 'Look', 'new-event');
  await visit('/settings', 'Appearance', 'settings');

  await page.goto(`/e/${events.main.id}`);
  await page.locator('#guests:not([hidden])').waitFor();
  await settle();
  await snap('invite', false);
  await snap('invite-full');
  await page.getByRole('button', { name: 'Going' }).click();
  await page.waitForTimeout(400);
  await snap('invite-sheet', false);
  await visit(`/e/${events.canceled.id}`, 'This event is canceled', 'invite-canceled', false);
}

async function shoot(browser, base, size, options, events) {
  const dir = `${OUT}/${size}`;
  mkdirSync(dir, { recursive: true });
  const open = () =>
    browser.newContext({ ...options, baseURL: base, timezoneId: 'America/Detroit' });
  // Ionic scrolls inside <ion-content>, which a full-page capture can't see into: size the
  // viewport to the content first, then put it back.
  const shotOf =
    (page) =>
    async (name, fullPage = true) => {
      const viewport = page.viewportSize();
      const height = fullPage
        ? await page.evaluate(async () => {
            const content = document.querySelector('.ion-page:not(.ion-page-hidden) ion-content');
            if (!content) return 0;
            const header =
              document.querySelector('ion-header')?.getBoundingClientRect().height ?? 0;
            return Math.ceil((await content.getScrollElement()).scrollHeight + header);
          })
        : 0;
      const grow = height > viewport.height;
      if (grow) await page.setViewportSize({ ...viewport, height });
      await page.screenshot({ path: `${dir}/${name}.png`, fullPage });
      if (grow) await page.setViewportSize(viewport);
    };

  // Signed out, in a context of its own: the session cache would otherwise outlive the sign-in.
  const visitor = await open();
  const front = await visitor.newPage();
  await front.goto('/');
  await front.waitForLoadState('networkidle');
  await front.waitForTimeout(600);
  await shotOf(front)('sign-in', true);
  await visitor.close();

  const context = await open();
  await context.addInitScript(
    (host) => localStorage.setItem('fake:host', JSON.stringify(host)),
    HOST,
  );
  const page = await context.newPage();
  try {
    await tour(page, events, shotOf(page));
  } catch (error) {
    await evidence(page, dir);
    throw error;
  }
  await context.close();
}

/** A guest on their phone, from tapping the link to the confetti. */
async function record(browser, base, events) {
  const context = await browser.newContext({
    ...devices['iPhone 15'],
    baseURL: base,
    timezoneId: 'America/Detroit',
    recordVideo: { dir: `${OUT}/video`, size: { width: 393, height: 852 } },
  });
  const page = await context.newPage();
  await page.goto(`/e/${events.main.id}`);
  await page.locator('#guests:not([hidden])').waitFor();
  await page.waitForTimeout(1200);
  await page.mouse.wheel(0, 600);
  await page.waitForTimeout(900);
  await page.mouse.wheel(0, -600);
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: 'Going' }).click();
  await page.waitForTimeout(700);
  await page.getByLabel('Your name').pressSequentially('Rae Kim', { delay: 60 });
  await page.getByLabel('How many of you?').selectOption('2');
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'Send reply' }).click();
  await page.waitForTimeout(2600);
  const video = page.video();
  await context.close();
  const path = await video.path();
  renameSync(path, `${OUT}/guest-reply.webm`);
  rmSync(`${OUT}/video`, { recursive: true, force: true });
}

const server = await startServer();
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
try {
  const events = await seed(server.url);
  for (const [size, options] of Object.entries(SIZES))
    await shoot(browser, server.url, size, options, events);
  await record(browser, server.url, events);
  console.log(`Wrote ${OUT}/`);
} finally {
  await browser.close();
  server.stop();
}
