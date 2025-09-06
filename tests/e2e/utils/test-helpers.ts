import { Page, expect } from '@playwright/test';
import { UserRole } from '@skydrop/shared';
import { generateId } from '@skydrop/utils';
import type { User as PrismaUser } from '@skydrop/db';

// Since Playwright tests run in a Node.js environment, we can directly access our backend modules.
import { auth } from '../../../apps/api/src/lib/auth';
import { prisma } from '../../../packages/db/src';

// Re-export Prisma types for convenience in tests
export type User = PrismaUser;

/**
 * Test utilities for E2E tests
 */
export class TestHelpers {
  constructor(private page: Page) {}

  /**
   * Programmatically logs in a user by creating a user and session in the database,
   * then setting the session cookie in the browser context.
   * @param userData - Partial user data. Defaults to an ADMIN user.
   * @returns The created user object.
   */
  async login(userData: Partial<User> = {}): Promise<User> {
    const user: User = {
      id: userData.id ?? generateId(15),
      email: userData.email ?? `test-user-${generateId(8)}@example.com`,
      name: userData.name ?? 'Test User',
      role: userData.role ?? UserRole.ADMIN,
      isActive: userData.isActive ?? true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // 1. Create the user in the test database
    await prisma.user.create({ data: user });

    // 2. Use our existing auth utility to create a valid session
    const session = await auth.createSession(user.id);

    // 3. Add the session cookie to the browser context
    await this.page.context().addCookies([
      {
        name: 'session',
        value: session.id,
        domain: 'localhost',
        path: '/',
        httpOnly: true,
        secure: false,
        sameSite: 'Lax',
      },
    ]);

    return user;
  }

  /**
   * Seeds the database with a pending dropzone submission for testing.
   * @returns The created submission object.
   */
  async seedPendingSubmission(
    payload: Record<string, unknown> = TEST_DATA.dropzone
  ) {
    return await prisma.dropzoneSubmission.create({
      data: {
        payload,
        submitterEmail: 'submitter@example.com',
        status: 'PENDING',
      },
    });
  }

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
      await element.waitFor({ state: 'hidden', timeout: 15000 });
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
    await dropzoneLink.click();
    await this.waitForLoadingComplete();
  }

  /**
   * Toggle save status of a dropzone
   */
  async toggleSaveDropzone() {
    const saveButton = this.page.locator('[data-testid="save-button"]').first();
    const initialText = await saveButton.textContent();
    await saveButton.click();

    // Wait for state change
    await expect(saveButton).not.toHaveText(initialText ?? '');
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
    name: 'E2E Test Skydiving Center',
    email: 'e2e-test@example.com',
    country: 'United States',
    latitude: '40.7128',
    longitude: '-74.0060',
    website: 'https://e2e-test-dz.com',
    description: 'A test dropzone for automated testing',
  },
  review: {
    rating: 5,
    title: 'Amazing E2E Experience!',
    content:
      'Had the most incredible skydiving experience here. The staff was professional and the views were breathtaking.',
    isAnonymous: false,
  },
};
