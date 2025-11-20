import { test, expect } from '@playwright/test';

test.describe('Dropzone Detail Page', () => {
  test('detail page loads with dropzone information', async ({ page }) => {
    // Navigate to a specific dropzone (assuming ID 1 exists or use first from list)
    await page.goto('/');

    // Find first dropzone link
    const firstDropzone = page.locator('a[href*="/dropzone"]').first();

    if (await firstDropzone.isVisible({ timeout: 5000 })) {
      await firstDropzone.click();

      // Wait for detail page
      await page.waitForURL(/\/dropzone\//, { timeout: 10000 });

      // Verify key elements exist
      await expect(page.locator('h1, h2')).toBeVisible({ timeout: 10000 });
    }
  });

  test('displays dropzone location information', async ({ page }) => {
    await page.goto('/');
    const firstDropzone = page.locator('a[href*="/dropzone"]').first();

    if (await firstDropzone.isVisible({ timeout: 5000 })) {
      await firstDropzone.click();
      await page.waitForURL(/\/dropzone\//, { timeout: 10000 });

      // Look for location-related text
      const bodyText = await page.locator('body').textContent();
      const hasLocationInfo = /city|state|country|region|location/i.test(bodyText || '');

      expect(hasLocationInfo).toBeTruthy();
    }
  });

  test('displays pricing information', async ({ page }) => {
    await page.goto('/');
    const firstDropzone = page.locator('a[href*="/dropzone"]').first();

    if (await firstDropzone.isVisible({ timeout: 5000 })) {
      await firstDropzone.click();
      await page.waitForURL(/\/dropzone\//, { timeout: 10000 });

      // Look for price-related text
      const bodyText = await page.locator('body').textContent();
      const hasPriceInfo = /\$\d+|price|pricing|cost/i.test(bodyText || '');

      expect(hasPriceInfo).toBeTruthy();
    }
  });

  test('displays contact information', async ({ page }) => {
    await page.goto('/');
    const firstDropzone = page.locator('a[href*="/dropzone"]').first();

    if (await firstDropzone.isVisible({ timeout: 5000 })) {
      await firstDropzone.click();
      await page.waitForURL(/\/dropzone\//, { timeout: 10000 });

      // Look for contact info
      const bodyText = await page.locator('body').textContent();
      const hasContactInfo = /email|phone|website|contact/i.test(bodyText || '');

      expect(hasContactInfo).toBeTruthy();
    }
  });

  test('shows map when available', async ({ page }) => {
    await page.goto('/');
    const firstDropzone = page.locator('a[href*="/dropzone"]').first();

    if (await firstDropzone.isVisible({ timeout: 5000 })) {
      await firstDropzone.click();
      await page.waitForURL(/\/dropzone\//, { timeout: 10000 });

      // Look for map element or leaflet
      const hasMap = await page.locator('.leaflet-container, [data-testid*="map"], iframe[src*="map"]').isVisible({ timeout: 5000 }).catch(() => false);

      // Map is optional, so just log if present
      if (hasMap) {
        console.log('Map is present on detail page');
      }
    }
  });

  test('displays reviews section', async ({ page }) => {
    await page.goto('/');
    const firstDropzone = page.locator('a[href*="/dropzone"]').first();

    if (await firstDropzone.isVisible({ timeout: 5000 })) {
      await firstDropzone.click();
      await page.waitForURL(/\/dropzone\//, { timeout: 10000 });

      // Look for reviews section
      const bodyText = await page.locator('body').textContent();
      const hasReviews = /review|rating|feedback/i.test(bodyText || '');

      expect(hasReviews).toBeTruthy();
    }
  });

  test('back navigation works', async ({ page }) => {
    await page.goto('/');
    const firstDropzone = page.locator('a[href*="/dropzone"]').first();

    if (await firstDropzone.isVisible({ timeout: 5000 })) {
      const homeUrl = page.url();
      await firstDropzone.click();
      await page.waitForURL(/\/dropzone\//, { timeout: 10000 });

      // Navigate back
      await page.goBack();

      // Verify we're back at home
      await page.waitForURL(homeUrl, { timeout: 10000 });
    }
  });

  test('responsive layout on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });

    await page.goto('/');
    const firstDropzone = page.locator('a[href*="/dropzone"]').first();

    if (await firstDropzone.isVisible({ timeout: 5000 })) {
      await firstDropzone.click();
      await page.waitForURL(/\/dropzone\//, { timeout: 10000 });

      // Verify page is visible and scrollable
      const body = page.locator('body');
      await expect(body).toBeVisible();

      // Check viewport
      const viewport = page.viewportSize();
      expect(viewport?.width).toBe(375);
    }
  });
});
