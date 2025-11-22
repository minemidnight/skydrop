import { test, expect } from '@playwright/test';

test.describe('Visual Regression Tests', () => {
  test.describe('Desktop Screenshots', () => {
    test.use({ viewport: { width: 1280, height: 800 } });

    test('homepage visual', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle', { timeout: 10000 });

      // Wait for any animations to complete
      await page.waitForTimeout(500);

      await expect(page).toHaveScreenshot('homepage-desktop.png', {
        fullPage: true,
        maxDiffPixels: 100,
      });
    });

    test('login page visual', async ({ page }) => {
      await page.goto('/login');
      await page.waitForLoadState('networkidle', { timeout: 10000 });

      await expect(page).toHaveScreenshot('login-desktop.png', {
        maxDiffPixels: 50,
      });
    });

    test('submit page visual', async ({ page }) => {
      await page.goto('/submit');
      await page.waitForLoadState('networkidle', { timeout: 10000 });

      await expect(page).toHaveScreenshot('submit-desktop.png', {
        maxDiffPixels: 50,
      });
    });

    test('dropzone detail visual', async ({ page }) => {
      await page.goto('/');

      const firstDropzone = page.locator('a[href*="/dropzone"]').first();

      if (await firstDropzone.isVisible({ timeout: 5000 })) {
        await firstDropzone.click();
        await page.waitForURL(/\/dropzone\//, { timeout: 10000 });
        await page.waitForLoadState('networkidle', { timeout: 10000 });

        await expect(page).toHaveScreenshot('dropzone-detail-desktop.png', {
          fullPage: true,
          maxDiffPixels: 100,
        });
      }
    });

    test('country page visual', async ({ page }) => {
      await page.goto('/country/united-states');
      await page.waitForLoadState('networkidle', { timeout: 10000 });

      await expect(page).toHaveScreenshot('country-page-desktop.png', {
        fullPage: true,
        maxDiffPixels: 100,
      });
    });
  });

  test.describe('Mobile Screenshots', () => {
    test.use({ viewport: { width: 375, height: 667 } });

    test('homepage mobile visual', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle', { timeout: 10000 });

      await expect(page).toHaveScreenshot('homepage-mobile.png', {
        fullPage: true,
        maxDiffPixels: 100,
      });
    });

    test('login page mobile visual', async ({ page }) => {
      await page.goto('/login');
      await page.waitForLoadState('networkidle', { timeout: 10000 });

      await expect(page).toHaveScreenshot('login-mobile.png', {
        maxDiffPixels: 50,
      });
    });

    test('submit page mobile visual', async ({ page }) => {
      await page.goto('/submit');
      await page.waitForLoadState('networkidle', { timeout: 10000 });

      await expect(page).toHaveScreenshot('submit-mobile.png', {
        maxDiffPixels: 50,
      });
    });

    test('dropzone detail mobile visual', async ({ page }) => {
      await page.goto('/');

      const firstDropzone = page.locator('a[href*="/dropzone"]').first();

      if (await firstDropzone.isVisible({ timeout: 5000 })) {
        await firstDropzone.click();
        await page.waitForURL(/\/dropzone\//, { timeout: 10000 });
        await page.waitForLoadState('networkidle', { timeout: 10000 });

        await expect(page).toHaveScreenshot('dropzone-detail-mobile.png', {
          fullPage: true,
          maxDiffPixels: 100,
        });
      }
    });
  });

  test.describe('Tablet Screenshots', () => {
    test.use({ viewport: { width: 768, height: 1024 } });

    test('homepage tablet visual', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle', { timeout: 10000 });

      await expect(page).toHaveScreenshot('homepage-tablet.png', {
        fullPage: true,
        maxDiffPixels: 100,
      });
    });
  });

  test.describe('Component Screenshots', () => {
    test('search filters component', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle', { timeout: 10000 });

      const searchFilters = page.locator('[role="search"]').first();

      if (await searchFilters.isVisible({ timeout: 5000 })) {
        await expect(searchFilters).toHaveScreenshot('search-filters.png', {
          maxDiffPixels: 50,
        });
      }
    });

    test('dropzone card component', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle', { timeout: 10000 });

      const card = page.locator('[class*="card"], [data-testid*="dropzone-card"]').first();

      if (await card.isVisible({ timeout: 5000 })) {
        await expect(card).toHaveScreenshot('dropzone-card.png', {
          maxDiffPixels: 50,
        });
      }
    });

    test('header component', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle', { timeout: 10000 });

      const header = page.locator('header').first();

      if (await header.isVisible({ timeout: 5000 })) {
        await expect(header).toHaveScreenshot('header.png', {
          maxDiffPixels: 50,
        });
      }
    });
  });

  test.describe('Interactive State Screenshots', () => {
    test('search with filters active', async ({ page }) => {
      await page.goto('/?q=California&hasAff=true');
      await page.waitForLoadState('networkidle', { timeout: 10000 });

      await expect(page).toHaveScreenshot('homepage-with-filters.png', {
        maxDiffPixels: 100,
      });
    });

    test('hover state on card', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle', { timeout: 10000 });

      const card = page.locator('a[href*="/dropzone"]').first();

      if (await card.isVisible({ timeout: 5000 })) {
        await card.hover();
        await page.waitForTimeout(300); // Wait for hover animation

        await expect(card).toHaveScreenshot('card-hover-state.png', {
          maxDiffPixels: 50,
        });
      }
    });
  });
});
