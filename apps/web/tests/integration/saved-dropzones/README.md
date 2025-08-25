# Saved Dropzones Test Suite

This comprehensive test suite covers all aspects of the saved dropzones functionality, from
anonymous browsing to registered user persistent saves.

## Test Suite Overview

The test suite consists of 8 main test files that cover the complete user journey and technical
implementation:

### 1. **guest-saves.test.ts** - Session-Based Guest User Functionality

- Anonymous user saves dropzones to session
- Session expiration and cleanup
- Multiple dropzones in same session
- Performance testing with session-based storage

### 2. **registered-user-saves.test.ts** - Authenticated User Persistence

- Database-persistent saves for registered users
- Cross-session persistence
- User authorization and privacy
- Bulk operations and performance optimization

### 3. **session-to-user-migration.test.ts** - Migration Flow

- Guest saves transfer when user registers/logs in
- Conflict handling (overlapping saves)
- Atomic migration transactions
- Error recovery during migration

### 4. **toggle-functionality.test.ts** - Save/Unsave Operations

- Save dropzone when not previously saved
- Unsave dropzone when already saved
- Concurrent toggle operations
- Authentication and validation

### 5. **saved-list-display.test.ts** - UI List Management

- Empty state handling
- Pagination and filtering
- Bulk removal operations
- Real-time updates and synchronization

### 6. **api-endpoints.test.ts** - Backend API Testing

- `/api/saved` GET endpoint
- `/api/saved/toggle` POST endpoint
- Authentication and authorization
- Rate limiting and performance

### 7. **frontend-components.test.tsx** - React Component Testing

- Optimistic UI updates
- Error handling and rollback
- Loading states and user feedback
- Accessibility compliance

### 8. **error-handling.test.ts** - Edge Cases and Data Consistency

- Database constraint violations
- Network failures and timeouts
- Transaction rollbacks
- Data integrity and corruption recovery

## Key Features Tested

### User Scenarios

- ✅ **Guest User Saves**: Anonymous user saves dropzones to session
- ✅ **Registered User Saves**: Authenticated user saves to persistent storage
- ✅ **Session to User Migration**: Guest saves transfer when user logs in
- ✅ **Save/Unsave Toggle**: Add and remove dropzones from favorites
- ✅ **Saved List Display**: View all saved dropzones in profile
- ✅ **Cross-Session Persistence**: Saved dropzones persist across logins
- ✅ **Bulk Operations**: Remove multiple saved dropzones

### Technical Implementation

- ✅ Database schema validation and constraints
- ✅ API endpoint functionality and security
- ✅ Frontend optimistic updates
- ✅ Error handling and data consistency
- ✅ Performance optimization
- ✅ Accessibility compliance

## Database Schema

The tests validate the following database structure:

```prisma
model SavedDropzone {
  id         String   @id @default(cuid())
  sessionId  String?  // For guest users
  userId     String?  // For registered users
  dropzoneId String
  createdAt  DateTime @default(now())

  session  Session? @relation(fields: [sessionId], references: [id], onDelete: Cascade)
  user     User?    @relation(fields: [userId], references: [id], onDelete: Cascade)
  dropzone Dropzone @relation(fields: [dropzoneId], references: [id], onDelete: Cascade)

  @@unique([sessionId, dropzoneId])
  @@unique([userId, dropzoneId])
}
```

## API Endpoints Tested

### GET /api/saved

- Returns saved dropzones for authenticated user
- Includes complete dropzone information
- Ordered by most recently saved

### POST /api/saved/toggle

- Toggles save status for a dropzone
- Returns `{ saved: boolean }`
- Handles authentication and validation

## Running the Tests

### Prerequisites

```bash
# Install dependencies
npm install

# Set up test database
npm run db:test:setup
```

### Run All Tests

```bash
# Run complete saved dropzones test suite
npm test apps/web/tests/integration/saved-dropzones

# Run specific test file
npm test apps/web/tests/integration/saved-dropzones/guest-saves.test.ts
```

