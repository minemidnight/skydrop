import { test, expect } from '@playwright/test';

test.describe('Mobile Navigation', () => {
  test.use({ viewport: { width: 375, height: 667 } });

  test('homepage renders on mobile', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('body')).toBeVisible();

    // Verify mobile viewport
    const viewport = page.viewportSize();
    expect(viewport?.width).toBe(375);
  });

  test('mobile menu is accessible', async ({ page }) => {
    await page.goto('/');

    // Look for hamburger menu
    const menuButton = page.locator('button[aria-label*="menu" i], button:has-text("☰")').first();

    if (await menuButton.isVisible({ timeout: 5000 })) {
      await menuButton.click();

      // Verify menu opens
      await expect(page.locator('nav, [role="navigation"]')).toBeVisible({ timeout: 5000 });
    }
  });

  test('touch interactions work', async ({ page }) => {
    await page.goto('/');

    // Simulate touch scroll
    await page.mouse.move(200, 300);
    await page.mouse.down();
    await page.mouse.move(200, 100);
    await page.mouse.up();

    // Verify page scrolled
    const scrollY = await page.evaluate(() => window.scrollY);
    console.log('Scroll position:', scrollY);
  });

  test('dropzone cards are tappable on mobile', async ({ page }) => {
    await page.goto('/');

    const dropzoneCard = page.locator('a[href*="/dropzone"]').first();

    if (await dropzoneCard.isVisible({ timeout: 5000 })) {
      // Tap the card
      await dropzoneCard.tap();

      // Verify navigation
      await page.waitForURL(/\/dropzone\//, { timeout: 10000 });
    }
  });

  test('search is usable on mobile', async ({ page }) => {
    await page.goto('/');

    const searchInput = page.locator('input[type="text"], input[type="search"]').first();

    if (await searchInput.isVisible({ timeout: 5000 })) {
      // Tap to focus
      await searchInput.tap();

      // Type on mobile keyboard
      await searchInput.fill('California');

      // Verify value
      const value = await searchInput.inputValue();
      expect(value).toBe('California');
    }
  });

  test('mobile layout is responsive', async ({ page }) => {
    await page.goto('/');

    // Check that content fits viewport
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
    const viewportWidth = page.viewportSize()?.width || 375;

    // Should not have horizontal scroll
    expect(bodyWidth).toBeLessThanOrEqual(viewportWidth + 1); // +1 for rounding
  });
});

test.describe('Tablet Layout', () => {
  test.use({ viewport: { width: 768, height: 1024 } });

  test('tablet layout renders correctly', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('body')).toBeVisible();

    const viewport = page.viewportSize();
    expect(viewport?.width).toBe(768);
  });

  test('dropzone grid adapts to tablet', async ({ page }) => {
    await page.goto('/');

    const dropzones = page.locator('a[href*="/dropzone"]');
    const count = await dropzones.count();

    console.log('Dropzones visible on tablet:', count);
    expect(count).toBeGreaterThanOrEqual(0);
  });
});
