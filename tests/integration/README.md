# Integration Tests

This directory contains integration tests that test the interaction between multiple components, services, and the database.

## Structure

- `api-keys-management.test.ts` - Tests for API key management functionality
- `auth-saved-lists.test.ts` - Tests for authentication and saved lists integration
- `currency-pricing.test.ts` - Tests for currency conversion and pricing systems
- `database-schema.test.ts` - Tests for database schema and relationships
- `operator-submissions.test.ts` - Tests for dropzone submission workflows
- `reviews-ratings.test.ts` - Tests for review and rating systems
- `weather-seasonality.test.ts` - Tests for weather data integration
- And more...

## Running Integration Tests

```bash
# Run all integration tests
pnpm test:integration

# Run specific test file
pnpm test:integration currency-pricing.test.ts
```

## Prerequisites

Integration tests require:
- A test database (PostgreSQL)
- Proper environment variables set
- Generated Prisma client

## Database Setup

Integration tests use a separate test database to avoid affecting development data:

```bash
# Set up test database
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/skydrop_test"

# Generate Prisma client
npx prisma generate

# Run migrations on test database
npx prisma migrate deploy
```

## Writing Integration Tests

Integration tests should:
- Test real database interactions
- Test API endpoints end-to-end
- Test service integrations
- Clean up test data after each test
- Use realistic test scenarios

## Test Data Management

- Use `beforeEach` and `afterEach` hooks to manage test data
- Create isolated test data for each test
- Clean up created data to avoid test pollution