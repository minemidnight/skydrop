import { test, expect } from '@playwright/test';
import { createTestHelpers, TestHelpers } from './utils/test-helpers';

let helpers: TestHelpers;

test.beforeEach(({ page }) => {
  helpers = createTestHelpers(page);
});

test.describe('Authentication Flow', () => {
  test('should show login page for unauthenticated users', async ({ page }) => {
    await page.goto('/profile');
    // Should be redirected to the login page
    await expect(page).toHaveURL('/login');
    await expect(
      page.getByRole('heading', { name: 'Sign In / Sign Up' })
    ).toBeVisible();
  });

  test('should allow authenticated users to access protected routes', async ({
    page,
  }) => {
    await helpers.login({ email: 'protected@example.com', role: 'USER' });
    await page.goto('/profile');

    // Should successfully land on the profile page
    await expect(page).toHaveURL('/profile');
    await expect(
      page.getByRole('heading', { name: 'Account Overview' })
    ).toBeVisible();
  });

  test('should allow logout', async ({ page }) => {
    await helpers.login({ email: 'logout@example.com', role: 'USER' });
    await page.goto('/profile');

    // Find and click the logout button
    await page.getByRole('button', { name: /test user/i }).click();
    await page.getByRole('button', { name: /log out/i }).click();

    // Should be redirected to the homepage
    await expect(page).toHaveURL('/');
    await expect(page.getByRole('button', { name: 'Login' })).toBeVisible();

    // Should not be able to access protected routes anymore
    await page.goto('/profile');
    await expect(page).toHaveURL('/login');
  });
});
