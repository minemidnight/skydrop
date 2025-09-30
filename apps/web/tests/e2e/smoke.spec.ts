import { expect, test } from '@playwright/test';

import {
  DROPZONE_FIXTURES,
  MAGIC_LINK_LOG_MESSAGE,
  NEW_SUBMISSION_FIXTURE,
  SEEDED_DROPZONE_COUNT,
  SMOKE_USER_EMAIL,
} from './utils/fixtures';
import { waitForMagicLink } from './utils/magic-link';

test.describe.configure({ mode: 'serial' });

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
    logMessage: MAGIC_LINK_LOG_MESSAGE,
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
  await expect(
    page.getByRole('heading', { name: new RegExp(`Found ${SEEDED_DROPZONE_COUNT} dropzones`, 'i') }),
  ).toBeVisible();

  const [primaryDropzone] = DROPZONE_FIXTURES;
  if (!primaryDropzone) {
    throw new Error('Expected at least one seeded dropzone for the smoke suite.');
  }

  await page.getByRole('link', { name: primaryDropzone.name }).first().click();
  await page.waitForURL('**/dropzone/**');

  await expect(page.getByRole('heading', { name: primaryDropzone.name })).toBeVisible();
  await expect(page.getByText('AFF Program')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Visit Website' })).toHaveAttribute(
    'href',
    primaryDropzone.website,
  );
});

test('guest can submit a dropzone suggestion', async ({ page }) => {
  await page.goto('/submit');

  await page.getByLabel('Dropzone Name *').fill(NEW_SUBMISSION_FIXTURE.name);
  await page.getByLabel('Country *').fill(NEW_SUBMISSION_FIXTURE.country);
  if (NEW_SUBMISSION_FIXTURE.city) {
    await page.getByLabel('City').fill(NEW_SUBMISSION_FIXTURE.city);
  }
  if (NEW_SUBMISSION_FIXTURE.description) {
    await page.getByLabel('Description').fill(NEW_SUBMISSION_FIXTURE.description);
  }
  if (NEW_SUBMISSION_FIXTURE.website) {
    await page.getByLabel('Website').fill(NEW_SUBMISSION_FIXTURE.website);
  }
  await page.getByLabel('Your Email *').fill(NEW_SUBMISSION_FIXTURE.submitterEmail);

  await page.getByRole('button', { name: /Submit Dropzone/i }).click();

  await expect(page.getByRole('heading', { name: 'Submission Received!' })).toBeVisible();
  await expect(
    page.getByText('Thank you. Our team will review the information and add it to the directory shortly.'),
  ).toBeVisible();
});
