# End-to-End Tests

This directory contains end-to-end tests that test the complete user workflows using Playwright.

## Structure

- `admin.spec.ts` - Tests for admin panel functionality
- `api.spec.ts` - Tests for API endpoints from user perspective
- `auth.spec.ts` - Tests for authentication flows
- `comprehensive.spec.ts` - Comprehensive user journey tests
- `home.spec.ts` - Tests for homepage functionality
- `utils/test-helpers.ts` - Shared utilities for e2e tests

## Running E2E Tests

```bash
# Run all e2e tests
pnpm test:e2e

# Run specific test file
pnpm test:e2e admin.spec.ts

# Run in headed mode (see browser)
pnpm test:e2e --headed

# Run in debug mode
pnpm test:e2e --debug
```

## Prerequisites

E2E tests require:

- Application running on test server
- Test database with seed data
- Proper environment configuration

## Test Environment

E2E tests run against a real application instance:

- Development: `http://localhost:47200`
- CI: Production-like environment

## Writing E2E Tests

E2E tests should:

- Test complete user workflows
- Use realistic user interactions
- Test across different browsers (in CI)
- Include accessibility checks
- Handle loading states and async operations

## Test Utilities

Use the `TestHelpers` class from `utils/test-helpers.ts` for common operations:

- Map interactions
- Form submissions
- Navigation helpers
- Wait utilities

## Best Practices

- Use data-testid attributes for reliable element selection
- Wait for loading states to complete
- Test both happy path and error scenarios
- Include mobile viewport testing
- Take screenshots on failures for debugging
