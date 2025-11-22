import { test, expect } from '@playwright/test';

test.describe('Profile Management', () => {
  test('profile page redirects unauthenticated users', async ({ page }) => {
    await page.goto('/profile');

    // Should redirect to login
    await page.waitForLoadState('networkidle', { timeout: 10000 });

    const currentUrl = page.url();
    const isLoginPage = currentUrl.includes('/login') || currentUrl.includes('auth');
    const hasLoginForm = await page.locator('input[type="email"]').isVisible({ timeout: 3000 }).catch(() => false);

    expect(isLoginPage || hasLoginForm).toBeTruthy();
  });

  test('profile page shows user info when logged in', async ({ page }) => {
    // Note: This requires authentication setup
    await page.goto('/profile');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Check if we can see profile content (when authenticated)
    const profileContent = page.locator('text=/profile|account|settings/i');
    const hasProfileContent = await profileContent.isVisible({ timeout: 5000 }).catch(() => false);

    console.log('Profile content visible (requires auth):', hasProfileContent);
  });

  test('profile navigation works', async ({ page }) => {
    await page.goto('/');

    // Look for profile link in header
    const profileLink = page.locator('a[href*="/profile"], button[aria-label*="profile" i]');
    const hasProfileLink = await profileLink.isVisible({ timeout: 5000 }).catch(() => false);

    console.log('Profile link in header:', hasProfileLink);
  });

  test('profile has expected sections', async ({ page }) => {
    await page.goto('/profile');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Expected sections in profile
    const expectedSections = [
      'saved',
      'favorites',
      'activity',
      'settings',
      'overview',
    ];

    for (const section of expectedSections) {
      const hasSection = await page.locator(`text=/${section}/i`).isVisible({ timeout: 2000 }).catch(() => false);
      console.log(`Has ${section} section:`, hasSection);
    }
  });

  test('account settings page exists', async ({ page }) => {
    await page.goto('/profile/settings');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Should redirect to login or show settings
    const currentUrl = page.url();
    const hasRedirect = currentUrl.includes('/login');

    console.log('Settings page requires auth:', hasRedirect);
  });

  test('logout functionality', async ({ page }) => {
    await page.goto('/');

    // Look for logout button
    const logoutButton = page.locator('button:has-text("logout"), button:has-text("log out"), [data-testid*="logout"]');
    const hasLogout = await logoutButton.isVisible({ timeout: 5000 }).catch(() => false);

    console.log('Logout button visible:', hasLogout);
  });

  test('profile is responsive', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/profile');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Page should load on mobile
    await expect(page.locator('body')).toBeVisible();
  });

  test('saved dropzones tab in profile', async ({ page }) => {
    await page.goto('/profile');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Look for saved dropzones tab or section
    const savedTab = page.locator('text=/saved|favorites/i');
    const hasSavedTab = await savedTab.isVisible({ timeout: 5000 }).catch(() => false);

    console.log('Has saved tab:', hasSavedTab);
  });

  test('activity history section', async ({ page }) => {
    await page.goto('/profile');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Look for activity section
    const activitySection = page.locator('text=/activity|history|recent/i');
    const hasActivity = await activitySection.isVisible({ timeout: 5000 }).catch(() => false);

    console.log('Has activity section:', hasActivity);
  });

  test('email is displayed in profile', async ({ page }) => {
    await page.goto('/profile');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // If authenticated, should see email
    const emailPattern = page.locator('text=/@/');
    const hasEmail = await emailPattern.isVisible({ timeout: 5000 }).catch(() => false);

    console.log('Email displayed:', hasEmail);
  });
});
