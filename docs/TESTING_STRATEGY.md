# SkyDrop Testing Infrastructure Strategy

**Version:** 1.0
**Last Updated:** November 15, 2025
**Owner:** Engineering Team

---

## Table of Contents

1. [Overview](#overview)
2. [Testing Pyramid](#testing-pyramid)
3. [E2E Testing Implementation](#e2e-testing-implementation)
4. [Visual Regression Testing](#visual-regression-testing)
5. [Performance Testing](#performance-testing)
6. [Payment Testing](#payment-testing)
7. [Accessibility Testing](#accessibility-testing)
8. [Security Testing](#security-testing)
9. [CI/CD Integration](#cicd-integration)
10. [Testing Tools & Setup](#testing-tools--setup)

---

## Overview

### Current State

- ✅ **Unit Tests:** 60+ test files covering utilities, components, and business logic
- ✅ **Integration Tests:** 27 API integration tests with 80% coverage threshold
- ⚠️ **E2E Tests:** 6 spec files exist but coverage is minimal
- ❌ **Visual Regression:** Not implemented
- ❌ **Performance Testing:** Not implemented
- ❌ **Payment Testing:** Not implemented

### Goals

1. Achieve **90% test coverage** across all test types
2. Implement **comprehensive E2E test suite** covering all critical user journeys
3. Set up **automated visual regression testing** to catch UI bugs
4. Establish **performance benchmarks** and continuous monitoring
5. Test **payment flows** thoroughly to prevent revenue loss
6. Ensure **accessibility compliance** (WCAG 2.1 AA)
7. Automate **security testing** in CI/CD pipeline

---

## Testing Pyramid

```
        /\
       /  \         E2E Tests (15%)
      /    \        - Critical user journeys
     /------\       - Cross-browser testing
    /        \      - Smoke tests
   /          \
  /  Integration \  Integration Tests (35%)
 /    Tests      \  - API endpoint testing
/                \  - Database interactions
/------------------\ - External service mocks
/                    \
/   Unit Tests (50%)  \ Unit Tests
/______________________\ - Pure functions
                         - Component logic
                         - Utilities
```

**Distribution:**
- **50% Unit Tests:** Fast, focused, high volume
- **35% Integration Tests:** API routes, database operations, service interactions
- **15% E2E Tests:** Critical paths, user journeys, smoke tests

---

## E2E Testing Implementation

### Test Framework

**Tool:** Playwright 1.49.1 (already configured)

**Configuration:** `/apps/web/playwright.config.ts`

```typescript
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : 4,
  reporter: [
    ['html'],
    ['json', { outputFile: 'test-results/results.json' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
  ],
  use: {
    baseURL: process.env.PLAYWRIGHT_APP_URL || 'http://localhost:47200',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    // Desktop browsers
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },

    // Mobile devices
    { name: 'Mobile Chrome', use: { ...devices['Pixel 5'] } },
    { name: 'Mobile Safari', use: { ...devices['iPhone 12'] } },

    // Tablet
    { name: 'iPad', use: { ...devices['iPad Pro'] } },
  ],
});
```

### Test Organization

```
apps/web/tests/e2e/
├── critical-paths/
│   ├── search-and-discover.spec.ts
│   ├── dropzone-details.spec.ts
│   ├── review-submission.spec.ts
│   ├── save-favorites.spec.ts
│   └── operator-submission.spec.ts
├── user-journeys/
│   ├── first-time-visitor.spec.ts
│   ├── returning-user.spec.ts
│   ├── operator-onboarding.spec.ts
│   └── admin-moderation.spec.ts
├── authentication/
│   ├── magic-link-flow.spec.ts
│   ├── session-persistence.spec.ts
│   └── logout.spec.ts
├── payments/
│   ├── subscription-upgrade.spec.ts
│   ├── payment-failure.spec.ts
│   └── billing-management.spec.ts
├── admin/
│   ├── review-moderation.spec.ts
│   ├── submission-approval.spec.ts
│   └── analytics-dashboard.spec.ts
├── responsive/
│   ├── mobile-navigation.spec.ts
│   ├── tablet-layout.spec.ts
│   └── touch-interactions.spec.ts
├── performance/
│   ├── page-load-times.spec.ts
│   └── search-performance.spec.ts
└── smoke/
    └── critical-functionality.spec.ts
```

### Critical Test Scenarios

#### 1. Search and Discovery Flow

```typescript
// tests/e2e/critical-paths/search-and-discover.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Search and Discovery', () => {
  test('user can search for dropzones by location', async ({ page }) => {
    await page.goto('/');

    // Enter search term
    await page.fill('[data-testid="search-input"]', 'California');
    await page.click('[data-testid="search-button"]');

    // Wait for results
    await page.waitForSelector('[data-testid="dropzone-card"]');

    // Verify results contain California dropzones
    const results = await page.$$('[data-testid="dropzone-card"]');
    expect(results.length).toBeGreaterThan(0);

    // Check first result contains location
    const firstCard = results[0];
    const location = await firstCard.$eval(
      '[data-testid="dropzone-location"]',
      el => el.textContent
    );
    expect(location).toContain('California');
  });

  test('user can filter dropzones by price range', async ({ page }) => {
    await page.goto('/');

    // Open filters
    await page.click('[data-testid="filters-toggle"]');

    // Set price range (e.g., $100-$200)
    await page.fill('[data-testid="price-min"]', '100');
    await page.fill('[data-testid="price-max"]', '200');
    await page.click('[data-testid="apply-filters"]');

    // Wait for filtered results
    await page.waitForLoadState('networkidle');

    // Verify prices are within range
    const prices = await page.$$eval(
      '[data-testid="dropzone-price"]',
      elements => elements.map(el => parseInt(el.textContent!.replace(/\D/g, '')))
    );

    prices.forEach(price => {
      expect(price).toBeGreaterThanOrEqual(100);
      expect(price).toBeLessThanOrEqual(200);
    });
  });

  test('user can filter by AFF availability', async ({ page }) => {
    await page.goto('/');

    await page.click('[data-testid="filters-toggle"]');
    await page.check('[data-testid="filter-aff"]');
    await page.click('[data-testid="apply-filters"]');

    await page.waitForLoadState('networkidle');

    // Verify AFF badge appears on results
    const affBadges = await page.$$('[data-testid="aff-badge"]');
    expect(affBadges.length).toBeGreaterThan(0);
  });

  test('user can view dropzone details', async ({ page }) => {
    await page.goto('/');

    // Click first dropzone card
    await page.click('[data-testid="dropzone-card"]:first-child');

    // Wait for detail page
    await page.waitForSelector('[data-testid="dropzone-detail"]');

    // Verify key information is present
    expect(await page.$('[data-testid="dropzone-name"]')).toBeTruthy();
    expect(await page.$('[data-testid="dropzone-map"]')).toBeTruthy();
    expect(await page.$('[data-testid="dropzone-reviews"]')).toBeTruthy();
    expect(await page.$('[data-testid="dropzone-pricing"]')).toBeTruthy();
  });
});
```

#### 2. Authentication Flow

```typescript
// tests/e2e/authentication/magic-link-flow.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Magic Link Authentication', () => {
  test('complete magic link login flow', async ({ page, context }) => {
    // Start at login page
    await page.goto('/login');

    // Enter email
    const testEmail = `test-${Date.now()}@example.com`;
    await page.fill('[data-testid="email-input"]', testEmail);
    await page.click('[data-testid="send-magic-link"]');

    // Verify success message
    await expect(page.locator('[data-testid="magic-link-sent"]')).toBeVisible();

    // In development, get magic link from API response or email mock
    // For this example, we'll simulate clicking the verification link
    const verificationToken = await getVerificationToken(testEmail);
    const verificationUrl = `/verify-email?token=${verificationToken}&email=${encodeURIComponent(testEmail)}`;

    // Navigate to verification URL
    await page.goto(verificationUrl);

    // Wait for redirect to authenticated state
    await page.waitForURL('/');

    // Verify user is logged in
    await expect(page.locator('[data-testid="user-menu"]')).toBeVisible();

    // Verify session persists across page reload
    await page.reload();
    await expect(page.locator('[data-testid="user-menu"]')).toBeVisible();
  });

  test('magic link expires after 15 minutes', async ({ page }) => {
    // Use expired token
    const expiredToken = 'expired-token-12345';
    await page.goto(`/verify-email?token=${expiredToken}&email=test@example.com`);

    // Verify error message
    await expect(page.locator('[data-testid="token-expired"]')).toBeVisible();
  });

  test('rate limiting prevents spam', async ({ page }) => {
    const email = `spam-test-${Date.now()}@example.com`;

    // Send multiple requests rapidly
    for (let i = 0; i < 5; i++) {
      await page.goto('/login');
      await page.fill('[data-testid="email-input"]', email);
      await page.click('[data-testid="send-magic-link"]');
    }

    // Verify rate limit message appears
    await expect(page.locator('[data-testid="rate-limit-error"]')).toBeVisible();
  });
});

// Helper function (mock implementation)
async function getVerificationToken(email: string): Promise<string> {
  // In real tests, this would query test database or intercept email
  return 'test-verification-token';
}
```

#### 3. Review Submission Flow

```typescript
// tests/e2e/critical-paths/review-submission.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Review Submission', () => {
  test('authenticated user can submit review', async ({ page }) => {
    // Login first (use test helper)
    await loginAsTestUser(page);

    // Navigate to dropzone detail page
    await page.goto('/dropzone/1');

    // Click write review button
    await page.click('[data-testid="write-review-button"]');

    // Fill review form
    await page.click('[data-testid="rating-5-stars"]');
    await page.fill('[data-testid="review-title"]', 'Amazing Experience!');
    await page.fill(
      '[data-testid="review-content"]',
      'Great DZ with friendly staff and well-maintained equipment. Highly recommend!'
    );

    // Submit review
    await page.click('[data-testid="submit-review"]');

    // Verify success message
    await expect(page.locator('[data-testid="review-submitted"]')).toBeVisible();

    // Verify review appears in pending state (if moderation enabled)
    await expect(page.locator('[data-testid="review-pending-badge"]')).toBeVisible();
  });

  test('guest user sees login prompt for reviews', async ({ page }) => {
    await page.goto('/dropzone/1');
    await page.click('[data-testid="write-review-button"]');

    // Should redirect to login
    await page.waitForURL('/login');

    // Verify message explaining why login is needed
    await expect(page.locator('[data-testid="login-required-message"]')).toBeVisible();
  });

  test('cannot submit duplicate review for same dropzone', async ({ page }) => {
    await loginAsTestUser(page);
    await page.goto('/dropzone/1');

    // Submit first review
    await submitReview(page, { rating: 5, title: 'Great!', content: 'Loved it!' });

    // Try to submit second review
    await page.click('[data-testid="write-review-button"]');

    // Verify error message
    await expect(page.locator('[data-testid="duplicate-review-error"]')).toBeVisible();
  });

  test('validates required fields', async ({ page }) => {
    await loginAsTestUser(page);
    await page.goto('/dropzone/1');
    await page.click('[data-testid="write-review-button"]');

    // Try to submit without rating
    await page.fill('[data-testid="review-content"]', 'Great dropzone!');
    await page.click('[data-testid="submit-review"]');

    // Verify validation error
    await expect(page.locator('[data-testid="rating-required-error"]')).toBeVisible();
  });
});

// Test helpers
async function loginAsTestUser(page: any) {
  // Implementation: Login with test user credentials
}

async function submitReview(page: any, data: { rating: number; title: string; content: string }) {
  // Implementation: Fill and submit review form
}
```

#### 4. Save Favorites Flow

```typescript
// tests/e2e/critical-paths/save-favorites.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Save Favorites', () => {
  test('guest can save dropzones (session-based)', async ({ page }) => {
    await page.goto('/');

    // Click save button on first dropzone
    await page.click('[data-testid="save-button"]:first-child');

    // Verify saved state
    await expect(page.locator('[data-testid="save-button"]:first-child [data-saved="true"]')).toBeVisible();

    // Navigate to saved list (should work without login)
    await page.goto('/saved');

    // Verify dropzone appears in saved list
    const savedCards = await page.$$('[data-testid="dropzone-card"]');
    expect(savedCards.length).toBe(1);
  });

  test('authenticated user saves are persisted', async ({ page, context }) => {
    await loginAsTestUser(page);

    // Save a dropzone
    await page.goto('/dropzone/1');
    await page.click('[data-testid="save-button"]');

    // Logout and back in
    await page.click('[data-testid="user-menu"]');
    await page.click('[data-testid="logout"]');

    await loginAsTestUser(page);

    // Check saved list persisted
    await page.goto('/profile/saved');
    const savedCards = await page.$$('[data-testid="dropzone-card"]');
    expect(saved Cards.length).toBeGreaterThan(0);
  });

  test('guest saves migrate to user account on login', async ({ page }) => {
    // Save as guest
    await page.goto('/');
    await page.click('[data-testid="save-button"]:first-child');
    await page.click('[data-testid="save-button"]:nth-child(2)');

    // Login
    await loginAsTestUser(page);

    // Check saved list includes guest saves
    await page.goto('/profile/saved');
    const savedCards = await page.$$('[data-testid="dropzone-card"]');
    expect(savedCards.length).toBeGreaterThanOrEqual(2);
  });

  test('unsave removes from favorites', async ({ page }) => {
    await page.goto('/');

    // Save a dropzone
    await page.click('[data-testid="save-button"]:first-child');

    // Unsave it
    await page.click('[data-testid="save-button"]:first-child');

    // Verify unsaved state
    await expect(page.locator('[data-testid="save-button"]:first-child [data-saved="false"]')).toBeVisible();

    // Verify not in saved list
    await page.goto('/saved');
    const savedCards = await page.$$('[data-testid="dropzone-card"]');
    expect(savedCards.length).toBe(0);
  });
});
```

### Test Data Management

```typescript
// tests/e2e/fixtures/test-data.ts
export const TEST_DROPZONES = {
  california_dz: {
    id: 'test-dz-1',
    name: 'California Skydiving Center',
    city: 'Tracy',
    region: 'California',
    country: 'United States',
    latitude: 37.7395,
    longitude: -121.4252,
    price: 150,
    hasAFF: true,
    yearRound: true,
  },
  // Add more test fixtures
};

export const TEST_USERS = {
  regular_user: {
    email: 'user@test.com',
    role: 'USER',
  },
  moderator: {
    email: 'mod@test.com',
    role: 'MODERATOR',
  },
  admin: {
    email: 'admin@test.com',
    role: 'ADMIN',
  },
};
```

### Running E2E Tests

```bash
# Run all E2E tests
pnpm --filter @skydrop/web test:e2e

# Run specific test file
pnpm --filter @skydrop/web playwright test search-and-discover.spec.ts

# Run in headed mode (see browser)
pnpm --filter @skydrop/web playwright test --headed

# Run in debug mode
pnpm --filter @skydrop/web playwright test --debug

# Run only chromium tests
pnpm --filter @skydrop/web playwright test --project=chromium

# Generate test report
pnpm --filter @skydrop/web playwright show-report
```

---

## Visual Regression Testing

### Tool Selection

**Recommended:** Percy.io or Chromatic

**Alternative (Self-Hosted):** Playwright Screenshots + BackstopJS

### Percy.io Setup

```bash
# Install Percy
pnpm add -D @percy/cli @percy/playwright

# Configure Percy
# .percy.yml
version: 2
static:
  include: 'apps/web/build'
snapshot:
  widths:
    - 375  # Mobile
    - 768  # Tablet
    - 1280 # Desktop
  minHeight: 1024
  enableJavaScript: true
```

### Visual Test Implementation

```typescript
// tests/e2e/visual/homepage.spec.ts
import { test } from '@playwright/test';
import percySnapshot from '@percy/playwright';

test.describe('Homepage Visual Regression', () => {
  test('homepage renders correctly', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Take Percy snapshot
    await percySnapshot(page, 'Homepage');
  });

  test('search results layout', async ({ page }) => {
    await page.goto('/');
    await page.fill('[data-testid="search-input"]', 'California');
    await page.click('[data-testid="search-button"]');
    await page.waitForSelector('[data-testid="dropzone-card"]');

    await percySnapshot(page, 'Search Results');
  });

  test('dropzone detail page', async ({ page }) => {
    await page.goto('/dropzone/1');
    await page.waitForLoadState('networkidle');

    await percySnapshot(page, 'Dropzone Detail');
  });

  test('mobile navigation', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');

    await percySnapshot(page, 'Mobile Homepage');

    // Open mobile menu
    await page.click('[data-testid="mobile-menu-toggle"]');
    await percySnapshot(page, 'Mobile Menu Open');
  });
});
```

### Component Visual Testing with Storybook

```bash
# Install Storybook
pnpm add -D @storybook/react @storybook/addon-essentials

# Create stories for components
# apps/web/app/components/DropzoneCard.stories.tsx
import type { Meta, StoryObj } from '@storybook/react';
import { DropzoneCard } from './DropzoneCard';

const meta: Meta<typeof DropzoneCard> = {
  title: 'Components/DropzoneCard',
  component: DropzoneCard,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof DropzoneCard>;

export const Default: Story = {
  args: {
    dropzone: {
      id: '1',
      name: 'California Skydiving Center',
      city: 'Tracy',
      region: 'California',
      price: 150,
      rating: 4.8,
      reviewCount: 42,
    },
  },
};

export const WithAFF: Story = {
  args: {
    dropzone: {
      ...Default.args.dropzone,
      hasAFF: true,
    },
  },
};

export const YearRound: Story = {
  args: {
    dropzone: {
      ...Default.args.dropzone,
      yearRound: true,
    },
  },
};
```

---

## Performance Testing

### Tools

1. **Lighthouse CI** - Frontend performance
2. **k6** - API load testing
3. **autocannon** - HTTP benchmarking
4. **clinic.js** - Node.js profiling

### Lighthouse CI Setup

```bash
# Install Lighthouse CI
pnpm add -D @lhci/cli

# .lighthouserc.js
module.exports = {
  ci: {
    collect: {
      url: [
        'http://localhost:47200',
        'http://localhost:47200/dropzone/1',
        'http://localhost:47200/country/United%20States',
      ],
      numberOfRuns: 3,
      settings: {
        preset: 'desktop',
      },
    },
    upload: {
      target: 'temporary-public-storage',
    },
    assert: {
      assertions: {
        'categories:performance': ['error', { minScore: 0.9 }],
        'categories:accessibility': ['error', { minScore: 0.95 }],
        'categories:best-practices': ['error', { minScore: 0.9 }],
        'categories:seo': ['error', { minScore: 0.9 }],
      },
    },
  },
};
```

### k6 Load Testing

```javascript
// tests/performance/api-load-test.js
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '1m', target: 50 },   // Ramp up to 50 users
    { duration: '3m', target: 50 },   // Stay at 50 users
    { duration: '1m', target: 100 },  // Ramp up to 100 users
    { duration: '3m', target: 100 },  // Stay at 100 users
    { duration: '1m', target: 0 },    // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests under 500ms
    http_req_failed: ['rate<0.01'],   // Less than 1% failure rate
  },
};

export default function () {
  // Test dropzone list endpoint
  const listResponse = http.get('http://localhost:47201/api/dropzones');
  check(listResponse, {
    'list status is 200': (r) => r.status === 200,
    'list response time < 500ms': (r) => r.timings.duration < 500,
  });

  sleep(1);

  // Test dropzone detail endpoint
  const detailResponse = http.get('http://localhost:47201/api/dropzones/1');
  check(detailResponse, {
    'detail status is 200': (r) => r.status === 200,
    'detail has data': (r) => JSON.parse(r.body).id !== undefined,
  });

  sleep(1);

  // Test search endpoint
  const searchResponse = http.get('http://localhost:47201/api/dropzones?search=california');
  check(searchResponse, {
    'search status is 200': (r) => r.status === 200,
    'search has results': (r) => JSON.parse(r.body).dropzones.length > 0,
  });

  sleep(2);
}
```

### Database Query Performance

```typescript
// tests/performance/database-benchmark.ts
import { prisma } from '@skydrop/db';
import { performance } from 'perf_hooks';

describe('Database Query Performance', () => {
  it('list dropzones query completes in < 100ms', async () => {
    const start = performance.now();

    await prisma.dropzone.findMany({
      take: 20,
      orderBy: { createdAt: 'desc' },
      include: {
        reviews: {
          where: { approved: true },
          take: 5,
        },
      },
    });

    const duration = performance.now() - start;
    expect(duration).toBeLessThan(100);
  });

  it('search query with filters completes in < 200ms', async () => {
    const start = performance.now();

    await prisma.dropzone.findMany({
      where: {
        country: 'United States',
        region: 'California',
        price: {
          gte: 100,
          lte: 200,
        },
      },
      take: 20,
    });

    const duration = performance.now() - start;
    expect(duration).toBeLessThan(200);
  });
});
```

---

## Payment Testing

### Stripe Test Mode Setup

```typescript
// tests/integration/payments/stripe-config.ts
import Stripe from 'stripe';

export const stripeTest = new Stripe(process.env.STRIPE_TEST_SECRET_KEY!, {
  apiVersion: '2024-11-20.acacia',
});

export const TEST_CARDS = {
  success: '4242424242424242',
  declined: '4000000000000002',
  requiresAuth: '4000002500003155',
  insufficientFunds: '4000000000009995',
};
```

### Payment Flow Tests

```typescript
// tests/integration/payments/subscription-flow.test.ts
import { test, expect } from 'vitest';
import { stripeTest, TEST_CARDS } from './stripe-config';

describe('Subscription Payment Flow', () => {
  it('should create subscription successfully', async () => {
    // Create test customer
    const customer = await stripeTest.customers.create({
      email: 'test@example.com',
      payment_method: await createTestPaymentMethod(TEST_CARDS.success),
    });

    // Create subscription
    const subscription = await stripeTest.subscriptions.create({
      customer: customer.id,
      items: [{ price: process.env.STRIPE_PRO_PRICE_ID }],
    });

    expect(subscription.status).toBe('active');
    expect(subscription.items.data[0].price.id).toBe(process.env.STRIPE_PRO_PRICE_ID);
  });

  it('should handle payment failure gracefully', async () => {
    const customer = await stripeTest.customers.create({
      email: 'test-fail@example.com',
      payment_method: await createTestPaymentMethod(TEST_CARDS.declined),
    });

    await expect(
      stripeTest.subscriptions.create({
        customer: customer.id,
        items: [{ price: process.env.STRIPE_PRO_PRICE_ID }],
      })
    ).rejects.toThrow();
  });

  it('should upgrade subscription plan', async () => {
    // Create customer with Basic plan
    const customer = await createTestSubscription('basic');

    // Upgrade to Pro
    const subscription = await stripeTest.subscriptions.retrieve(customer.subscriptionId);
    const updated = await stripeTest.subscriptions.update(subscription.id, {
      items: [{
        id: subscription.items.data[0].id,
        price: process.env.STRIPE_PRO_PRICE_ID,
      }],
    });

    expect(updated.items.data[0].price.id).toBe(process.env.STRIPE_PRO_PRICE_ID);
  });
});

async function createTestPaymentMethod(cardNumber: string) {
  return await stripeTest.paymentMethods.create({
    type: 'card',
    card: { number: cardNumber, exp_month: 12, exp_year: 2025, cvc: '123' },
  });
}
```

### Webhook Testing

```typescript
// tests/integration/payments/webhook-handling.test.ts
import { test, expect } from 'vitest';
import { app } from '~/src/index'; // Hono app

describe('Stripe Webhook Handling', () => {
  it('should handle payment.succeeded webhook', async () => {
    const webhookPayload = {
      type: 'payment_intent.succeeded',
      data: {
        object: {
          id: 'pi_test_123',
          amount: 2900, // $29.00
          currency: 'usd',
          customer: 'cus_test_123',
        },
      },
    };

    const response = await app.request('/api/webhooks/stripe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Stripe-Signature': generateTestSignature(webhookPayload),
      },
      body: JSON.stringify(webhookPayload),
    });

    expect(response.status).toBe(200);

    // Verify payment record created in database
    const payment = await prisma.payment.findFirst({
      where: { stripePaymentIntentId: 'pi_test_123' },
    });
    expect(payment).toBeTruthy();
    expect(payment.status).toBe('SUCCEEDED');
  });

  it('should handle subscription.deleted webhook', async () => {
    // Test subscription cancellation webhook
  });

  it('should reject invalid webhook signatures', async () => {
    const response = await app.request('/api/webhooks/stripe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Stripe-Signature': 'invalid_signature',
      },
      body: JSON.stringify({ type: 'test' }),
    });

    expect(response.status).toBe(400);
  });
});
```

---

## Accessibility Testing

### Tools

1. **axe-core** - Automated accessibility testing
2. **Pa11y** - Command-line accessibility checker
3. **Lighthouse** - Includes accessibility audits

### Accessibility Test Implementation

```typescript
// tests/e2e/accessibility/wcag-compliance.spec.ts
import { test, expect } from '@playwright/test';
import { injectAxe, checkA11y } from 'axe-playwright';

test.describe('Accessibility Compliance', () => {
  test.beforeEach(async ({ page }) => {
    await injectAxe(page);
  });

  test('homepage has no accessibility violations', async ({ page }) => {
    await page.goto('/');
    await checkA11y(page, null, {
      axeOptions: {
        runOnly: {
          type: 'tag',
          values: ['wcag2a', 'wcag2aa'],
        },
      },
    });
  });

  test('dropzone detail page is accessible', async ({ page }) => {
    await page.goto('/dropzone/1');
    await checkA11y(page);
  });

  test('forms have proper labels', async ({ page }) => {
    await page.goto('/login');

    // Check email input has label
    const emailLabel = await page.$('label[for="email"]');
    expect(emailLabel).toBeTruthy();

    // Check input has aria-label or associated label
    const emailInput = await page.$('#email');
    const ariaLabel = await emailInput?.getAttribute('aria-label');
    expect(ariaLabel || emailLabel).toBeTruthy();
  });

  test('keyboard navigation works', async ({ page }) => {
    await page.goto('/');

    // Tab through interactive elements
    await page.keyboard.press('Tab'); // Should focus search input
    let focused = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'));
    expect(focused).toBe('search-input');

    await page.keyboard.press('Tab'); // Should focus search button
    focused = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'));
    expect(focused).toBe('search-button');
  });

  test('skip to main content link exists', async ({ page }) => {
    await page.goto('/');

    // Press Tab to focus skip link
    await page.keyboard.press('Tab');

    const skipLink = await page.$('a[href="#main-content"]');
    expect(skipLink).toBeTruthy();

    // Activate skip link with Enter
    await page.keyboard.press('Enter');

    // Verify focus moved to main content
    const focused = await page.evaluate(() => document.activeElement?.id);
    expect(focused).toBe('main-content');
  });

  test('images have alt text', async ({ page }) => {
    await page.goto('/');

    const images = await page.$$('img');

    for (const img of images) {
      const alt = await img.getAttribute('alt');
      expect(alt).toBeTruthy();
      expect(alt.length).toBeGreaterThan(0);
    }
  });

  test('color contrast meets WCAG AA', async ({ page }) => {
    await page.goto('/');

    await checkA11y(page, null, {
      axeOptions: {
        rules: {
          'color-contrast': { enabled: true },
        },
      },
    });
  });
});
```

---

## Security Testing

### Tools

1. **OWASP ZAP** - Dynamic security testing
2. **npm audit** - Dependency vulnerability scanning
3. **Snyk** - Continuous security monitoring

### Security Test Implementation

```typescript
// tests/security/owasp-top-10.test.ts
import { test, expect } from 'vitest';
import { app } from '~/src/index';

describe('OWASP Top 10 Security Tests', () => {
  describe('SQL Injection Prevention', () => {
    it('should reject SQL injection in search', async () => {
      const maliciousInput = "'; DROP TABLE dropzones; --";

      const response = await app.request(`/api/dropzones?search=${encodeURIComponent(maliciousInput)}`);

      expect(response.status).toBe(200); // Should handle gracefully

      // Verify dropzones table still exists
      const dropzones = await prisma.dropzone.findMany();
      expect(dropzones).toBeTruthy();
    });
  });

  describe('XSS Prevention', () => {
    it('should sanitize user input in reviews', async () => {
      const xssPayload = '<script>alert("XSS")</script>';

      const response = await app.request('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dropzoneId: '1',
          rating: 5,
          content: xssPayload,
        }),
      });

      expect(response.status).toBe(400); // Should reject or sanitize
    });
  });

  describe('CSRF Protection', () => {
    it('should require CSRF token for state-changing requests', async () => {
      const response = await app.request('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Hacker' }),
        // No CSRF token
      });

      expect(response.status).toBe(403);
    });
  });

  describe('Authentication Bypass Prevention', () => {
    it('should reject invalid session tokens', async () => {
      const response = await app.request('/api/admin/stats', {
        headers: {
          Cookie: 'session=invalid_token_12345',
        },
      });

      expect(response.status).toBe(401);
    });

    it('should prevent privilege escalation', async () => {
      // Login as regular user
      const userSession = await createTestSession('USER');

      // Try to access admin endpoint
      const response = await app.request('/api/admin/stats', {
        headers: {
          Cookie: `session=${userSession}`,
        },
      });

      expect(response.status).toBe(403);
    });
  });

  describe('Rate Limiting', () => {
    it('should rate limit login attempts', async () => {
      const email = 'test@example.com';

      // Make 10 rapid requests
      const responses = await Promise.all(
        Array(10).fill(null).map(() =>
          app.request('/api/auth/magic-link', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email }),
          })
        )
      );

      // At least one should be rate limited
      const rateLimited = responses.some(r => r.status === 429);
      expect(rateLimited).toBe(true);
    });
  });
});
```

### OWASP ZAP Automation

```bash
# Install OWASP ZAP
docker pull zaproxy/zap-stable

# Run automated security scan
docker run -v $(pwd):/zap/wrk/:rw -t zaproxy/zap-stable \
  zap-baseline.py -t http://localhost:47200 -r zap-report.html
```

---

## CI/CD Integration

### GitHub Actions Workflow

```yaml
# .github/workflows/test.yml
name: Test Suite

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]

jobs:
  unit-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v2
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'pnpm'

      - name: Install dependencies
        run: pnpm install

      - name: Run unit tests
        run: pnpm test:unit

      - name: Upload coverage
        uses: codecov/codecov-action@v3

  integration-tests:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_PASSWORD: test
          POSTGRES_DB: skydrop_test
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v2
      - uses: actions/setup-node@v4

      - name: Install dependencies
        run: pnpm install

      - name: Run integration tests
        run: pnpm test:integration
        env:
          DATABASE_URL: postgresql://postgres:test@localhost:5432/skydrop_test

  e2e-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v2
      - uses: actions/setup-node@v4

      - name: Install dependencies
        run: pnpm install

      - name: Install Playwright browsers
        run: pnpx playwright install --with-deps

      - name: Run E2E tests
        run: pnpm test:e2e

      - name: Upload test results
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: playwright-report
          path: apps/web/playwright-report/

  visual-regression:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v2
      - uses: actions/setup-node@v4

      - name: Install dependencies
        run: pnpm install

      - name: Run Percy visual tests
        run: pnpm test:visual
        env:
          PERCY_TOKEN: ${{ secrets.PERCY_TOKEN }}

  performance:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v2
      - uses: actions/setup-node@v4

      - name: Install dependencies
        run: pnpm install

      - name: Build apps
        run: pnpm build

      - name: Run Lighthouse CI
        run: pnpm lhci autorun
        env:
          LHCI_GITHUB_APP_TOKEN: ${{ secrets.LHCI_GITHUB_APP_TOKEN }}

  security:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Run OWASP ZAP scan
        uses: zaproxy/action-baseline@v0.10.0
        with:
          target: 'http://localhost:47200'

      - name: Run Snyk security scan
        uses: snyk/actions/node@master
        env:
          SNYK_TOKEN: ${{ secrets.SNYK_TOKEN }}
```

---

## Testing Tools & Setup

### Package Installation

```bash
# E2E Testing
pnpm add -D @playwright/test

# Visual Regression
pnpm add -D @percy/cli @percy/playwright

# Performance Testing
pnpm add -D @lhci/cli k6

# Accessibility Testing
pnpm add -D axe-core axe-playwright

# Security Testing
pnpm add -D snyk

# Test Utilities
pnpm add -D @faker-js/faker msw
```

### Package.json Scripts

```json
{
  "scripts": {
    "test": "turbo run test",
    "test:unit": "turbo run test:unit",
    "test:integration": "turbo run test:integration",
    "test:e2e": "turbo run test:e2e",
    "test:visual": "percy exec -- playwright test tests/e2e/visual",
    "test:perf": "lhci autorun && k6 run tests/performance/api-load-test.js",
    "test:a11y": "playwright test tests/e2e/accessibility",
    "test:security": "pnpm audit && snyk test",
    "test:all": "pnpm test && pnpm test:e2e && pnpm test:visual"
  }
}
```

---

## Summary & Checklist

### Implementation Checklist

- [ ] **E2E Testing (4-6 days)**
  - [ ] Implement 30+ E2E test scenarios
  - [ ] Cover critical user journeys
  - [ ] Test across browsers and devices
  - [ ] Add test data fixtures

- [ ] **Visual Regression (2-3 days)**
  - [ ] Set up Percy or Chromatic
  - [ ] Capture baseline screenshots
  - [ ] Add component visual tests
  - [ ] Integrate into CI/CD

- [ ] **Performance Testing (3-4 days)**
  - [ ] Configure Lighthouse CI
  - [ ] Implement k6 load tests
  - [ ] Set performance budgets
  - [ ] Add database benchmarks

- [ ] **Payment Testing (2-3 days)**
  - [ ] Test Stripe subscription flows
  - [ ] Implement webhook tests
  - [ ] Test payment failure scenarios
  - [ ] Document test card numbers

- [ ] **Accessibility Testing (2-3 days)**
  - [ ] Add axe-core integration
  - [ ] Test keyboard navigation
  - [ ] Verify WCAG 2.1 AA compliance
  - [ ] Add accessibility CI checks

- [ ] **Security Testing (3-4 days)**
  - [ ] OWASP Top 10 tests
  - [ ] Dependency scanning
  - [ ] Penetration testing
  - [ ] Security headers validation

- [ ] **CI/CD Integration (2-3 days)**
  - [ ] GitHub Actions workflows
  - [ ] Test parallelization
  - [ ] Coverage reporting
  - [ ] Automated deployments

**Total Estimated Effort:** 18-26 days (3-5 weeks)

---

**Document Maintained By:** Engineering Team
**Review Frequency:** Monthly
**Next Review:** Before production launch
