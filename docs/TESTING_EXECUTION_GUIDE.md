# Testing Execution Guide

## Quick Reference

### Run All Tests

```bash
# All tests across the monorepo
pnpm test

# Unit tests only
pnpm test:unit

# Integration tests only
pnpm test:integration

# E2E tests only
pnpm test:e2e
```

### Run Specific Test Suites

```bash
# API tests
pnpm --filter @skydrop/api test

# Web tests
pnpm --filter @skydrop/web test

# Specific test file
pnpm --filter @skydrop/web vitest run tests/unit/DropzoneList.test.tsx
```

### E2E Tests with Playwright

```bash
# All E2E tests
pnpm --filter @skydrop/web test:e2e

# Specific browser
pnpm --filter @skydrop/web playwright test --project=chromium

# Headed mode (see browser)
pnpm --filter @skydrop/web playwright test --headed

# Debug mode
pnpm --filter @skydrop/web playwright test --debug

# Specific test file
pnpm --filter @skydrop/web playwright test tests/e2e/critical-paths/search-and-discover.spec.ts

# Generate report
pnpm --filter @skydrop/web playwright show-report
```

### Performance Testing

```bash
# Lighthouse CI (requires built app running)
pnpm --filter @skydrop/web dev & # Start dev server
npx @lhci/cli autorun

# k6 Load Testing (requires API running)
pnpm --filter @skydrop/api dev & # Start API
k6 run tests/performance/api-load-test.js
```

### Accessibility Testing

```bash
# Included in E2E test suite
pnpm --filter @skydrop/web playwright test tests/e2e/accessibility/
```

### Coverage Reports

```bash
# Generate coverage
pnpm test -- --coverage

# View coverage report
open coverage/index.html
```

## Test Organization

### API Tests (`apps/api/tests/`)

```
tests/
├── fixtures/
│   └── test-data.ts          # Centralized test data
├── helpers/
│   └── test-helpers.ts       # Test utilities
├── integration/
│   ├── auth/                 # Authentication tests
│   ├── dropzones/            # Dropzone feature tests
│   ├── management/           # Admin/management tests
│   ├── payments/             # Payment/Stripe tests
│   ├── submissions/          # Submission workflow tests
│   └── system/               # System-level tests
└── unit/
    ├── dropzone-transformers.test.ts
    └── config/
```

### Web Tests (`apps/web/tests/`)

```
tests/
├── e2e/
│   ├── critical-paths/       # Core user flows
│   ├── authentication/       # Auth flows
│   ├── user-journeys/        # Complete user stories
│   ├── responsive/           # Mobile/tablet tests
│   ├── accessibility/        # WCAG compliance
│   └── performance/          # Performance tests
├── integration/
│   ├── business-scenario-flows.test.ts
│   ├── api-response-handling.test.ts
│   └── saved-dropzones/      # Saved dropzones suite
└── unit/
    ├── DropzoneList.test.tsx
    ├── SearchFilters.test.tsx
    └── auth.test.tsx
```

## CI/CD Integration

### GitHub Actions Workflows

Located in `.github/workflows/`:

- `test.yml` - Runs on every push/PR
- `deploy.yml` - Runs on push to main

### Local CI Simulation

```bash
# Run what CI runs
pnpm install --frozen-lockfile
pnpm --filter @skydrop/db run db:generate
pnpm run typecheck
pnpm run lint
pnpm run build
pnpm test
pnpm test:e2e --project=chromium
```

## Test Data Management

### Fixtures

Use centralized test data from `apps/api/tests/fixtures/test-data.ts`:

```typescript
import { TEST_DROPZONES, TEST_USERS } from '../fixtures/test-data';

const dropzone = await createTestDropzone(TEST_DROPZONES.california);
const user = await createTestUser(TEST_USERS.regular.role);
```

### Test Helpers

Use helper functions from `apps/api/tests/helpers/test-helpers.ts`:

```typescript
import { setupTestContext, teardownTestContext } from '../helpers/test-helpers';

const { user, dropzone, session } = await setupTestContext('USER');

// ... run tests

await teardownTestContext(user.id, dropzone.id);
```

### Database Cleanup

Tests automatically clean up using:

1. `beforeEach` - Set up test data
2. `afterEach` - Clean up test data
3. `globalTeardown` - Clean up test database

## Debugging Tests

### Debugging E2E Tests

```bash
# Run with debug UI
pnpm --filter @skydrop/web playwright test --debug

# Run with trace
pnpm --filter @skydrop/web playwright test --trace on

# View trace
pnpm --filter @skydrop/web playwright show-trace trace.zip
```

### Debugging Unit Tests

```bash
# Run specific test
pnpm --filter @skydrop/api vitest run tests/unit/specific.test.ts

# Watch mode
pnpm --filter @skydrop/api vitest watch

# UI mode
pnpm --filter @skydrop/api vitest --ui
```

## Performance Benchmarks

### Target Metrics

| Metric | Target | Measurement |
|--------|--------|-------------|
| Homepage Load | < 2s | Lighthouse |
| API Response | < 500ms | k6 |
| Search Results | < 1s | Lighthouse |
| Detail Page | < 2s | Lighthouse |
| Test Suite | < 5min | CI |

### Running Performance Tests

1. **Start services:**
   ```bash
   pnpm dev
   ```

2. **Run Lighthouse:**
   ```bash
   npx @lhci/cli autorun
   ```

3. **Run k6 load tests:**
   ```bash
   k6 run tests/performance/api-load-test.js
   ```

## Accessibility Standards

### WCAG 2.1 AA Compliance

All tests check for:

- ✅ Keyboard navigation
- ✅ Screen reader compatibility
- ✅ Color contrast ratios
- ✅ Form labels and ARIA attributes
- ✅ Semantic HTML structure

### Running Accessibility Tests

```bash
pnpm --filter @skydrop/web playwright test tests/e2e/accessibility/
```

## Troubleshooting

### Tests Hang

If tests hang indefinitely:

1. Check test timeouts in `vitest.config.ts`
2. Ensure database connections close
3. Check for force-exit timeout in `globalTeardown.ts`

### E2E Tests Fail

1. Ensure dev server is running
2. Check Playwright browsers are installed: `pnpm --filter @skydrop/web exec playwright install`
3. Run in headed mode to see browser: `playwright test --headed`

### Database Errors

1. Ensure Prisma clients are generated: `pnpm --filter @skydrop/db run db:generate`
2. Check DATABASE_URL environment variable
3. Verify test database is clean: delete `apps/api/tests/test.db`

## Best Practices

### Writing Tests

1. **Use descriptive test names:**
   ```typescript
   test('user can save dropzone and view in saved list', async () => {
     // ...
   });
   ```

2. **Follow AAA pattern:**
   ```typescript
   // Arrange
   const user = await createTestUser();

   // Act
   const result = await someAction();

   // Assert
   expect(result).toBe(expected);
   ```

3. **Clean up after tests:**
   ```typescript
   afterEach(async () => {
     await cleanupTestData();
   });
   ```

### Test Coverage

Maintain 80%+ coverage:

```bash
pnpm test -- --coverage
```

View coverage report:

```bash
open coverage/index.html
```

## Continuous Improvement

### Adding New Tests

1. Create test file in appropriate directory
2. Follow existing patterns
3. Add to CI workflow if needed
4. Update this guide

### Updating Tests

1. Keep tests independent
2. Use test helpers
3. Document complex test scenarios
4. Maintain test data fixtures

## Support

For issues or questions:

1. Check this guide
2. Review existing tests for examples
3. Check CI logs for failures
4. Update documentation when you solve problems
