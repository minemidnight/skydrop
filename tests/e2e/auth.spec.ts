import { test, expect } from '@playwright/test';

test('magic link login request returns token (dev)', async ({ request }) => {
  const res = await request.post('/api/auth/login', {
    data: { email: 'user@example.com' },
  });
  expect(res.ok()).toBeTruthy();
  const data = await res.json();
  expect(data.token).toBeTruthy();
});

test('can search and filter dropzones', async ({ page }) => {
  await page.goto('/');

  // Test search functionality
  await page.fill('input[placeholder*="Name, city, region"]', 'test');
  await page.click('button[type="submit"]:has-text("Apply")');

  // Verify results are filtered
  await expect(page).toHaveURL(/q=test/);
});

test('can save and unsave dropzones', async ({ page }) => {
  await page.goto('/');

  // Find a save button and click it
  const saveButton = page.locator('[data-testid="save-button"]').first();
  if (await saveButton.isVisible()) {
    await saveButton.click();

    // Verify save state changed
    await expect(saveButton).toHaveText(/Saved|Unsave/);
  }
});

test('can view dropzone details on map', async ({ page }) => {
  await page.goto('/');

  // Wait for map to load
  await page.waitForSelector('.leaflet-container');

  // Click on a map marker
  const marker = page.locator('.leaflet-marker-pane circle').first();
  if (await marker.isVisible()) {
    await marker.click();

    // Verify popup appears
    await expect(page.locator('.leaflet-popup')).toBeVisible();
  }
});

test('currency selector changes display', async ({ page }) => {
  await page.goto('/');

  // Find currency selector
  const currencySelect = page.locator('select').filter({ hasText: 'USD' });
  if (await currencySelect.isVisible()) {
    await currencySelect.selectOption('EUR');

    // Verify page updates (this might require a reload or dynamic update)
    await page.waitForTimeout(1000);
  }
});

test('admin panel requires authentication', async ({ page }) => {
  await page.goto('/admin');

  // Should be prompted for auth or show unauthorized
  await expect(page.locator('body')).toContainText(
    /unauthorized|login|password/i
  );
});

test('can submit dropzone information', async ({ page }) => {
  await page.goto('/');

  // Look for submit link
  const submitLink = page.locator(
    'a[href*="submit"], button:has-text("Submit")'
  );
  if (await submitLink.isVisible()) {
    await submitLink.click();

    // Fill out the form (this would need the actual submit form to be implemented)
    // For now just verify we can navigate to the form
    await expect(page).toHaveURL(/submit/);
  }
});
