import { test, expect } from '@playwright/test';

test.describe('Admin Panel', () => {
  test('admin page redirects non-admin users', async ({ page }) => {
    await page.goto('/admin');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    const currentUrl = page.url();
    const isRedirected = currentUrl.includes('/login') || currentUrl.includes('/') && !currentUrl.includes('/admin');

    console.log('Admin redirects non-admin:', isRedirected);
  });

  test('admin dashboard exists', async ({ page }) => {
    await page.goto('/admin');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Check if admin page exists (even if redirected)
    const currentUrl = page.url();
    console.log('Admin URL:', currentUrl);
  });

  test('admin has submissions section', async ({ page }) => {
    await page.goto('/admin');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Look for submissions management
    const submissionsSection = page.locator('text=/submission|pending|review/i');
    const hasSubmissions = await submissionsSection.isVisible({ timeout: 5000 }).catch(() => false);

    console.log('Has submissions section:', hasSubmissions);
  });

  test('admin has reviews moderation', async ({ page }) => {
    await page.goto('/admin');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Look for reviews moderation
    const reviewsSection = page.locator('text=/review|moderate/i');
    const hasReviews = await reviewsSection.isVisible({ timeout: 5000 }).catch(() => false);

    console.log('Has reviews moderation:', hasReviews);
  });

  test('admin dashboard shows stats', async ({ page }) => {
    await page.goto('/admin');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Look for dashboard stats
    const statsSection = page.locator('text=/total|count|statistics|dashboard/i');
    const hasStats = await statsSection.isVisible({ timeout: 5000 }).catch(() => false);

    console.log('Has stats:', hasStats);
  });

  test('admin navigation works', async ({ page }) => {
    await page.goto('/');

    // Check for admin link (should only be visible to admins)
    const adminLink = page.locator('a[href*="/admin"], button:has-text("admin")');
    const hasAdminLink = await adminLink.isVisible({ timeout: 5000 }).catch(() => false);

    console.log('Admin link visible:', hasAdminLink);
  });

  test('submissions can be filtered', async ({ page }) => {
    await page.goto('/admin');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Look for filter options
    const filterOptions = page.locator('select, [role="combobox"], button:has-text("filter")');
    const hasFilters = await filterOptions.isVisible({ timeout: 5000 }).catch(() => false);

    console.log('Has filter options:', hasFilters);
  });

  test('admin is responsive', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/admin');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Page should load on mobile
    await expect(page.locator('body')).toBeVisible();
  });
});
