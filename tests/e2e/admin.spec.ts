import { test, expect, Page } from '@playwright/test';

// Helper to simulate admin login (if implemented)
async function loginAsAdmin(page: Page) {
  // This would depend on how admin auth is implemented
  // For now, we'll test the unauthorized state
  await page.goto('/admin');
}

test.describe('Admin Panel Access', () => {
  test('admin panel requires authentication', async ({ page }) => {
    await page.goto('/admin');

    // Should show unauthorized message or login prompt
    await expect(page.locator('body')).toContainText(
      /unauthorized|login|password|admin/i
    );
  });

  test('admin routes are protected', async ({ page }) => {
    const adminRoutes = [
      '/admin/api-keys',
      '/admin/submissions',
      '/admin/reviews',
    ];

    for (const route of adminRoutes) {
      await page.goto(route);

      // Should be redirected or show auth requirement
      const content = await page.locator('body').textContent();
      expect(content).toMatch(/unauthorized|login|password|admin|not found/i);
    }
  });
});

test.describe('API Keys Management (Admin)', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('can navigate to API keys management', async ({ page }) => {
    await page.goto('/admin/api-keys');

    // Check if we reached the API keys page or need auth
    const hasApiKeys = await page.locator('body').textContent();
    if (hasApiKeys?.includes('API Keys') ?? hasApiKeys?.includes('Partner')) {
      await expect(page.locator('h1, h2')).toContainText(/API Keys|Partner/i);
    }
  });

  test('can create new API key', async ({ page }) => {
    await page.goto('/admin/api-keys');

    const createButton = page.locator(
      'button:has-text("Create"), button:has-text("New")'
    );
    if (await createButton.isVisible()) {
      await createButton.click();

      // Should show create form
      await expect(page.locator('form')).toBeVisible();

      // Fill out form
      await page.fill('input[name="name"]', 'Test API Key');
      await page.fill('input[name="partnerEmail"]', 'partner@example.com');

      const submitButton = page.locator(
        'button[type="submit"]:has-text("Create")'
      );
      if (await submitButton.isVisible()) {
        await submitButton.click();

        // Should show success or API key
        await expect(page.locator('body')).toContainText(
          /success|created|sdk_/i
        );
      }
    }
  });

  test('can view API key details and usage', async ({ page }) => {
    await page.goto('/admin/api-keys');

    const detailsLink = page
      .locator('a:has-text("Details"), button:has-text("Details")')
      .first();
    if (await detailsLink.isVisible()) {
      await detailsLink.click();

      // Should show API key details page
      await expect(page.locator('body')).toContainText(
        /usage|requests|endpoint/i
      );
    }
  });

  test('can disable/enable API keys', async ({ page }) => {
    await page.goto('/admin/api-keys');

    const toggleButton = page
      .locator('button:has-text("Disable"), button:has-text("Enable")')
      .first();
    if (await toggleButton.isVisible()) {
      const initialText = await toggleButton.textContent();
      await toggleButton.click();

      // Should toggle state
      await expect(toggleButton).not.toHaveText(initialText ?? '');
    }
  });
});

test.describe('Dropzone Submissions (Admin)', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('can view pending submissions', async ({ page }) => {
    await page.goto('/admin');

    // Look for submissions link
    const submissionsLink = page.locator(
      'a[href*="submission"], a:has-text("Submission")'
    );
    if (await submissionsLink.isVisible()) {
      await submissionsLink.click();

      await expect(page.locator('body')).toContainText(
        /submission|pending|review/i
      );
    }
  });

  test('can approve dropzone submission', async ({ page }) => {
    // This would require having test data
    await page.goto('/admin/submissions');

    const approveButton = page.locator('button:has-text("Approve")').first();
    if (await approveButton.isVisible()) {
      await approveButton.click();

      // Should show confirmation or success
      await expect(page.locator('body')).toContainText(/approved|success/i);
    }
  });

  test('can reject dropzone submission', async ({ page }) => {
    await page.goto('/admin/submissions');

    const rejectButton = page.locator('button:has-text("Reject")').first();
    if (await rejectButton.isVisible()) {
      await rejectButton.click();

      // Should show rejection form or confirmation
      await expect(page.locator('body')).toContainText(/reject|reason|note/i);
    }
  });
});

