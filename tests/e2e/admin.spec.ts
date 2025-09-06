import { test, expect, Page } from '@playwright/test';
import { UserRole } from '@skydrop/shared';

import { prisma } from '../../packages/db/src';
import {
  createTestHelpers,
  TestHelpers,
  User,
  TEST_DATA,
} from './utils/test-helpers';

let adminUser: User;
let helpers: TestHelpers;

// Use a serial block to ensure tests run sequentially, preventing conflicts
// with shared resources like submissions that are created and deleted.
test.describe.serial('Admin Panel', () => {
  test.beforeAll(async ({ browser }) => {
    // Create a single page and helper instance for the whole suite
    const page = await browser.newPage();
    helpers = createTestHelpers(page);
    // Log in once as an admin user for all tests in this suite
    adminUser = await helpers.login({ role: UserRole.ADMIN });
  });

  test.afterAll(async () => {
    // Clean up created users and related data after all tests run
    await prisma.user.deleteMany({ where: { id: adminUser.id } });
    await prisma.dropzoneSubmission.deleteMany({
      where: { submitterEmail: 'submitter@example.com' },
    });
  });

  test('should redirect non-admin users from admin pages', async ({ page }) => {
    const userHelpers = createTestHelpers(page);
    await userHelpers.login({ role: UserRole.USER });
    await page.goto('/admin');
    // Expect a redirect to home or a "Forbidden" message
    await expect(page).not.toHaveURL('/admin');
    await expect(page.locator('body')).not.toContainText('Admin Dashboard');
  });

  test('should display the admin dashboard for admin users', async ({
    page,
  }) => {
    await page.goto('/admin');
    await expect(
      page.getByRole('heading', { name: 'Admin Dashboard' })
    ).toBeVisible();
    await expect(page.getByText('Recent Submissions')).toBeVisible();
    await expect(page.getByText('Pending Reviews')).toBeVisible();
  });

  test.describe('Submissions Management', () => {
    let submissionId: string;

    test.beforeEach(async () => {
      // Seed a new submission before each test in this block
      const submission = await helpers.seedPendingSubmission();
      submissionId = submission.id;
    });

    test('should display and approve a pending submission', async ({
      page,
    }) => {
      await page.goto('/admin/submissions');
      await expect(
        page.getByRole('heading', { name: 'Pending Submissions' })
      ).toBeVisible();

      const submissionRow = page.getByText(TEST_DATA.dropzone.name);
      await expect(submissionRow).toBeVisible();

      // Approve the submission
      await page.getByRole('button', { name: 'Approve' }).first().click();

      // Check for success feedback (e.g., a toast message)
      await expect(page.getByText('Submission Approved')).toBeVisible();

      // Verify the submission is removed from the pending list
      await expect(submissionRow).not.toBeVisible();

      // Verify the submission status in the database
      const dbSubmission = await prisma.dropzoneSubmission.findUnique({
        where: { id: submissionId },
      });
      expect(dbSubmission?.status).toBe('APPROVED');
    });

    test('should display and reject a pending submission', async ({ page }) => {
      await page.goto('/admin/submissions');
      const submissionRow = page.getByText(TEST_DATA.dropzone.name);
      await expect(submissionRow).toBeVisible();

      // Reject the submission
      await page.getByRole('button', { name: 'Reject' }).first().click();

      await expect(page.getByText('Submission Rejected')).toBeVisible();
      await expect(submissionRow).not.toBeVisible();

      const dbSubmission = await prisma.dropzoneSubmission.findUnique({
        where: { id: submissionId },
      });
      expect(dbSubmission?.status).toBe('REJECTED');
    });
  });
});