### Test Coverage

```bash
# Generate coverage report
npm run test:coverage saved-dropzones
```

## Test Data Management

### Setup and Teardown

Each test file manages its own test data with proper cleanup:

```typescript
beforeEach(async () => {
  // Create test users, dropzones, sessions
});

afterEach(async () => {
  // Clean up test data in proper order
  await prisma.savedDropzone.deleteMany(...);
  await prisma.session.deleteMany(...);
  await prisma.dropzone.deleteMany(...);
  await prisma.user.deleteMany(...);
});
```

### Test Isolation

- Each test creates its own unique test data
- No shared state between tests
- Proper cleanup prevents test interference

## Performance Benchmarks

The test suite includes performance validation:

- **Save Operation**: < 50ms
- **Retrieve Saves**: < 50ms
- **Delete Operation**: < 50ms
- **Bulk Operations**: < 1000ms
- **Migration Process**: < 500ms

## Error Scenarios Covered

### Database Errors

- Unique constraint violations
- Foreign key constraint violations
- Transaction rollbacks
- Connection timeouts

### Network Errors

- API call failures
- Network timeouts
- Intermittent connectivity

### User Errors

- Invalid input data
- Unauthorized access attempts
- Concurrent operation conflicts

### System Errors

- Memory limits
- Query result size limits
- Resource exhaustion

## Accessibility Testing

Frontend component tests include:

- ARIA labels and roles
- Keyboard navigation
- Screen reader compatibility
- Focus management
- Visual feedback

## Security Testing

Tests validate:

- User data isolation
- Session security
- Input sanitization
- Authorization checks
- Cross-user data access prevention

## Integration with CI/CD

### Test Configuration

```json
{
  "testMatch": ["**/tests/integration/saved-dropzones/**/*.test.{ts,tsx}"],
  "testEnvironment": "node",
  "setupFilesAfterEnv": ["<rootDir>/tests/setup.ts"]
}
```

### Database Setup for CI

```bash
# Set up test database in CI
export DATABASE_URL="postgresql://test:test@localhost:5432/test_db"
npx prisma migrate deploy
npx prisma db seed
```

## Test Metrics and Reporting

### Coverage Goals

- **Statements**: > 90%
- **Branches**: > 85%
- **Functions**: > 90%
- **Lines**: > 90%

### Test Report Sections

1. **Unit Test Results**: Individual component testing
2. **Integration Results**: End-to-end workflow validation
3. **Performance Metrics**: Response time and throughput
4. **Error Handling**: Exception and edge case coverage

## Development Guidelines

### Adding New Tests

1. Follow existing naming conventions
2. Include proper setup/teardown
3. Test both success and failure cases
4. Add performance validation
5. Include accessibility checks

### Best Practices

- Use descriptive test names
- Test one scenario per test case
- Include proper error messages
- Mock external dependencies
- Validate data consistency

## Troubleshooting

### Common Issues

**Database Connection Errors**

```bash
# Check database status
npm run db:status

# Reset test database
npm run db:test:reset
```

**Test Data Conflicts**

```bash
# Clean up orphaned test data
npm run db:test:cleanup
```

**Performance Test Failures**

- Check system resources
- Verify database indexing
- Review query optimization

## Contributing

When adding new saved dropzones functionality:

1. Add corresponding tests in appropriate file
2. Update this README if new test categories added
3. Ensure all existing tests still pass
4. Add performance benchmarks for new operations
5. Include error handling test cases

## Related Documentation

- [Database Schema Documentation](../../packages/db/README.md)
- [API Documentation](../../apps/api/README.md)
- [Frontend Components](../../apps/web/README.md)
- [Authentication Flow](../../docs/authentication.md)

---

This test suite ensures comprehensive coverage of the saved dropzones functionality, providing
confidence in the reliability, performance, and user experience of this critical feature.
