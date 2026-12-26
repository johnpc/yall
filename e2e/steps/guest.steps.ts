import { expect, type Page } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { endEvent, throwEvent } from '../support/backend';
import { test } from '../support/fixtures';

const { Given, When, Then } = createBdd(test);

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/** Sends the open reply sheet and waits for the page to refresh itself with the live answer. */
async function sendReply(page: Page, slug: string) {
  const settled = page.waitForResponse(
    (r) => r.request().method() === 'GET' && r.url().endsWith(`/api/invites/${slug}`),
  );
  await button(page, 'Send reply').click();
  await settled;
}

/** The page shows live data only after its script has run and the API answered. */
async function openInvite(page: Page, slug: string) {
  const live = page.waitForResponse((response) => response.url().endsWith(`/api/invites/${slug}`));
  await page.goto(`/e/${slug}`);
  await live;
}

Given(
  'a host is throwing {string} at {string}',
  async ({ request, world }, title: string, place: string) => {
    Object.assign(world, await throwEvent(request, title, place));
  },
);
Given('the host cancels the event', async ({ world }) => world.cancel());
When('the event ends', async ({ request, world }) => endEvent(request, world.owner, world.slug));
When('the host puts {string} on the guest list', async ({ request, world }, name: string) => {
  const guest = {
    eventId: world.slug,
    id: 'invitedkey01',
    name,
    phone: '989-555-0100',
    textedAt: null,
  };
  await request.post('/fake', { data: { op: 'addGuest', owner: world.owner, guest } });
});
When('a guest opens their personal link', async ({ page, world }) => {
  const live = page.waitForResponse((r) => r.url().includes(`/api/invites/${world.slug}`));
  await page.goto(`/e/${world.slug}?g=invitedkey01`);
  await live;
});
Then('their name is already filled in as {string}', async ({ page }, name: string) => {
  await page.getByRole('button', { name: 'Going', exact: true }).click();
  await expect(page.getByLabel('Your name')).toHaveValue(name);
});

When('they tap {string}', async ({ page }, name: string) => {
  // Headless Chromium has no share sheet; this one remembers what it was given.
  await page.evaluate(() => {
    const share = async ({ url = '' }: ShareData) => void (document.body.dataset.shared = url);
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
  });
  await button(page, name).click();
});
Then('the link they share is the plain invite', async ({ page, world }) => {
  await expect(page.locator('body')).toHaveAttribute(
    'data-shared',
    new RegExp(`^https?://[^/]+/e/${world.slug}$`),
  );
});

When('a guest opens the invite', async ({ page, world }) => openInvite(page, world.slug));
When(
  'the host leaves a note {string} with photos at {string}',
  async ({ request, world }, afterNote: string, afterLink: string) => {
    const input = { id: world.slug, change: { afterNote, afterLink } };
    await request.post('/fake', { data: { op: 'update', owner: world.owner, input } });
  },
);
Then('they see a link {string} to {string}', async ({ page }, label: string, href: string) => {
  await expect(page.getByRole('link', { name: label })).toHaveAttribute('href', href);
});
When('they come back later', async ({ page, world }) => openInvite(page, world.slug));
When("someone opens an invite that doesn't exist", async ({ page }) => {
  await page.goto('/e/nope');
});
When(
  'they reply {string} as {string} with a party of {int}',
  async ({ page, world }, answer: string, name: string, size: number) => {
    await button(page, answer).click();
    await page.getByLabel('Your name').fill(name);
    await page.getByLabel('How many of you?').selectOption(String(size));
    await sendReply(page, world.slug);
  },
);
When(
  'they reply {string} as {string} bringing {string}',
  async ({ page, world }, answer: string, name: string, friend: string) => {
    await button(page, answer).click();
    await page.getByLabel('Your name').fill(name);
    await page.getByLabel('How many of you?').selectOption('2');
    await page.getByPlaceholder('Guest 2’s name').fill(friend);
    await sendReply(page, world.slug);
  },
);
When(
  '{string} replies {string} on their own',
  async ({ page, world }, name: string, status: string) => {
    const response = await page.request.post(`/api/invites/${world.slug}/rsvp`, {
      headers: { 'x-guest-token': `friend-${name}`.replace(/\W/g, '').padEnd(64, '0') },
      data: { name, status, partySize: 1, note: '', guests: [] },
    });
    expect(response.ok()).toBe(true);
  },
);
When('they change their reply to {string}', async ({ page, world }, answer: string) => {
  await button(page, answer).click();
  await sendReply(page, world.slug);
});

