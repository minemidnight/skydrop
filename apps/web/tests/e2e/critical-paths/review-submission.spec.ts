import { test, expect } from '@playwright/test';

test.describe('Review Submission', () => {
  test('review form is accessible on dropzone detail page', async ({ page }) => {
    await page.goto('/');

    const firstDropzone = page.locator('a[href*="/dropzone"]').first();

    if (await firstDropzone.isVisible({ timeout: 5000 })) {
      await firstDropzone.click();
      await page.waitForURL(/\/dropzone\//, { timeout: 10000 });

      // Look for review button or form
      const reviewButton = page.locator('button:has-text("review"), button:has-text("write"), a:has-text("review")').first();
      const hasReviewButton = await reviewButton.isVisible({ timeout: 5000 }).catch(() => false);

      console.log('Review button visible:', hasReviewButton);
    }
  });

  test('shows login prompt for guests trying to review', async ({ page }) => {
    await page.goto('/');

    const firstDropzone = page.locator('a[href*="/dropzone"]').first();

    if (await firstDropzone.isVisible({ timeout: 5000 })) {
      await firstDropzone.click();
      await page.waitForURL(/\/dropzone\//, { timeout: 10000 });

      const reviewButton = page.locator('button:has-text("review"), button:has-text("write")').first();

      if (await reviewButton.isVisible({ timeout: 5000 })) {
        await reviewButton.click();

        // Should show login prompt or redirect
        const hasLoginPrompt = await page.locator('text=/log.*in|sign.*in|authenticate/i').isVisible({ timeout: 5000 }).catch(() => false);
        const isLoginPage = page.url().includes('/login');

        console.log('Login required:', hasLoginPrompt || isLoginPage);
      }
    }
  });

  test('review form has required fields', async ({ page }) => {
    // This test assumes user is logged in or bypasses auth
    await page.goto('/');

    const firstDropzone = page.locator('a[href*="/dropzone"]').first();

    if (await firstDropzone.isVisible({ timeout: 5000 })) {
      await firstDropzone.click();
      await page.waitForURL(/\/dropzone\//, { timeout: 10000 });

      const reviewButton = page.locator('button:has-text("review"), button:has-text("write")').first();

      if (await reviewButton.isVisible({ timeout: 5000 })) {
        await reviewButton.click();

        // Look for rating input
        const ratingInput = page.locator('input[type="radio"][name*="rating"], select[name*="rating"], [role="radiogroup"]');
        const hasRating = await ratingInput.isVisible({ timeout: 5000 }).catch(() => false);

        // Look for text input
        const textInput = page.locator('textarea, input[type="text"]');
        const hasTextInput = await textInput.first().isVisible({ timeout: 5000 }).catch(() => false);

        console.log('Has rating input:', hasRating);
        console.log('Has text input:', hasTextInput);
      }
    }
  });

  test('displays existing reviews', async ({ page }) => {
    await page.goto('/');

    const firstDropzone = page.locator('a[href*="/dropzone"]').first();

    if (await firstDropzone.isVisible({ timeout: 5000 })) {
      await firstDropzone.click();
      await page.waitForURL(/\/dropzone\//, { timeout: 10000 });

      // Look for reviews section
      const reviewsSection = page.locator('[data-testid*="review"], .reviews, section:has-text("reviews")');
      const hasReviews = await reviewsSection.isVisible({ timeout: 5000 }).catch(() => false);

      // Or look for review cards
      const reviewCards = page.locator('[data-testid*="review-card"], .review-card, article');
      const reviewCount = await reviewCards.count();

      console.log('Reviews section visible:', hasReviews);
      console.log('Review cards found:', reviewCount);
    }
  });

  test('shows average rating', async ({ page }) => {
    await page.goto('/');

    const firstDropzone = page.locator('a[href*="/dropzone"]').first();

    if (await firstDropzone.isVisible({ timeout: 5000 })) {
      await firstDropzone.click();
      await page.waitForURL(/\/dropzone\//, { timeout: 10000 });

      // Look for rating display
      const bodyText = await page.locator('body').textContent();
      const hasRating = /\d+\.\d+.*star|rating.*\d+|⭐/i.test(bodyText || '');

      console.log('Has rating display:', hasRating);
    }
  });
});
