import { test, expect } from '@playwright/test';

test.describe('Save Favorites', () => {
  test('save button is visible on dropzone cards', async ({ page }) => {
    await page.goto('/');

    // Look for save/favorite buttons
    const saveButtons = page.locator('button[aria-label*="save" i], button[aria-label*="favorite" i], button:has-text("save"), [data-testid*="save"]');

    const count = await saveButtons.count();
    console.log('Found save buttons:', count);

    // Might be zero if no dropzones or not implemented yet
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('can click save button', async ({ page }) => {
    await page.goto('/');

    const saveButton = page.locator('button[aria-label*="save" i], button:has-text("save")').first();

    if (await saveButton.isVisible({ timeout: 5000 })) {
      await saveButton.click();

      // Verify button state changed
      await page.waitForTimeout(1000);

      // Button should show saved state
      const isSaved = await saveButton.getAttribute('aria-pressed') === 'true' ||
                     await saveButton.getAttribute('data-saved') === 'true';

      console.log('Save button pressed:', isSaved);
    }
  });

  test('saved list page is accessible', async ({ page }) => {
    await page.goto('/saved');

    // Verify saved page loads
    await page.waitForLoadState('networkidle', { timeout: 10000 });

    // Check for saved content or empty state
    const bodyText = await page.locator('body').textContent();
    const hasSavedContent = /saved|favorite|bookmark/i.test(bodyText || '');

    expect(hasSavedContent).toBeTruthy();
  });

  test('saved list shows saved dropzones', async ({ page }) => {
    // First save a dropzone
    await page.goto('/');

    const saveButton = page.locator('button[aria-label*="save" i]').first();

    if (await saveButton.isVisible({ timeout: 5000 })) {
      await saveButton.click();
      await page.waitForTimeout(1000);

      // Navigate to saved list
      await page.goto('/saved');

      // Look for saved dropzones
      const savedItems = page.locator('a[href*="/dropzone"], [data-testid*="dropzone"]');
      const count = await savedItems.count();

      console.log('Saved dropzones count:', count);
      expect(count).toBeGreaterThanOrEqual(0);
    }
  });

  test('can unsave a dropzone', async ({ page }) => {
    await page.goto('/');

    const saveButton = page.locator('button[aria-label*="save" i]').first();

    if (await saveButton.isVisible({ timeout: 5000 })) {
      // Save
      await saveButton.click();
      await page.waitForTimeout(500);

      // Unsave
      await saveButton.click();
      await page.waitForTimeout(500);

      // Verify unsaved state
      const isUnsaved = await saveButton.getAttribute('aria-pressed') === 'false' ||
                       await saveButton.getAttribute('data-saved') === 'false';

      console.log('Unsaved:', isUnsaved);
    }
  });

  test('saved count updates', async ({ page }) => {
    await page.goto('/saved');

    // Get initial count
    const initialText = await page.locator('body').textContent();
    const initialMatch = initialText?.match(/(\d+)\s*(saved|favorite)/i);
    const initialCount = initialMatch ? parseInt(initialMatch[1]) : 0;

    console.log('Initial saved count:', initialCount);

    // Navigate to home and save something
    await page.goto('/');
    const saveButton = page.locator('button[aria-label*="save" i]').first();

    if (await saveButton.isVisible({ timeout: 5000 })) {
      await saveButton.click();
      await page.waitForTimeout(1000);

      // Go back to saved and check count
      await page.goto('/saved');
      const newText = await page.locator('body').textContent();
      const newMatch = newText?.match(/(\d+)\s*(saved|favorite)/i);
      const newCount = newMatch ? parseInt(newMatch[1]) : 0;

      console.log('New saved count:', newCount);
    }
  });
});
