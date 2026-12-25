import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { CODE } from '../fake/authApi';
import { newEmail, PASSWORD } from '../support/backend';
import { test } from '../support/fixtures';

const { Given, When, Then } = createBdd(test);

Given('a new host signs up as {string}', async ({ page }, name: string) => {
  await page.goto('/');
  await page.getByLabel('Your name').fill(name);
  await page.getByLabel('Email').fill(newEmail());
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByText('Create account').click();
  await page.getByLabel('Code').fill(CODE);
  await page.getByText('Confirm', { exact: true }).click();
  await expect(page.getByText('Who’s coming over?')).toBeVisible();
});

When(
  'they create {string} at {string} with the {string} look',
  async ({ page, world }, title: string, place: string, look: string) => {
    await page.getByText('Create an event').click();
    await page.getByLabel('Event name').fill(title);
    await page.getByLabel('Place (optional)').fill(place);
    await page.getByText(look, { exact: true }).click();
    await page.locator('form').getByText('Create event').click();
    const link = page.locator('ion-button', { hasText: 'See it as a guest' });
    await expect(link).toBeVisible();
    world.slug = (await link.getAttribute('href'))?.split('/e/')[1] ?? '';
  },
);

When(
  'a guest named {string} replies {string} with a party of {int}',
  async ({ page, world }, name: string, status: string, partySize: number) => {
    const response = await page.request.post(`/api/invites/${world.slug}/rsvp`, {
      headers: { 'x-guest-token': 'e2e-guest-'.padEnd(64, '0') },
      data: { name, status, partySize, note: '' },
    });
    expect(response.ok()).toBe(true);
  },
);

Then(
  'the event page shows {string} and {string}',
  async ({ page }, title: string, replies: string) => {
    await expect(page.locator('.event-page').getByText(title)).toBeVisible();
    await expect(page.getByText(replies)).toBeVisible();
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
  await expect(page.getByText(name)).toBeVisible({ timeout: 20_000 });
});
Then("their events don't include {string}", async ({ page }, title: string) => {
  await page.reload();
  await expect(page.getByText('Who’s coming over?')).toBeVisible();
  await expect(page.getByText(title)).toHaveCount(0);
});
