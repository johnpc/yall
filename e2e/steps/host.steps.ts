import { expect, type Page } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { CODE } from '../fake/authApi';
import { callTool, connectClaude } from '../support/claude';
import { OAUTH_PER_MINUTE } from '../../server/connect/routes';
import { newEmail, PASSWORD } from '../support/backend';
import { test } from '../support/fixtures';

const { Given, When, Then } = createBdd(test);

/** The list polls every 10 s; three times that leaves room for a slow runner without ever retrying. */
const POLL_BUDGET = 30_000;

/** Ionic keeps the pages behind the current one in the DOM; this is the one on screen. */
const shown = (page: Page) => page.locator('div.ion-page:not(.ion-page-hidden)');

/** The guest list starts folded; unfold it once it has anyone on it. */
async function openGuestList(page: Page) {
  const list = shown(page).locator('details.guest-list');
  await expect(list).toBeVisible({ timeout: POLL_BUDGET });
  if ((await list.getAttribute('open')) === null) await list.locator('summary').click();
  return list;
}

Given('a new host signs up as {string}', async ({ page, world }, name: string) => {
  world.owner = newEmail();
  await page.goto('/');
  await page.getByLabel('Your name').fill(name);
  await page.getByLabel('Email').fill(world.owner);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByText('Create account').click();
  await page.getByLabel('Code').fill(CODE);
  await page.getByText('Confirm', { exact: true }).click();
  await expect(page.getByText('Who’s coming over?')).toBeVisible();
});

When('a host continues with Apple', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Continue with Apple' }).click();
  await expect(page.getByText('Who’s coming over?')).toBeVisible();
});

async function createEvent(
  page: Page,
  world: { slug: string },
  title: string,
  place: string,
  look: string,
  callLink = '',
) {
  await page.getByText('Create an event').click();
  await page.getByLabel('Event name').fill(title);
  await page.getByLabel('Place (optional)').fill(place);
  if (callLink) await page.getByLabel('Video call link (optional)').fill(callLink);
  await page.getByText(look, { exact: true }).click();
  await page.locator('form').getByText('Create event').click();
  const link = page.getByRole('link', { name: 'view as guest' });
  await expect(link).toBeVisible();
  world.slug = (await link.getAttribute('href'))?.split('/e/')[1] ?? '';
}

