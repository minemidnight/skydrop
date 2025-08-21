# Test Utilities

This directory contains shared utilities and helpers used across different test types.

## Structure

- `test-helpers.ts` - E2E test utilities and helpers (Playwright-based)
- `unit-test-helpers.ts` - Unit test utilities and mocking helpers (Vitest-based)

## E2E Test Helpers (`test-helpers.ts`)

Provides the `TestHelpers` class with methods for:

- Map interactions and waiting for map loads
- Form submissions and user interactions
- Navigation and URL handling
- Screenshot capture and debugging
- Mobile/desktop viewport switching

Usage:

```typescript
import { createTestHelpers } from '../utils/test-helpers';

test('example test', async ({ page }) => {
  const helpers = createTestHelpers(page);
  await helpers.waitForMapLoad();
  await helpers.searchDropzones('California');
});
```

## Unit Test Helpers (`unit-test-helpers.ts`)

Provides utilities for:

- Mocking fetch requests and APIs
- Creating mock data objects
- Mocking browser APIs (localStorage, location)
- Test data generation
- Mock management and cleanup

Usage:

```typescript
import { mockFetch, createMockDropzone } from '../utils/unit-test-helpers';

test('example unit test', () => {
  const mockData = createMockDropzone({ name: 'Test DZ' });
  mockFetch(mockData);
  // Test your function
});
```

## Adding New Utilities

When adding new test utilities:

1. Choose the appropriate file based on test type
2. Make utilities reusable and well-documented
3. Include TypeScript types for better IDE support
4. Add examples in comments or README

## Best Practices

- Keep utilities focused and single-purpose
- Use consistent naming conventions
- Provide good TypeScript types
- Include error handling where appropriate
- Document complex utilities with examples
