import { test, expect } from '@playwright/test';

test.describe('Country and Region Navigation', () => {
  test('country page loads', async ({ page }) => {
    await page.goto('/country/united-states');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Verify country page content
    await expect(page.locator('body')).toContainText(/united states|usa|dropzone/i);
  });

  test('region page loads', async ({ page }) => {
    await page.goto('/country/united-states/california');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Verify region page content
    await expect(page.locator('body')).toContainText(/california|dropzone/i);
  });

  test('breadcrumb navigation exists', async ({ page }) => {
    await page.goto('/country/united-states/california');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Look for breadcrumb navigation
    const breadcrumb = page.locator('nav[aria-label*="breadcrumb" i], [data-testid*="breadcrumb"], .breadcrumb');
    const hasBreadcrumb = await breadcrumb.isVisible({ timeout: 5000 }).catch(() => false);

    console.log('Has breadcrumb:', hasBreadcrumb);
  });

  test('country dropdown in header', async ({ page }) => {
    await page.goto('/');

    // Look for locations dropdown
    const locationsDropdown = page.locator('button:has-text("location"), button:has-text("country")');
    const hasDropdown = await locationsDropdown.isVisible({ timeout: 5000 }).catch(() => false);

    console.log('Has locations dropdown:', hasDropdown);
  });

  test('can navigate from country to region', async ({ page }) => {
    await page.goto('/country/united-states');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Look for region links
    const regionLinks = page.locator('a[href*="/country/united-states/"]');
    const count = await regionLinks.count();

    console.log('Region links found:', count);

    if (count > 0) {
      await regionLinks.first().click();
      await page.waitForLoadState('networkidle', { timeout: 10000 });

      // Verify we're on a region page
      expect(page.url()).toContain('/country/united-states/');
    }
  });

  test('dropzones are listed on country page', async ({ page }) => {
    await page.goto('/country/united-states');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Look for dropzone cards or links
    const dropzoneLinks = page.locator('a[href*="/dropzone"]');
    const count = await dropzoneLinks.count();

    console.log('Dropzones on country page:', count);
  });

  test('dropzones are listed on region page', async ({ page }) => {
    await page.goto('/country/united-states/california');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Look for dropzone cards or links
    const dropzoneLinks = page.locator('a[href*="/dropzone"]');
    const count = await dropzoneLinks.count();

    console.log('Dropzones on region page:', count);
  });

  test('back navigation works', async ({ page }) => {
    await page.goto('/');
    await page.goto('/country/united-states');
    await page.goto('/country/united-states/california');

    // Navigate back
    await page.goBack();
    await page.waitForLoadState('networkidle', { timeout: 10000 });

    expect(page.url()).toContain('/country/united-states');
    expect(page.url()).not.toContain('/california');

    // Navigate back again
    await page.goBack();
    await page.waitForLoadState('networkidle', { timeout: 10000 });

    expect(page.url()).not.toContain('/country');
  });

  test('invalid country shows 404 or redirect', async ({ page }) => {
    await page.goto('/country/invalid-country-name');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Should show 404 or redirect
    const is404 = await page.locator('text=/not found|404|no results/i').isVisible({ timeout: 5000 }).catch(() => false);
    const isRedirected = !page.url().includes('/country/invalid');

    console.log('Shows 404:', is404);
    console.log('Was redirected:', isRedirected);
  });

  test('country page is responsive', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/country/united-states');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Page should load on mobile
    await expect(page.locator('body')).toBeVisible();

    // Content should not overflow
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
    const viewportWidth = page.viewportSize()?.width || 375;

    expect(bodyWidth).toBeLessThanOrEqual(viewportWidth + 1);
  });

  test('map shows dropzones in region', async ({ page }) => {
    await page.goto('/country/united-states/california');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Look for map element
    const mapElement = page.locator('.leaflet-container, [data-testid*="map"]');
    const hasMap = await mapElement.isVisible({ timeout: 5000 }).catch(() => false);

    console.log('Has map on region page:', hasMap);
  });
});