When(
  'they create {string} at {string} with the {string} look',
  async ({ page, world }, title: string, place: string, look: string) =>
    createEvent(page, world, title, place, look),
);
When(
  'they create {string} at {string} with the {string} look and the call link {string}',
  async ({ page, world }, title: string, place: string, look: string, callLink: string) =>
    createEvent(page, world, title, place, look, callLink),
);
When(
  'they pick the {string} vibe and let the muse write the details and draw a banner',
  async ({ page, world }, vibe: string) => {
    await page.getByText('Create an event').click();
    await page.getByLabel('Event name').fill('Lights out');
    const sheet = page.locator('ion-action-sheet');
    const pickVibe = async () => {
      world.notices += await sheet.innerText();
      await sheet.getByText(vibe, { exact: true }).click();
    };
    await page.getByText('Write the details').click();
    await pickVibe();
    await expect(page.getByLabel('Details (optional)')).toHaveValue(/Lights out: .+/);
    await expect(page.locator('ion-action-sheet')).toHaveCount(0);
    await page.getByText('Draw a banner').click();
    await pickVibe();
    await expect(page.locator('.invite-card-banner')).toBeVisible();
  },
);
Then('they were told Claude and Gemini would see it', ({ world }) => {
  expect(world.notices).toMatch(/details to Claude.*name to Gemini/s);
});
When('they create the event', async ({ page, world }) => {
  await page.locator('form').getByText('Create event').click();
  const link = page.getByRole('link', { name: 'view as guest' });
  await expect(link).toBeVisible();
  world.slug = (await link.getAttribute('href'))?.split('/e/')[1] ?? '';
});
Then('the invite opens with the banner and the muse’s details', async ({ page, world }) => {
  await page.goto(`/e/${world.slug}`);
  const banner = page.locator('.art img');
  await expect(banner).toBeVisible();
  expect(await banner.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator('.about')).toContainText('Lights out:');
});
When('they delete their account', async ({ page }) => {
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Delete account' }).click();
  await page.getByRole('button', { name: 'Delete everything' }).click();
  await expect(page.getByText(/Welcome back|Invites worth opening/)).toBeVisible({
    timeout: 20_000,
  });
});
Then('the invite link is dead', async ({ page, world }) => {
  await page.goto(`/e/${world.slug}`);
  await expect(page.getByText('No invite here')).toBeVisible();
});
When(
  'they add {string} at {string} to the guest list',
  async ({ page }, name: string, phone: string) => {
    // Chrome's Contact Picker, answering with this one person.
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'contacts', {
        value: { select: async () => JSON.parse(sessionStorage.getItem('e2e:pick') ?? '[]') },
      }),
    );
    await page.evaluate(
      (contact) => sessionStorage.setItem('e2e:pick', JSON.stringify([contact])),
      { name: [name], tel: [phone] },
    );
    const invite = shown(page).getByRole('button', { name: 'Invite from contacts' });
    if (!(await invite.count())) await page.reload();
    await invite.click();
    await expect((await openGuestList(page)).getByText(name)).toBeVisible();
  },
);
Then(
  'the guest list shows {string} as {string}',
  async ({ page }, name: string, status: string) => {
    const row = (await openGuestList(page)).locator('li', { hasText: name });
    await expect(row.getByText(status, { exact: true })).toBeVisible({ timeout: POLL_BUDGET });
  },
);
When('they open the activity feed', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Activity' }).click();
});
Then(
  'under {string} it says {string}, then {string}',
  async ({ page }, day: string, first: string, second: string) => {
    const section = page.locator('.activity section', {
      has: page.getByText(day, { exact: true }),
    });
    await expect(section.locator('li strong')).toHaveText([first, second], {
      timeout: POLL_BUDGET,
    });
  },
);
When('they tap {string} in the feed', async ({ page }, news: string) => {
  await page.locator('.activity').getByText(news).click();
});
Then('they are on the event page of {string}', async ({ page, world }, title: string) => {
  await expect(page).toHaveURL(new RegExp(`/events/${world.slug}$`));
  await expect(shown(page).locator('.event-page').getByText(title)).toBeVisible();
});
When('they reload the page', async ({ page }) => void (await page.reload()));
When('they open the event on their iPhone', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (iPhone)' }),
  );
  await page.reload();
});
Then('one tap texts {string} their own links', async ({ page, world }, names: string) => {
  const { guests } = await (
    await page.request.post('/fake', { data: { op: 'listGuests', owner: world.owner } })
  ).json();
  const expected = names
    .split(', ')
    .map((name) => guests.find((g: { name: string }) => g.name === name));
  const count = `Text ${expected.length} ${expected.length === 1 ? 'invite' : 'invites'}`;
  const button = shown(page).locator('ion-button', { hasText: count });
  await expect(button).toBeVisible();
  const link = new URL((await button.getAttribute('href')) ?? '');
  expect(link.protocol).toBe('shortcuts:');
  const { texts } = JSON.parse(link.searchParams.get('text') ?? '');
  expect(texts.map((t: { phone: string }) => t.phone)).toEqual(expected.map((g) => g.phone));
  for (const [index, guest] of expected.entries())
    expect(texts[index].text).toContain(`/e/${world.slug}?g=${guest.id}`);
  world.back = link.searchParams.get('x-success') ?? '';
});
When('the shortcut has sent them all', async ({ page, world }) => page.goto(world.back));
Then(
  '{string} and {string} are marked as texted, even after a reload',
  async ({ page }, first: string, second: string) => {
    const both = async () => {
      const list = await openGuestList(page);
      for (const name of [first, second])
        await expect(list.locator('li', { hasText: name }).getByText(/^Texted /)).toBeVisible();
    };
    await both();
    await page.evaluate(() => localStorage.removeItem('yall:cache'));
    await page.reload();
    await both();
  },
);

const folds = (page: Page) => [
  shown(page).locator('details.guest-list'),
  shown(page).locator('details.more-actions'),
];

/** Steps before this may have unfolded them; a fresh load shows how they start. */
Then('the guest list and more actions start folded on the phone', async ({ page }) => {
  await page.reload();
  for (const fold of folds(page)) await expect(fold).not.toHaveAttribute('open');
});

/** A desktop window, above the layout's 48rem breakpoint; the page reloads so it starts fresh. */
When('they open the event on a computer', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.reload();
});

Then('the guest list and more actions start open', async ({ page }) => {
  for (const fold of folds(page)) await expect(fold).toHaveAttribute('open', '');
});

