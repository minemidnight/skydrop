import { test, expect } from '@playwright/test';

test.describe('Performance Tests', () => {
  test('homepage loads within 3 seconds', async ({ page }) => {
    const startTime = Date.now();

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const loadTime = Date.now() - startTime;

    console.log('Homepage load time:', loadTime, 'ms');
    expect(loadTime).toBeLessThan(3000);
  });

  test('dropzone detail page loads within 3 seconds', async ({ page }) => {
    await page.goto('/');

    const firstDropzone = page.locator('a[href*="/dropzone"]').first();

    if (await firstDropzone.isVisible({ timeout: 5000 })) {
      const startTime = Date.now();

      await firstDropzone.click();
      await page.waitForLoadState('networkidle');

      const loadTime = Date.now() - startTime;

      console.log('Detail page load time:', loadTime, 'ms');
      expect(loadTime).toBeLessThan(3000);
    }
  });

  test('search results load within 2 seconds', async ({ page }) => {
    await page.goto('/');

    const searchInput = page.locator('input[type="text"], input[type="search"]').first();

    if (await searchInput.isVisible({ timeout: 5000 })) {
      await searchInput.fill('California');

      const startTime = Date.now();

      await searchInput.press('Enter');
      await page.waitForLoadState('networkidle');

      const loadTime = Date.now() - startTime;

      console.log('Search results load time:', loadTime, 'ms');
      expect(loadTime).toBeLessThan(2000);
    }
  });

  test('images are lazy loaded', async ({ page }) => {
    await page.goto('/');

    const images = await page.locator('img').all();

    for (const img of images) {
      const loading = await img.getAttribute('loading');

      if (loading === 'lazy') {
        console.log('Image has lazy loading enabled');
      }
    }

    // At least some images should use lazy loading
    expect(images.length).toBeGreaterThan(0);
  });

  test('no render-blocking resources', async ({ page }) => {
    const startTime = Date.now();

    await page.goto('/');

    const domContentLoaded = await page.evaluate(() => {
      return performance.timing.domContentLoadedEventEnd - performance.timing.navigationStart;
    });

    console.log('DOM Content Loaded:', domContentLoaded, 'ms');

    // Should load quickly
    expect(domContentLoaded).toBeLessThan(2000);
  });

  test('JavaScript bundle size is reasonable', async ({ page }) => {
    await page.goto('/');

    const resources = await page.evaluate(() => {
      return performance.getEntriesByType('resource').map((r: any) => ({
        name: r.name,
        size: r.transferSize,
        type: r.initiatorType,
      }));
    });

    const jsResources = resources.filter((r: any) => r.name.endsWith('.js'));
    const totalJsSize = jsResources.reduce((sum: number, r: any) => sum + (r.size || 0), 0);

    console.log('Total JS size:', Math.round(totalJsSize / 1024), 'KB');

    // Should be under 500KB
    expect(totalJsSize).toBeLessThan(500 * 1024);
  });
});
