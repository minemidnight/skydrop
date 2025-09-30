import { test, expect } from '@playwright/test';

import { waitForMagicLink } from './utils/magic-link';

test.describe.configure({ mode: 'serial' });

const SMOKE_USER_EMAIL = 'smoke-user@skydrop.test';
const APP_URL = process.env.PLAYWRIGHT_APP_URL ?? 'http://localhost:47200';

function now() {
  return Date.now();
}

test('user can authenticate via magic link and reach profile dashboard', async ({ page }) => {
  const requestStartedAt = now();

  await page.goto('/login');
  await page.getByLabel('Email Address').fill(SMOKE_USER_EMAIL);
  await page.getByRole('button', { name: 'Send Magic Link' }).click();

  await expect(page.getByRole('heading', { name: 'Check Your Email' })).toBeVisible();

  const verificationLink = await waitForMagicLink(SMOKE_USER_EMAIL, {
    startTime: requestStartedAt,
  });

  await page.goto(verificationLink);
  await page.waitForURL(`${APP_URL}/**`);

  await page.goto('/profile');
  await expect(page.getByRole('heading', { name: 'Account Overview' })).toBeVisible();
  await expect(page.getByText(SMOKE_USER_EMAIL, { exact: true })).toBeVisible();
});

test('visitor can discover seeded dropzones and view details', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Find Your Next Jump' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Found 2 dropzones/i })).toBeVisible();

  await page.getByRole('link', { name: 'Aurora Skydiving Center' }).first().click();
  await page.waitForURL('**/dropzone/**');

  await expect(page.getByRole('heading', { name: 'Aurora Skydiving Center' })).toBeVisible();
  await expect(page.getByText('AFF Program')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Visit Website' })).toHaveAttribute(
    'href',
    'https://aurora-skydive.example.com'
  );
});

test('guest can submit a dropzone suggestion', async ({ page }) => {
  await page.goto('/submit');

  const submissionName = `Test Dropzone ${Date.now()}`;

  await page.getByLabel('Dropzone Name *').fill(submissionName);
  await page.getByLabel('Country *').fill('Spain');
  await page.getByLabel('City').fill('Madrid');
  await page.getByLabel('Description').fill('A scenic dropzone used for smoke tests.');
  await page.getByLabel('Website').fill('https://smoke-test-dropzone.example.com');
  await page.getByLabel('Your Email *').fill('submitter+e2e@skydrop.test');

  await page.getByRole('button', { name: /Submit Dropzone/i }).click();

  await expect(page.getByRole('heading', { name: 'Submission Received!' })).toBeVisible();
  await expect(
    page.getByText('Thank you. Our team will review the information and add it to the directory shortly.')
  ).toBeVisible();
});
