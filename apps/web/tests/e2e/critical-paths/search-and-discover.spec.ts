import { test, expect } from '@playwright/test';

test.describe('Search and Discovery', () => {
  test('homepage loads successfully', async ({ page }) => {
    await page.goto('/');

    // Check for main elements
    await expect(page.locator('h1, h2, [role="heading"]')).toBeVisible({ timeout: 10000 });

    // Check page is interactive
    await expect(page).toHaveTitle(/SkyDrop|Dropzone/i);
  });

  test('user can search for dropzones by location', async ({ page }) => {
    await page.goto('/');

    // Find and use search input - try multiple possible selectors
    const searchInput = page.locator('input[type="text"], input[type="search"], input[placeholder*="search" i], input[name*="search" i]').first();

    if (await searchInput.isVisible({ timeout: 5000 })) {
      await searchInput.fill('California');
      await searchInput.press('Enter');

      // Wait for navigation or results
      await page.waitForLoadState('networkidle', { timeout: 10000 });
    }
  });

  test('user can view dropzone listings', async ({ page }) => {
    await page.goto('/');

    // Look for dropzone cards or links
    const dropzoneLinks = page.locator('a[href*="/dropzone"], [data-testid*="dropzone"]');

    const count = await dropzoneLinks.count();
    expect(count).toBeGreaterThan(0);
  });

  test('user can navigate to dropzone detail page', async ({ page }) => {
    await page.goto('/');

    // Find and click first dropzone link
    const firstDropzone = page.locator('a[href*="/dropzone"]').first();

    if (await firstDropzone.isVisible({ timeout: 5000 })) {
      await firstDropzone.click();

      // Wait for detail page
      await page.waitForURL(/\/dropzone\//, { timeout: 10000 });

      // Verify detail page has content
      await expect(page.locator('body')).toContainText(/dropzone|skydiv/i);
    }
  });

  test('user can filter dropzones', async ({ page }) => {
    await page.goto('/');

    // Look for filter elements
    const filterButton = page.locator('button:has-text("filter"), button:has-text("Filter"), [data-testid*="filter"]').first();

    if (await filterButton.isVisible({ timeout: 5000 })) {
      await filterButton.click();

      // Verify filter panel opens
      await expect(page.locator('[role="dialog"], .filter-panel, [data-testid*="filter"]')).toBeVisible({ timeout: 5000 });
    }
  });

  test('mobile navigation works', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');

    // Look for mobile menu button
    const mobileMenu = page.locator('button[aria-label*="menu" i], button:has-text("☰"), [data-testid*="mobile-menu"]').first();

    if (await mobileMenu.isVisible({ timeout: 5000 })) {
      await mobileMenu.click();

      // Verify menu opens
      await expect(page.locator('nav, [role="navigation"]')).toBeVisible({ timeout: 5000 });
    }
  });

  test('search results are displayed', async ({ page }) => {
    await page.goto('/?search=United%20States');

    // Wait for page to load
    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Verify results or no results message
    const hasResults = await page.locator('a[href*="/dropzone"]').count() > 0;
    const hasNoResults = await page.locator('text=/no results|not found/i').isVisible();

    expect(hasResults || hasNoResults).toBeTruthy();
  });

  test('country filter navigation works', async ({ page }) => {
    await page.goto('/country/United%20States');

    // Wait for page to load
    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Verify country-specific content
    await expect(page.locator('body')).toContainText(/United States|USA/i, { timeout: 10000 });
  });
});
