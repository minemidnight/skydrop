# SkyDrop Web Testing Strategy

## Testing Philosophy

We follow a comprehensive testing strategy with tests co-located with the code they test:

- **Unit Tests**: Test individual functions, components, and modules in isolation
- **Integration Tests**: Test how different parts of the system work together
- **End-to-End Tests**: Test complete user workflows from browser perspective
- **API Tests**: Test API endpoints and business logic
- **Component Tests**: Test React components with user interactions

## Directory Structure

```
packages/web/
├── __tests__/              # Unit tests co-located with source
│   ├── components/         # React component unit tests
│   ├── lib/               # Utility function tests
│   ├── api/               # API route unit tests
│   └── hooks/             # Custom hook tests
├── tests/                 # Higher-level tests
│   ├── integration/       # Integration tests
│   ├── e2e/              # End-to-end tests (Playwright)
│   ├── fixtures/         # Test data and mock data
│   └── utils/            # Test utilities and helpers
└── src/                  # Source code
    ├── components/       # React components
    ├── lib/             # Utility functions
    ├── app/             # Next.js app router
    └── hooks/           # Custom hooks
```

## Test Types & When to Use

### 1. Unit Tests (`__tests__/`)

**Location**: Co-located with source code **Purpose**: Test individual functions, components, hooks
in isolation **Tools**: Vitest + Testing Library **Examples**:

- `__tests__/lib/currency.test.ts` - Test currency formatting functions
- `__tests__/components/DropzoneCard.test.tsx` - Test component rendering
- `__tests__/hooks/useAuth.test.ts` - Test custom hook behavior

### 2. Integration Tests (`tests/integration/`)

**Purpose**: Test how multiple parts work together **Examples**:

- Database + API integration
- Authentication flow
- Payment processing
- Email systems

### 3. End-to-End Tests (`tests/e2e/`)

**Purpose**: Test complete user workflows **Tools**: Playwright **Examples**:

- User registration and login
- Searching and saving dropzones
- Subscription purchase flow
- Admin panel operations

### 4. API Tests (`__tests__/api/`)

**Purpose**: Test API endpoints and business logic **Examples**:

- Authentication endpoints
- CRUD operations
- Webhook handling
- Rate limiting

## Running Tests

```bash
# Unit tests (fast, run frequently)
pnpm test                    # All unit tests
pnpm test:watch             # Watch mode for development
pnpm test:coverage          # With coverage report

# Integration tests (slower, run before commits)
pnpm test:integration       # All integration tests

# End-to-end tests (slowest, run before releases)
pnpm test:e2e              # All e2e tests
pnpm test:e2e:headed       # With browser UI visible

# All tests
pnpm test:all              # Run everything
```

## Test Configuration

### Vitest Configuration

- **Unit tests**: `vitest.config.ts`
- **Integration tests**: `vitest.integration.config.ts`

### Playwright Configuration

- **E2E tests**: `playwright.config.ts`

## Writing Good Tests

### Unit Tests

```typescript
// __tests__/lib/currency.test.ts
import { describe, it, expect } from 'vitest';
import { formatCurrency } from '@/lib/currency';

describe('formatCurrency', () => {
  it('formats USD currency correctly', () => {
    expect(formatCurrency(1234, 'USD')).toBe('$12.34');
  });

  it('handles zero values', () => {
    expect(formatCurrency(0, 'USD')).toBe('$0.00');
  });
});
```

### Component Tests

```typescript
// __tests__/components/DropzoneCard.test.tsx
import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { DropzoneCard } from '@/components/DropzoneCard'

describe('DropzoneCard', () => {
  it('displays dropzone information', () => {
    const dropzone = {
      id: '1',
      name: 'Test Dropzone',
      country: 'USA',
      priceTandem: 25000 // $250.00
    }

    render(<DropzoneCard dropzone={dropzone} />)

    expect(screen.getByText('Test Dropzone')).toBeInTheDocument()
    expect(screen.getByText('$250.00')).toBeInTheDocument()
  })
})
```

### Integration Tests

```typescript
// tests/integration/auth-flow.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { testDb } from '../utils/test-db';

describe('Authentication Flow', () => {
  beforeEach(async () => {
    await testDb.reset();
  });

  it('creates user account with magic link', async () => {
    // Test complete auth flow
    const response = await fetch('/api/auth/magic-link', {
      method: 'POST',
      body: JSON.stringify({ email: 'test@example.com' }),
    });

    expect(response.ok).toBe(true);
    // Verify email was sent, token created, etc.
  });
});
```

### E2E Tests

```typescript
// tests/e2e/subscription-flow.spec.ts
import { test, expect } from '@playwright/test';

test('user can subscribe to pro plan', async ({ page }) => {
  await page.goto('/subscribe');

  // Click on Pro plan
  await page.click('[data-testid="pro-plan-button"]');

  // Fill payment form
  await page.fill('[data-testid="email"]', 'test@example.com');
  await page.fill('[data-testid="card-number"]', '4242424242424242');

  // Submit and verify success
  await page.click('[data-testid="subscribe-button"]');
  await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
});
```

## Test Data Management

### Fixtures (`tests/fixtures/`)

- **Static data**: CSV files, JSON fixtures
- **Mock data**: Reusable test data generators
- **Database seeds**: Test database setup

### Test Utilities (`tests/utils/`)

- **Database helpers**: Setup/teardown, data creation
- **API helpers**: Request builders, response validators
- **Component helpers**: Render utilities, custom matchers

## Best Practices

### 1. Test Naming

- Describe what the test does: `"formats currency with correct symbol"`
- Use consistent patterns: `"should [expected behavior] when [condition]"`

### 2. Test Organization

- Group related tests with `describe` blocks
- Use `beforeEach`/`afterEach` for setup/cleanup
- Keep tests independent and isolated

### 3. Assertions

- Use specific assertions: `toHaveLength(3)` vs `toBeTruthy()`
- Test behavior, not implementation details
- Verify both positive and negative cases

### 4. Mocking

- Mock external dependencies (APIs, databases)
- Don't mock what you're testing
- Use realistic mock data

### 5. Performance

- Keep unit tests fast (< 100ms each)
- Use `test.concurrent` for independent tests
- Parallelize test suites when possible

## CI/CD Integration

Tests run automatically on:

- **Pull Requests**: Unit + Integration tests
- **Main Branch**: All tests including E2E
- **Releases**: Full test suite + performance tests

## Coverage Goals

- **Unit Tests**: 80%+ line coverage
- **Integration Tests**: Cover all API endpoints
- **E2E Tests**: Cover all critical user paths

## Debugging Tests

```bash
# Debug specific test
pnpm test --reporter=verbose currency.test.ts

# Debug with browser (E2E)
pnpm test:e2e --headed --debug

# Generate coverage report
pnpm test:coverage
open coverage/index.html
```
