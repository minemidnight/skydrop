import { test, expect } from '@playwright/test';

test.describe('First-Time Visitor Journey', () => {
  test('complete discovery journey', async ({ page }) => {
    // Step 1: Land on homepage
    await page.goto('/');
    await expect(page.locator('body')).toBeVisible();

    // Step 2: Browse dropzones
    const dropzoneLinks = page.locator('a[href*="/dropzone"]');
    const count = await dropzoneLinks.count();

    if (count > 0) {
      // Step 3: Click on a dropzone
      await dropzoneLinks.first().click();
      await page.waitForURL(/\/dropzone\//, { timeout: 10000 });

      // Step 4: View details
      await expect(page.locator('h1, h2')).toBeVisible({ timeout: 10000 });

      // Step 5: Try to save (guest mode)
      const saveButton = page.locator('button[aria-label*="save" i]').first();
      if (await saveButton.isVisible({ timeout: 3000 })) {
        await saveButton.click();
        await page.waitForTimeout(500);
      }

      // Step 6: Navigate back
      await page.goBack();
      await page.waitForLoadState('networkidle');

      // Step 7: Try search
      const searchInput = page.locator('input[type="text"], input[type="search"]').first();
      if (await searchInput.isVisible({ timeout: 3000 })) {
        await searchInput.fill('California');
        await searchInput.press('Enter');
        await page.waitForLoadState('networkidle');
      }
    }
  });

  test('navigation through country pages', async ({ page }) => {
    await page.goto('/country/United%20States');
    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Verify country page
    await expect(page.locator('body')).toContainText(/United States|USA/i);

    // Look for region links
    const regionLinks = page.locator('a[href*="/country/United%20States/"]');
    const count = await regionLinks.count();

    if (count > 0) {
      // Click first region
      await regionLinks.first().click();
      await page.waitForLoadState('networkidle');
    }
  });

  test('explore without signing up', async ({ page }) => {
    await page.goto('/');

    // Browse multiple dropzones
    const dropzoneLinks = page.locator('a[href*="/dropzone"]');
    const count = await dropzoneLinks.count();

    if (count >= 3) {
      // View first dropzone
      await dropzoneLinks.nth(0).click();
      await page.waitForURL(/\/dropzone\//);
      await page.goBack();

      // View second dropzone
      await dropzoneLinks.nth(1).click();
      await page.waitForURL(/\/dropzone\//);
      await page.goBack();

      // View third dropzone
      await dropzoneLinks.nth(2).click();
      await page.waitForURL(/\/dropzone\//);
    }

    // Verify guest can explore without account
    const isStillGuest = !page.url().includes('/login');
    expect(isStillGuest).toBeTruthy();
  });
});