Then('they can nudge {int} and remind {int}', async ({ page }, nudge: number, remind: number) => {
  const more = shown(page).locator('details.more-actions');
  if ((await more.getAttribute('open')) === null) await more.locator('summary').click();
  const rows = {
    Nudge:
      nudge === 1
        ? 'Nudge 1 person who hasn’t replied'
        : `Nudge ${nudge} people who haven’t replied`,
    Remind:
      remind === 1 ? 'Remind 1 person who’s coming' : `Remind ${remind} people who are coming`,
  };
  // Each row says how many it texts, and is gone when that's no one.
  for (const [verb, n] of [
    ['Nudge', nudge],
    ['Remind', remind],
  ] as const) {
    const row = more.locator('ion-item h3', { hasText: verb });
    if (n) await expect(row).toHaveText(rows[verb]);
    else await expect(row).toHaveCount(0);
  }
});
When('they mark {string} as {string}', async ({ page }, name: string, answer: string) => {
  const row = (await openGuestList(page)).locator('li', { hasText: name });
  await row.getByRole('button', { name: 'Set their RSVP' }).click();
  await page.locator('ion-action-sheet').getByRole('button', { name: answer }).click();
});
When('{string} opens their personal link and says Going', async ({ page, world }, name: string) => {
  const { guests } = await (
    await page.request.post('/fake', { data: { op: 'listGuests', owner: world.owner } })
  ).json();
  const guest = guests.find((g: { name: string }) => g.name === name);
  expect(guest).toBeTruthy();
  const response = await page.request.post(`/api/invites/${world.slug}/rsvp`, {
    headers: {
      'x-guest-token': `linked-${name}`.replace(/\W/g, '').padEnd(64, '0'),
      'x-guest-key': guest.id,
    },
    data: { name, status: 'going', partySize: 1, note: '', guests: [] },
  });
  expect(response.ok()).toBe(true);
});
Then('the invite offers {string}', async ({ page }, text: string) => {
  await expect(page.getByRole('link', { name: text })).toBeVisible();
});

When(
  'a guest named {string} replies {string} with a party of {int}',
  async ({ page, world }, name: string, status: string, partySize: number) => {
    const response = await page.request.post(`/api/invites/${world.slug}/rsvp`, {
      headers: { 'x-guest-token': 'e2e-guest-'.padEnd(64, '0') },
      data: { name, status, partySize, note: '', guests: [] },
    });
    expect(response.ok()).toBe(true);
  },
);
When(
  '{string} replies {string} and brings {string}',
  async ({ page, world }, name: string, status: string, friend: string) => {
    const response = await page.request.post(`/api/invites/${world.slug}/rsvp`, {
      headers: { 'x-guest-token': `bring-${name}`.replace(/\W/g, '').padEnd(64, '0') },
      data: { name, status, partySize: 2, note: '', guests: [friend] },
    });
    expect(response.ok()).toBe(true);
  },
);
Then(
  'the guest list says {string} replied for {string}',
  async ({ page }, via: string, name: string) => {
    const row = (await openGuestList(page)).locator('li', { hasText: name });
    await expect(row.getByText(`${via} replied for them`)).toBeVisible({ timeout: POLL_BUDGET });
  },
);

Then(
  'the event page shows {string} and {string}',
  async ({ page }, title: string, replies: string) => {
    await expect(shown(page).locator('.event-page').getByText(title)).toBeVisible();
    await expect(shown(page).getByText(replies)).toBeVisible();
  },
);
Then(
  'the invite link opens {string} hosted by {string}',
  async ({ page, world }, title: string, host: string) => {
    await page.goto(`/e/${world.slug}`);
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    await expect(page.getByText(`${host} invited you`)).toBeVisible();
  },
);

Then('the host sees {string} without reloading', async ({ page }, name: string) => {
  await expect((await openGuestList(page)).getByText(name)).toBeVisible({ timeout: POLL_BUDGET });
});
Then("their events don't include {string}", async ({ page }, title: string) => {
  await page.reload();
  await expect(page.getByText('Who’s coming over?')).toBeVisible();
  await expect(page.getByText(title)).toHaveCount(0);
});
Then(
  'their events list {string} under {string}',
  async ({ page }, title: string, section: string) => {
    await page.goto('/');
    const run = page.locator('.event-links', { has: page.getByRole('heading', { name: section }) });
    await expect(run.getByText(title)).toBeVisible({ timeout: POLL_BUDGET });
  },
);
Then("the event page says it's over and offers no invite", async ({ page, world }) => {
  await page.goto(`/events/${world.slug}`);
  await expect(page.getByText('This event has ended', { exact: true })).toBeVisible({
    timeout: POLL_BUDGET,
  });
  await expect(page.getByText('Share Invite Link')).toHaveCount(0);
  await expect(page.getByText('Cancel event')).toHaveCount(0);
});

