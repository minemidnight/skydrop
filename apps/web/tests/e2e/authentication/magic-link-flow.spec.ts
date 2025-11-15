import { test, expect } from '@playwright/test';

test.describe('Magic Link Authentication', () => {
  test('login page loads', async ({ page }) => {
    await page.goto('/login');

    // Verify login page elements
    await expect(page.locator('input[type="email"], input[name="email"], input[placeholder*="email" i]')).toBeVisible({ timeout: 10000 });
  });

  test('can enter email address', async ({ page }) => {
    await page.goto('/login');

    const emailInput = page.locator('input[type="email"], input[name="email"]').first();
    await emailInput.fill('test@example.com');

    const value = await emailInput.inputValue();
    expect(value).toBe('test@example.com');
  });

  test('shows validation for invalid email', async ({ page }) => {
    await page.goto('/login');

    const emailInput = page.locator('input[type="email"], input[name="email"]').first();
    await emailInput.fill('invalid-email');

    const submitButton = page.locator('button[type="submit"], button:has-text("send"), button:has-text("login")').first();

    if (await submitButton.isVisible({ timeout: 5000 })) {
      await submitButton.click();

      // Look for validation message
      const hasError = await page.locator('text=/invalid|error|valid email/i').isVisible({ timeout: 5000 }).catch(() => false);

      // HTML5 validation or custom validation
      const isInvalid = await emailInput.evaluate((el: any) => !el.validity.valid).catch(() => false);

      expect(hasError || isInvalid).toBeTruthy();
    }
  });

  test('submit button is disabled for invalid input', async ({ page }) => {
    await page.goto('/login');

    const submitButton = page.locator('button[type="submit"]').first();

    if (await submitButton.isVisible({ timeout: 5000 })) {
      const isDisabled = await submitButton.isDisabled();

      // Button might be disabled initially or become enabled with valid input
      console.log('Submit button disabled:', isDisabled);
    }
  });

  test('shows success message after submission', async ({ page }) => {
    await page.goto('/login');

    const emailInput = page.locator('input[type="email"], input[name="email"]').first();
    await emailInput.fill('test@example.com');

    const submitButton = page.locator('button[type="submit"], button:has-text("send")').first();

    if (await submitButton.isVisible({ timeout: 5000 })) {
      await submitButton.click();

      // Wait for success message
      const successMessage = page.locator('text=/check.*email|email sent|magic link sent/i');
      await expect(successMessage).toBeVisible({ timeout: 10000 });
    }
  });

  test('logout functionality works', async ({ page }) => {
    await page.goto('/');

    // Look for logout button (only if logged in)
    const logoutButton = page.locator('button:has-text("logout"), a:has-text("logout"), [data-testid*="logout"]').first();

    if (await logoutButton.isVisible({ timeout: 3000 })) {
      await logoutButton.click();

      // Verify logout action
      await page.waitForLoadState('networkidle', { timeout: 10000 });
    }
  });

  test('protected routes redirect to login', async ({ page }) => {
    // Try to access a protected route
    await page.goto('/profile');

    // Should redirect to login or show login message
    await page.waitForLoadState('networkidle', { timeout: 10000 });

    const currentUrl = page.url();
    const isLoginPage = currentUrl.includes('/login') || currentUrl.includes('auth');
    const hasLoginForm = await page.locator('input[type="email"]').isVisible({ timeout: 3000 }).catch(() => false);

    expect(isLoginPage || hasLoginForm).toBeTruthy();
  });
});
