import { test, expect } from '@playwright/test';

test('homepage renders and shows title', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'SkyDrop Directory'
  );
});
