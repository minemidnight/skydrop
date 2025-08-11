import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: '../../tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 3 : 1, // More retries in CI for flaky tests
  workers: process.env.CI ? 2 : 1,
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['junit', { outputFile: '../../tests/results/junit.xml' }],
  ],
  use: {
    baseURL:
      process.env.E2E_BASE_URL ||
      `http://localhost:${process.env.PORT || 47200}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10000,
    navigationTimeout: 30000,
  },
  webServer: {
    command: process.env.CI ? 'pnpm start' : 'pnpm dev',
    port: Number(process.env.PORT || 47200),
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 },
      },
    },
    // Enable additional browsers in CI for comprehensive testing
    ...(process.env.CI
      ? [
          {
            name: 'firefox',
            use: {
              ...devices['Desktop Firefox'],
              viewport: { width: 1280, height: 720 },
            },
          },
          {
            name: 'webkit',
            use: {
              ...devices['Desktop Safari'],
              viewport: { width: 1280, height: 720 },
            },
          },
        ]
      : []),
  ],
  // Global test timeout
  timeout: 60_000,
  expect: {
    // Extend default timeout for assertions
    timeout: 10_000,
  },
});
