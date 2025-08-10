# Unit Tests

This directory contains unit tests for individual functions, components, and modules.

## Structure

- `accessibility-seo.test.ts` - Tests for accessibility and SEO utilities
- `currency.test.ts` - Tests for currency formatting and conversion functions
- `geo.test.ts` - Tests for geographical calculations and utilities
- `map-clustering.test.ts` - Tests for map clustering algorithms
- `validation.test.ts` - Tests for form validation functions

## Running Unit Tests

```bash
# Run all unit tests
pnpm test:unit

# Run specific test file
pnpm test:unit currency.test.ts

# Run with coverage
pnpm test:coverage
```

## Writing Unit Tests

Unit tests should:
- Test individual functions in isolation
- Use mocks for external dependencies
- Focus on testing business logic
- Have fast execution times
- Be deterministic and reliable

## Test Utilities

Use the shared utilities from `../utils/unit-test-helpers.ts` for common testing patterns like mocking and data generation.