import { test, expect } from '@playwright/test';
import { createTestHelpers, TestHelpers } from './utils/test-helpers';

let helpers: TestHelpers;

test.beforeEach(({ page }) => {
  helpers = createTestHelpers(page);
});

test.describe('Comprehensive User Journeys', () => {
  test('Full search, filter, and view details journey', async ({ page }) => {
    await page.goto('/');

    // 1. Search for a dropzone
    await page.fill('input[placeholder*="Name, city, region"]', 'Skydive');
    await page.getByRole('button', { name: 'Apply' }).click();
    await helpers.waitForLoadingComplete();
    await expect(page).toHaveURL(/q=Skydive/);

    // 2. Apply a filter
    await page.getByLabel('AFF Program').check();
    await helpers.waitForLoadingComplete();
    await expect(page).toHaveURL(/hasAff=true/);

    // 3. View details of the first result
    await page.locator('a[href*="/dropzone/"]').first().click();
    await helpers.waitForLoadingComplete();
    await expect(page).toHaveURL(/\/dropzone\//);
    await expect(
      page.getByRole('heading', { level: 1, name: /skydive/i })
    ).toBeVisible();
  });

  test('Save a dropzone and view it in profile', async ({ page }) => {
    // 1. Log in as a standard user
    await helpers.login({ role: 'USER' });
    await page.goto('/');
    await helpers.waitForLoadingComplete();

    // 2. Save the first dropzone in the list
    const firstSaveButton = page.locator('[data-testid="save-button"]').first();
    await firstSaveButton.click();
    await expect(firstSaveButton.locator('svg')).toHaveClass(/fill-current/);

    // 3. Navigate to profile and verify the saved dropzone
    await page.goto('/profile/saved');
    await helpers.waitForLoadingComplete();
    await expect(
      page.getByRole('heading', { name: 'My Saved Dropzones' })
    ).toBeVisible();
    await expect(page.locator('[data-testid^="dropzone-card-"]')).toHaveCount(
      1
    );
  });

  test('Geolocation-based search journey', async ({ page, context }) => {
    // Grant geolocation permission and set location to NYC
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 40.7128, longitude: -74.006 });

    await page.goto('/');
    await helpers.waitForLoadingComplete();

    // Use a specific button if available for location search
    const locationButton = page.getByRole('button', { name: /near me/i });
    if (await locationButton.isVisible()) {
      await locationButton.click();
      await helpers.waitForLoadingComplete();
    }

    // Verify that the URL contains lat/lon parameters
    await expect(page).toHaveURL(/lat=40.7128&lon=-74.006/);
  });
});
