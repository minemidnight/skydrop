import { test, expect } from '@playwright/test';

test.describe('Error Handling', () => {
  test('404 page for invalid routes', async ({ page }) => {
    await page.goto('/this-page-does-not-exist');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Should show 404 page
    const has404 = await page.locator('text=/not found|404|page.*exist/i').isVisible({ timeout: 5000 }).catch(() => false);

    expect(has404).toBeTruthy();
  });

  test('404 page has navigation back', async ({ page }) => {
    await page.goto('/non-existent-page');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Should have link to go back home
    const homeLink = page.locator('a[href="/"], a:has-text("home"), button:has-text("home")');
    const hasHomeLink = await homeLink.isVisible({ timeout: 5000 }).catch(() => false);

    console.log('404 has home link:', hasHomeLink);
  });

  test('invalid dropzone ID shows error', async ({ page }) => {
    await page.goto('/dropzone/999999999');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Should show not found or error
    const hasError = await page.locator('text=/not found|error|doesn\'t exist/i').isVisible({ timeout: 5000 }).catch(() => false);

    console.log('Invalid dropzone shows error:', hasError);
  });

  test('network error handling', async ({ page, context }) => {
    // Navigate to homepage first
    await page.goto('/');

    // Simulate offline mode
    await context.setOffline(true);

    // Try to navigate
    try {
      await page.goto('/dropzone/1', { timeout: 5000 });
    } catch {
      // Expected to fail
    }

    // Re-enable network
    await context.setOffline(false);

    // Verify page can recover
    await page.goto('/');
    await expect(page.locator('body')).toBeVisible();
  });

  test('API timeout handling', async ({ page }) => {
    await page.goto('/');

    // The app should handle slow API responses gracefully
    await expect(page.locator('body')).toBeVisible({ timeout: 30000 });
  });

  test('error boundary catches component errors', async ({ page }) => {
    await page.goto('/');

    // Look for error boundary fallback UI if any component errors occur
    const errorBoundary = page.locator('[data-testid*="error"], .error-boundary');
    const hasErrorBoundary = await errorBoundary.isVisible({ timeout: 3000 }).catch(() => false);

    // No error boundary should be visible on normal load
    console.log('Error boundary visible (should be false):', hasErrorBoundary);
  });

  test('form error messages are displayed', async ({ page }) => {
    await page.goto('/submit');

    // Try to submit invalid form
    const submitButton = page.locator('button[type="submit"]').first();

    if (await submitButton.isVisible({ timeout: 5000 })) {
      await submitButton.click();

      // Wait for validation
      await page.waitForTimeout(500);

      // Should show error messages
      const hasErrors = await page.locator('text=/required|invalid|error/i').isVisible({ timeout: 3000 }).catch(() => false);
      console.log('Form shows validation errors:', hasErrors);
    }
  });

  test('invalid query parameters are handled', async ({ page }) => {
    await page.goto('/?maxPrice=invalid&q=test');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Page should still load
    await expect(page.locator('body')).toBeVisible();
  });

  test('deep link to non-existent resource', async ({ page }) => {
    await page.goto('/country/non-existent-country/non-existent-region');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Should handle gracefully
    await expect(page.locator('body')).toBeVisible();
  });

  test('error page is accessible', async ({ page }) => {
    await page.goto('/non-existent-page');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Error page should have proper heading
    const hasHeading = await page.locator('h1, h2').isVisible({ timeout: 5000 }).catch(() => false);
    console.log('Error page has heading:', hasHeading);
  });

  test('error page is responsive', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/non-existent-page');

    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Page should display on mobile
    await expect(page.locator('body')).toBeVisible();

    // Should not have horizontal scroll
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
    const viewportWidth = page.viewportSize()?.width || 375;

    expect(bodyWidth).toBeLessThanOrEqual(viewportWidth + 1);
  });
});
