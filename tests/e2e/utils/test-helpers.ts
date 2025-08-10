import { Page, expect } from '@playwright/test';

/**
 * Test utilities for E2E tests
 */

export class TestHelpers {
  constructor(private page: Page) {}

  /**
   * Wait for the map to fully load with markers
   */
  async waitForMapLoad(timeout = 10000) {
    await this.page.waitForSelector('.leaflet-container', { timeout });
    await this.page.waitForSelector(
      '.leaflet-marker-pane [class*="marker"], .leaflet-marker-pane circle',
      {
        timeout: timeout / 2,
      }
    );
  }

  /**
   * Wait for any loading states to complete
   */
  async waitForLoadingComplete() {
    // Wait for any spinners or loading indicators to disappear
    await this.page.waitForLoadState('networkidle');

    const loadingSelectors = [
      '.animate-spin',
      '[data-testid="loading"]',
      '.loading',
      'text=Loading...',
    ];

    for (const selector of loadingSelectors) {
      const element = this.page.locator(selector);
      if (await element.isVisible()) {
        await element.waitFor({ state: 'hidden', timeout: 10000 });
      }
    }
  }

  /**
   * Fill search form and submit
   */
  async searchDropzones(searchTerm: string) {
    await this.page.fill(
      'input[placeholder*="Name, city, region"]',
      searchTerm
    );
    await this.page.click('button[type="submit"]:has-text("Apply")');
    await this.waitForLoadingComplete();
  }

  /**
   * Select a filter option
   */
  async selectFilter(filterName: string, value: string) {
    const selector = `select[name="${filterName}"], input[name="${filterName}"]`;
    const element = this.page.locator(selector);

    if ((await element.getAttribute('type')) === 'checkbox') {
      await element.check();
    } else {
      await element.selectOption(value);
    }
  }

  /**
   * Navigate to a random dropzone detail page
   */
  async goToRandomDropzone() {
    await this.page.goto('/');
    await this.waitForLoadingComplete();

    const dropzoneLink = this.page.locator('a[href*="/dropzone/"]').first();
    if (await dropzoneLink.isVisible()) {
      await dropzoneLink.click();
      await this.waitForLoadingComplete();
      return true;
    }
    return false;
  }

  /**
   * Toggle save status of a dropzone
   */
  async toggleSaveDropzone() {
    const saveButton = this.page.locator('[data-testid="save-button"]').first();
    if (await saveButton.isVisible()) {
      const initialText = await saveButton.textContent();
      await saveButton.click();

      // Wait for state change
      await expect(saveButton).not.toHaveText(initialText || '');
      return true;
    }
    return false;
  }

  /**
   * Change currency and wait for update
   */
  async changeCurrency(currency: string) {
    const currencySelect = this.page
      .locator('select')
      .filter({ hasText: /USD|EUR|local/i });
    if (await currencySelect.isVisible()) {
      await currencySelect.selectOption(currency);
      await this.page.waitForTimeout(1000); // Wait for conversion
      return true;
    }
    return false;
  }

  /**
   * Click on a map marker and verify popup
   */
  async clickMapMarker() {
    await this.waitForMapLoad();

    const marker = this.page
      .locator(
        '.leaflet-marker-pane circle, .leaflet-marker-pane .custom-marker-icon'
      )
      .first();
    if (await marker.isVisible()) {
      await marker.click();
      await expect(this.page.locator('.leaflet-popup')).toBeVisible();
      return true;
    }
    return false;
  }

  /**
   * Fill out and submit dropzone submission form
   */
  async submitDropzone(data: {
    name: string;
    email: string;
    country: string;
    latitude: string;
    longitude: string;
    website?: string;
    description?: string;
  }) {
    await this.page.goto('/submit');

    await this.page.fill('input[name="name"]', data.name);
    await this.page.fill('input[name="email"]', data.email);
    await this.page.fill('input[name="country"]', data.country);
    await this.page.fill('input[name="latitude"]', data.latitude);
    await this.page.fill('input[name="longitude"]', data.longitude);

    if (data.website) {
      await this.page.fill('input[name="website"]', data.website);
    }

    if (data.description) {
      await this.page.fill('textarea[name="description"]', data.description);
    }

    const submitButton = this.page.locator(
      'button[type="submit"]:has-text("Submit")'
    );
    if (await submitButton.isVisible()) {
      await submitButton.click();
      await this.waitForLoadingComplete();
      return true;
    }
    return false;
  }

