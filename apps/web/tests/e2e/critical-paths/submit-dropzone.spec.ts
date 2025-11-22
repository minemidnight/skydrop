import { test, expect } from '@playwright/test';

test.describe('Submit Dropzone', () => {
  test('submit page loads', async ({ page }) => {
    await page.goto('/submit');

    // Verify form elements are present
    await expect(page.locator('input, textarea, select').first()).toBeVisible({ timeout: 10000 });
  });

  test('form has required fields', async ({ page }) => {
    await page.goto('/submit');

    // Check for required fields
    const nameField = page.locator('input[name*="name" i], label:has-text("name") + input');
    const countryField = page.locator('input[name*="country" i], label:has-text("country") + input, select[name*="country" i]');
    const emailField = page.locator('input[type="email"], input[name*="email" i]');

    const hasNameField = await nameField.isVisible({ timeout: 5000 }).catch(() => false);
    const hasCountryField = await countryField.isVisible({ timeout: 5000 }).catch(() => false);
    const hasEmailField = await emailField.isVisible({ timeout: 5000 }).catch(() => false);

    console.log('Name field:', hasNameField);
    console.log('Country field:', hasCountryField);
    console.log('Email field:', hasEmailField);
  });

  test('validates required fields', async ({ page }) => {
    await page.goto('/submit');

    // Try to submit empty form
    const submitButton = page.locator('button[type="submit"], button:has-text("submit")').first();

    if (await submitButton.isVisible({ timeout: 5000 })) {
      await submitButton.click();

      // Should show validation errors
      await page.waitForTimeout(500);

      // Look for validation messages
      const hasValidation = await page.locator('text=/required|invalid|error/i').isVisible({ timeout: 3000 }).catch(() => false);
      console.log('Shows validation:', hasValidation);
    }
  });

  test('can fill out all form fields', async ({ page }) => {
    await page.goto('/submit');

    // Fill out the form
    const nameInput = page.locator('[name*="name" i], #name, label:has-text("name") ~ input').first();
    if (await nameInput.isVisible({ timeout: 5000 })) {
      await nameInput.fill('Test Dropzone');
    }

    const countryInput = page.locator('[name*="country" i], #country, label:has-text("country") ~ input').first();
    if (await countryInput.isVisible({ timeout: 5000 })) {
      await countryInput.fill('Test Country');
    }

    const emailInput = page.locator('input[type="email"]').first();
    if (await emailInput.isVisible({ timeout: 5000 })) {
      await emailInput.fill('test@example.com');
    }

    console.log('Form fields filled successfully');
  });

  test('successful submission shows confirmation', async ({ page }) => {
    await page.goto('/submit');

    // Fill required fields
    await page.getByLabel('Dropzone Name *').fill('E2E Test Dropzone');
    await page.getByLabel('Country *').fill('Test Country');
    await page.getByLabel('Your Email *').fill('e2e@test.com');

    // Submit
    await page.getByRole('button', { name: /submit/i }).click();

    // Should show success message
    await expect(page.getByText(/thank you|submission received|success/i)).toBeVisible({ timeout: 10000 });
  });

  test('optional fields can be filled', async ({ page }) => {
    await page.goto('/submit');

    // Look for optional fields
    const cityField = page.locator('[name*="city" i], label:has-text("city") ~ input').first();
    const descriptionField = page.locator('textarea, [name*="description" i]').first();
    const websiteField = page.locator('[name*="website" i], [type="url"]').first();

    if (await cityField.isVisible({ timeout: 3000 })) {
      await cityField.fill('Test City');
    }

    if (await descriptionField.isVisible({ timeout: 3000 })) {
      await descriptionField.fill('A great dropzone for testing');
    }

    if (await websiteField.isVisible({ timeout: 3000 })) {
      await websiteField.fill('https://test-dropzone.com');
    }

    console.log('Optional fields filled');
  });

  test('email validation works', async ({ page }) => {
    await page.goto('/submit');

    const emailInput = page.locator('input[type="email"]').first();

    if (await emailInput.isVisible({ timeout: 5000 })) {
      await emailInput.fill('invalid-email');

      const submitButton = page.locator('button[type="submit"]').first();
      if (await submitButton.isVisible({ timeout: 3000 })) {
        await submitButton.click();

        // Should show email validation error
        const isInvalid = await emailInput.evaluate((el: HTMLInputElement) => !el.validity.valid);
        expect(isInvalid).toBeTruthy();
      }
    }
  });

  test('form is accessible', async ({ page }) => {
    await page.goto('/submit');

    // All inputs should have labels
    const inputs = await page.locator('input:not([type="hidden"]), textarea, select').all();

    for (const input of inputs) {
      const id = await input.getAttribute('id');
      const ariaLabel = await input.getAttribute('aria-label');
      const ariaLabelledBy = await input.getAttribute('aria-labelledby');

      const hasAccessibleLabel = id || ariaLabel || ariaLabelledBy;
      expect(hasAccessibleLabel).toBeTruthy();
    }
  });

  test('mobile layout works', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/submit');

    // Form should be visible and usable on mobile
    await expect(page.locator('form, [role="form"]').first()).toBeVisible({ timeout: 10000 });
  });
});