When(
  'they leave {string} and a link to {string} for after the party',
  async ({ page }, note: string, link: string) => {
    await page.getByLabel('A note for everyone').fill(note);
    await page.getByLabel('A link (photos, a recap…)').fill(link);
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('button', { name: 'Save' })).toBeDisabled();
  },
);
Then(
  'the invite shows {string} with a link {string} to {string}',
  async ({ page, world }, note: string, label: string, href: string) => {
    await page.goto(`/e/${world.slug}`);
    await expect(page.getByText(note)).toBeVisible();
    await expect(page.getByRole('link', { name: label })).toHaveAttribute('href', href);
    await expect(page.getByText('Going', { exact: true })).toHaveCount(0);
  },
);

When('they make the next one', async ({ page, world }) => {
  world.first = world.slug;
  await shown(page).getByText('More actions').click();
  await page.getByText('Repeat this event').click();
  await expect(shown(page).getByText('The next one', { exact: true })).toBeVisible();
  await page.locator('form').getByText('Create event').click();
  const link = shown(page).getByRole('link', { name: 'view as guest' });
  await expect(link).toBeVisible();
  world.slug = (await link.getAttribute('href'))?.split('/e/')[1] ?? '';
});
Then('the new invite is its own link, four weeks after the first', async ({ request, world }) => {
  expect(world.slug).not.toBe(world.first);
  const startOf = async (slug: string) =>
    Date.parse((await (await request.get(`/api/invites/${slug}`)).json()).invite.startsAt);
  expect((await startOf(world.slug)) - (await startOf(world.first))).toBe(28 * 24 * 3_600_000);
});

When('Claude asks to connect and the host allows it', async ({ page, world }) => {
  world.claude = await connectClaude(page);
});
When(
  'Claude creates {string} at {string}',
  async ({ request, world }, title: string, place: string) => {
    const year = new Date().getFullYear() + 1;
    const event = { title, place, starts_at: `${year}-06-05T19:00`, time_zone: 'America/Detroit' };
    const answer = await (await callTool(request, world.claude, 'create_event', event)).text();
    world.slug = /\/e\/([a-z0-9]{12})/.exec(answer)?.[1] ?? '';
    expect(world.slug).not.toBe('');
  },
);
When('the host disconnects Claude in Settings', async ({ page }) => {
  await page.goto('/settings');
  await page.getByText('Disconnect Claude').click();
  await page.locator('ion-alert').getByText('Disconnect', { exact: true }).click();
  await expect(page.getByText('Disconnect Claude')).toHaveCount(0);
});
Then('Claude can no longer reach their events', async ({ request, world }) => {
  expect((await callTool(request, world.claude, 'list_events', {})).status()).toBe(401);
});

/** One address, its own: the limit is per caller, and the other scenarios share "local". */
const HAMMER = { 'x-forwarded-for': '203.0.113.9' };
When('someone asks for tokens again and again', async ({ request, world }) => {
  // A minute may turn over part-way and start the count again, so two minutes' worth is certain.
  world.tries = [];
  for (let i = 0; i < 2 * OAUTH_PER_MINUTE + 1 && !world.tries.includes(429); i += 1)
    world.tries.push(
      (
        await request.post('/oauth/token', {
          headers: HAMMER,
          form: { grant_type: 'refresh_token', refresh_token: 'nope', client_id: 'x' },
        })
      ).status(),
    );
});
Then(
  "they are told to slow down within a minute's worth of tries, and never before",
  async ({ request, world }) => {
    const first = world.tries.indexOf(429);
    expect(first).toBeGreaterThanOrEqual(OAUTH_PER_MINUTE);
    expect(world.tries.slice(0, first)).toEqual(Array(first).fill(400));
    // And registering is behind the same count.
    const register = await request.post('/oauth/register', {
      headers: HAMMER,
      data: { redirect_uris: ['https://claude.ai/api/mcp/auth_callback'] },
    });
    expect(register.status()).toBe(429);
  },
);