  /**
   * Submit a review for the current dropzone
   */
  async submitReview(data: {
    rating: number;
    title: string;
    content: string;
    isAnonymous?: boolean;
  }) {
    const reviewForm = this.page
      .locator('form')
      .filter({ hasText: /review|rating/i });
    if (await reviewForm.isVisible()) {
      // Fill rating
      const ratingInput = reviewForm.locator(
        'input[name="rating"], select[name="rating"]'
      );
      if (await ratingInput.isVisible()) {
        const inputType = await ratingInput.getAttribute('type');
        if (inputType === 'range' || inputType === 'number') {
          await ratingInput.fill(data.rating.toString());
        } else {
          await ratingInput.selectOption(data.rating.toString());
        }
      }

      // Fill title and content
      await reviewForm.locator('input[name="title"]').fill(data.title);
      await reviewForm.locator('textarea[name="content"]').fill(data.content);

      // Handle anonymous checkbox
      if (data.isAnonymous !== undefined) {
        const anonymousCheckbox = reviewForm.locator(
          'input[name="isAnonymous"]'
        );
        if (await anonymousCheckbox.isVisible()) {
          if (data.isAnonymous) {
            await anonymousCheckbox.check();
          } else {
            await anonymousCheckbox.uncheck();
          }
        }
      }

      const submitButton = reviewForm.locator('button[type="submit"]');
      await submitButton.click();
      await this.waitForLoadingComplete();
      return true;
    }
    return false;
  }

  /**
   * Grant geolocation permissions and set location
   */
  async setGeolocation(latitude: number, longitude: number) {
    await this.page.context().grantPermissions(['geolocation']);
    await this.page.context().setGeolocation({ latitude, longitude });
  }

  /**
   * Verify that an element contains expected text (case insensitive)
   */
  async verifyTextPresent(selector: string, expectedText: string | RegExp) {
    await expect(this.page.locator(selector)).toContainText(expectedText);
  }

  /**
   * Take a screenshot with a meaningful name
   */
  async screenshot(name: string) {
    await this.page.screenshot({
      path: `test-results/screenshots/${name}-${Date.now()}.png`,
      fullPage: true,
    });
  }

  /**
   * Check if element exists without throwing
   */
  async elementExists(selector: string): Promise<boolean> {
    try {
      const element = this.page.locator(selector);
      return await element.isVisible();
    } catch {
      return false;
    }
  }

  /**
   * Wait for URL to contain specific text
   */
  async waitForUrlContains(text: string, timeout = 10000) {
    await this.page.waitForURL(url => url.toString().includes(text), {
      timeout,
    });
  }

  /**
   * Simulate mobile viewport
   */
  async setMobileViewport() {
    await this.page.setViewportSize({ width: 375, height: 667 });
  }

  /**
   * Simulate desktop viewport
   */
  async setDesktopViewport() {
    await this.page.setViewportSize({ width: 1280, height: 720 });
  }
}

/**
 * Helper function to create TestHelpers instance
 */
export function createTestHelpers(page: Page) {
  return new TestHelpers(page);
}

/**
 * Common test data
 */
export const TEST_DATA = {
  dropzone: {
    name: 'Test Skydiving Center',
    email: 'test@example.com',
    country: 'United States',
    latitude: '40.7128',
    longitude: '-74.0060',
    website: 'https://testdropzone.com',
    description: 'A test dropzone for automated testing',
  },
  review: {
    rating: 5,
    title: 'Amazing Experience!',
    content:
      'Had the most incredible skydiving experience here. The staff was professional and the views were breathtaking.',
    isAnonymous: false,
  },
  locations: {
    nyc: { latitude: 40.7128, longitude: -74.006 },
    london: { latitude: 51.5074, longitude: -0.1278 },
    tokyo: { latitude: 35.6762, longitude: 139.6503 },
  },
};

/**
 * Wait utility for specific conditions
 */
export const wait = {
  forElement: (page: Page, selector: string, timeout = 10000) =>
    page.waitForSelector(selector, { timeout }),

  forText: (page: Page, text: string, timeout = 10000) =>
    page.waitForSelector(`text=${text}`, { timeout }),

  forNavigation: (page: Page, timeout = 30000) =>
    page.waitForLoadState('networkidle', { timeout }),

  custom: (ms: number) => new Promise(resolve => setTimeout(resolve, ms)),
};
