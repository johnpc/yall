#!/usr/bin/env node
/**
 * Screen recordings of the real flows on the in-memory backend, for looking at the product the way
 * a host and their guests will. Writes recordings/*.webm (and .mp4 when ffmpeg is on the PATH):
 *
 *   host-creates-event   sign up, create a New Year's Eve party with a call link, copy the invite
 *   guest-replies        a guest on an Android-sized phone opens the text's link, says Going for 3,
 *                        names who they're bringing, gets the confetti and the calendar button
 *   friend-replies-too   the friend they named opens the same link and says Can't go
 *   host-sees-headcount  the host's page: the counts, who's bringing whom, the friend deduped
 *
 *   node scripts/recordings.mjs            # starts its own dev server
 *   BASE_URL=http://localhost:5180 node scripts/recordings.mjs
 */
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { chromium, devices } from '@playwright/test';

const OUT = 'recordings';
const PORT = 5183;
const HOST = {
  name: 'John',
  email: `john-${Date.now()}@example.com`,
  password: 'Fake-backend-only-1',
};
const PHONE = devices['Pixel 7'];

/** ffmpeg from the PATH, else the one Playwright ships for its own recordings. */
function ffmpeg() {
  const cache = `${homedir()}/Library/Caches/ms-playwright`;
  const bundled = existsSync(cache)
    ? readdirSync(cache)
        .filter((d) => d.startsWith('ffmpeg-'))
        .sort()
        .map((d) => `${cache}/${d}/ffmpeg-mac`)
        .find(existsSync)
    : undefined;
  return bundled ?? 'ffmpeg';
}
const SIZE = { width: PHONE.viewport.width, height: PHONE.viewport.height };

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

const pause = (page, ms) => page.waitForTimeout(ms);
/** Types like a person, so the recording reads. */
const type = (locator, text) => locator.pressSequentially(text, { delay: 45 });

/** One recorded phone session; resolves to the saved video path. */
async function record(browser, base, name, run) {
  const context = await browser.newContext({
    ...PHONE,
    baseURL: base,
    timezoneId: 'America/Detroit',
    permissions: ['clipboard-read', 'clipboard-write'],
    recordVideo: { dir: `${OUT}/raw`, size: SIZE },
  });
  const page = await context.newPage();
  const result = await run(page, context);
  await pause(page, 1500);
  const video = page.video();
  await context.close();
  const path = `${OUT}/${name}.webm`;
  renameSync(await video.path(), path);
  try {
    execFileSync('ffmpeg', [
      '-y',
      '-loglevel',
      'error',
      '-i',
      path,
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      `${OUT}/${name}.mp4`,
    ]);
  } catch {
    /* no ffmpeg: the .webm is still there */
  }
  return result;
}

async function hostCreatesEvent(page) {
  await page.goto('/');
  await pause(page, 1200);
  await type(page.getByLabel('Your name'), HOST.name);
  await type(page.getByLabel('Email'), HOST.email);
  await type(page.getByLabel('Password'), HOST.password);
  await page.getByText('Create account').click();
  await pause(page, 800);
  await type(page.getByLabel('Code'), '123456');
  await page.getByText('Confirm', { exact: true }).click();
  await page.getByText('Who’s coming over?').waitFor();
  await pause(page, 1500);
  await page.getByText('Create an event').click();
  await pause(page, 1000);
  await page.getByText('Confetti', { exact: true }).click();
  await pause(page, 600);
  await type(page.getByLabel('Event name'), 'New Year’s Eve');
  await page.getByLabel('Starts').fill('2026-12-31T20:00');
  await page.getByLabel('Ends').fill('2027-01-01T01:00');
  await type(page.getByLabel('Place (optional)'), 'Our place');
  await type(page.getByLabel('Address (optional)'), '418 Fountain St, Ann Arbor');
  await type(page.getByLabel('Video call link (optional)'), 'https://meet.jpc.io/nye');
  await type(
    page.getByLabel('Details (optional)'),
    'Bring a dish and a drink. Countdown at midnight. Playlist requests: https://cadence.jpc.io',
  );
  await pause(page, 800);
  await page.locator('form').getByText('Create event').click();
  const link = page.locator('ion-button', { hasText: 'See it as a guest' });
  await link.waitFor();
  await pause(page, 1500);
  await page.getByText('Share invite').click();
  await pause(page, 1800);
  return (await link.getAttribute('href'))?.split('/e/')[1] ?? '';
}

async function guestReplies(page, slug) {
  await page.goto(`/e/${slug}`);
  await page.locator('#bar').waitFor();
  await pause(page, 1500);
  await page.mouse.wheel(0, 500);
  await pause(page, 1200);
  await page.mouse.wheel(0, 500);
  await pause(page, 1200);
  await page.getByRole('button', { name: 'Going' }).click();
  await pause(page, 800);
  await type(page.getByLabel('Your name'), 'Rae Kim');
  await page.getByLabel('How many of you?').selectOption('3');
  await pause(page, 600);
  await type(page.getByPlaceholder('Guest 2’s name'), 'Sam Lee');
  await pause(page, 300);
  await type(page.getByLabel('Note to the host (optional)'), 'Bringing the bubbly');
  await pause(page, 500);
  await page.getByRole('button', { name: 'Send reply' }).click();
  await pause(page, 2500);
  await page.mouse.wheel(0, -1200);
  await pause(page, 1500);
}

async function friendRepliesToo(page, slug) {
  await page.goto(`/e/${slug}`);
  await page.locator('#guests:not([hidden])').waitFor();
  await pause(page, 1500);
  await page.locator('#guests').scrollIntoViewIfNeeded();
  await pause(page, 1500);
  await page.getByRole('button', { name: 'Can’t go' }).click();
  await pause(page, 800);
  await type(page.getByLabel('Your name'), 'Sam Lee');
  await type(page.getByLabel('Note to the host (optional)'), 'Stuck at work, sorry!');
  await pause(page, 400);
  await page.getByRole('button', { name: 'Send reply' }).click();
  await pause(page, 2500);
}

async function hostSeesHeadcount(page, context, slug) {
  await context.addInitScript((host) => localStorage.setItem('fake:host', JSON.stringify(host)), {
    owner: HOST.email,
    email: HOST.email,
    name: HOST.name,
  });
  await page.goto('/');
  await page.getByText('New Year’s Eve').waitFor();
  await pause(page, 1500);
  await page.getByText('New Year’s Eve').click();
  await page.getByText('Rae Kim').waitFor();
  await pause(page, 1500);
  await page.getByText('Rae Kim').scrollIntoViewIfNeeded();
  await pause(page, 2500);
}

const server = await startServer();
rmSync(OUT, { recursive: true, force: true });
mkdirSync(`${OUT}/raw`, { recursive: true });
const browser = await chromium.launch();
try {
  const slug = await record(browser, server.url, 'host-creates-event', hostCreatesEvent);
  if (!slug) throw new Error('The host flow produced no invite');
  await record(browser, server.url, 'guest-replies', (page) => guestReplies(page, slug));
  await record(browser, server.url, 'friend-replies-too', (page) => friendRepliesToo(page, slug));
  await record(browser, server.url, 'host-sees-headcount', (page, context) =>
    hostSeesHeadcount(page, context, slug),
  );
  rmSync(`${OUT}/raw`, { recursive: true, force: true });
  console.log(`Wrote ${OUT}/ for invite ${slug}`);
} finally {
  await browser.close();
  server.stop();
}