Then('they see {string}', async ({ page }, text: string) => {
  await expect(page.getByText(text).first()).toBeVisible();
});
Then('they see {string} and {string}', async ({ page }, title: string, place: string) => {
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  await expect(page.getByText(place)).toBeVisible();
});
Then('the invite says {string}', async ({ page }, text: string) => {
  await expect(page.getByRole('status')).toHaveText(text);
});
Then(
  'the guest list shows {string} with {string}',
  async ({ page }, count: string, name: string) => {
    await expect(page.locator('#guests')).toHaveText(`${count}${name}`);
  },
);
When('they look at the full guest list', async ({ page }) => {
  await page.getByText('See everyone').click();
});
Then(
  'it names {string} and {string} but not {string}',
  async ({ page }, going: string, maybe: string, absent: string) => {
    const everyone = page.locator('#everyone');
    for (const name of [going, maybe])
      await expect(everyone.getByText(name, { exact: true })).toBeVisible();
    await expect(page.getByText(absent)).toHaveCount(0);
  },
);
Then(
  'it says {string} is invited, without their number or key',
  async ({ page, world }, name: string) => {
    const invited = page.locator('#everyone h2', { hasText: 'Invited' }).locator('+ ul');
    await expect(invited.getByText(name, { exact: true })).toBeVisible();
    const sent = await (await page.request.get(`/api/invites/${world.slug}`)).text();
    expect(sent).toContain(name);
    expect(sent).not.toMatch(/invitedkey01|989-555-0100/);
  },
);
Then('the guest list is empty', async ({ page }) => {
  await expect(page.locator('#guests')).toBeHidden();
});
Then("they can't reply", async ({ page }) => {
  await expect(button(page, 'Going')).toHaveCount(0);
});
Then(
  'the calendar file has {string} and reminders {string} and {string}',
  async ({ page }, summary: string, day: string, hours: string) => {
    const href = await page
      .getByRole('link', { name: 'Add to calendar' })
      .first()
      .getAttribute('href');
    const file = await (await page.request.get(href ?? '')).text();
    for (const line of [summary, `TRIGGER:${day}`, `TRIGGER:${hours}`])
      expect(file).toContain(line);
  },
);
Then(
  'the link preview is titled {string} with a {int} by {int} image',
  async ({ page }, title: string, width: number, height: number) => {
    const meta = (name: string) =>
      page.locator(`meta[property="og:${name}"]`).getAttribute('content');
    expect(await meta('title')).toBe(title);
    const png = await (await page.request.get((await meta('image')) ?? '')).body();
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([width, height]);
  },
);

When("their browser clears the page's storage", async ({ page }) => {
  await page.evaluate(() => localStorage.clear());
});
When('another host invites them to {string}', async ({ page, request, world }, title: string) => {
  Object.assign(world, await throwEvent(request, title, 'Somewhere else'));
  await openInvite(page, world.slug);
});
Then(
  'replying {string} needs no typing, and says {string}',
  async ({ page, world }, answer: string, text: string) => {
    await button(page, answer).click();
    await sendReply(page, world.slug);
    await expect(page.getByRole('status')).toHaveText(text);
  },
);
Then('the reply is from {string}', async ({ page }, name: string) => {
  await expect(page.locator('[name=name]')).toHaveValue(name);
});