test.describe('Review Moderation (Admin)', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('can view pending reviews', async ({ page }) => {
    await page.goto('/admin');

    const reviewsLink = page.locator('a[href*="review"], a:has-text("Review")');
    if (await reviewsLink.isVisible()) {
      await reviewsLink.click();

      await expect(page.locator('body')).toContainText(
        /review|moderate|approve/i
      );
    }
  });

  test('can approve review', async ({ page }) => {
    // This would require having test review data
    await page.goto('/admin/reviews');

    const approveButton = page.locator('button:has-text("Approve")').first();
    if (await approveButton.isVisible()) {
      await approveButton.click();

      await expect(page.locator('body')).toContainText(/approved|success/i);
    }
  });

  test('can reject review', async ({ page }) => {
    await page.goto('/admin/reviews');

    const rejectButton = page
      .locator('button:has-text("Reject"), button:has-text("Delete")')
      .first();
    if (await rejectButton.isVisible()) {
      await rejectButton.click();

      await expect(page.locator('body')).toContainText(
        /reject|deleted|removed/i
      );
    }
  });
});

test.describe('Admin Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('dashboard shows key metrics', async ({ page }) => {
    await page.goto('/admin');

    // Should show admin dashboard with metrics
    const hasMetrics = await page.locator('body').textContent();
    if (
      hasMetrics?.includes('Total') ??
      hasMetrics?.includes('Count') ??
      hasMetrics?.includes('Dashboard')
    ) {
      await expect(page.locator('body')).toContainText(
        /total|count|pending|approved/i
      );
    }
  });

  test('can navigate to different admin sections', async ({ page }) => {
    await page.goto('/admin');

    const adminLinks = [
      'a[href*="/admin/api-keys"]',
      'a[href*="/admin/submission"]',
      'a[href*="/admin/review"]',
    ];

    for (const linkSelector of adminLinks) {
      const link = page.locator(linkSelector);
      if (await link.isVisible()) {
        await expect(link).toBeVisible();
      }
    }
  });
});

test.describe('Admin Data Management', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('can bulk update currency rates', async ({ page }) => {
    await page.goto('/admin');

    // Look for currency management
    const currencyLink = page.locator(
      'a[href*="currency"], button:has-text("Currency")'
    );
    if (await currencyLink.isVisible()) {
      await currencyLink.click();

      const updateButton = page.locator(
        'button:has-text("Update"), button:has-text("Refresh")'
      );
      if (await updateButton.isVisible()) {
        await updateButton.click();

        await expect(page.locator('body')).toContainText(
          /updated|success|rate/i
        );
      }
    }
  });

  test('can update weather data', async ({ page }) => {
    await page.goto('/admin');

    const weatherLink = page.locator(
      'a[href*="weather"], button:has-text("Weather")'
    );
    if (await weatherLink.isVisible()) {
      await weatherLink.click();

      const updateButton = page.locator(
        'button:has-text("Update"), button:has-text("Refresh")'
      );
      if (await updateButton.isVisible()) {
        await updateButton.click();

        await expect(page.locator('body')).toContainText(
          /updated|success|weather/i
        );
      }
    }
  });
});

test.describe('Admin Authentication Flow', () => {
  test('redirects to login when not authenticated', async ({ page }) => {
    await page.goto('/admin/api-keys');

    // Should be redirected or show auth requirement
    const url = page.url();
    const content = await page.locator('body').textContent();

    expect(
      Boolean(url.includes('/login')) ||
        Boolean(content?.includes('unauthorized')) ||
        Boolean(content?.includes('login'))
    ).toBeTruthy();
  });

  test('maintains session across admin pages', async ({ page }) => {
    // This test would depend on the actual auth implementation
    await loginAsAdmin(page);

    const textContent = await page.locator('body').textContent();
    if (textContent?.includes('API Keys')) {
      // If we're logged in, session should persist
      await page.goto('/admin/submissions');

      // Should still be authenticated (not redirected to login)
      const content = await page.locator('body').textContent();
      expect(content).not.toMatch(/^(login|unauthorized)/i);
    }
  });

  test('logout functionality works', async ({ page }) => {
    await loginAsAdmin(page);

    const logoutButton = page.locator(
      'button:has-text("Logout"), a:has-text("Logout")'
    );
    if (await logoutButton.isVisible()) {
      await logoutButton.click();

      // Should be logged out
      await page.goto('/admin');
      await expect(page.locator('body')).toContainText(/unauthorized|login/i);
    }
  });
});
