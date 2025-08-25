# SkyDrop Integration Tests

This directory contains comprehensive integration tests for SkyDrop's core dropzone search
functionality, focusing on real user scenarios and business logic.

## Test Files

### Core Business Scenarios

#### `business-scenario-flows.test.ts`

Tests complete user journeys and business logic flows:

- **Budget-conscious users** finding affordable dropzones with training
- **Seasonal planning** for year-round skydiving availability
- **Premium experience** searches with all amenities
- **Location-based discovery** for travel planning
- **Error handling** and recovery scenarios
- **International search** capabilities
- **Performance testing** with large result sets

#### `dropzone-search-scenarios.test.ts`

Comprehensive testing of search functionality:

- **Search by Location**: Country, region, city searches
- **Price Range Filtering**: Budget constraints and premium options
- **Facility Filtering**: AFF training, indoor tunnels, year-round operation
- **Geospatial Search**: Radius-based location searches
- **Combined Filters**: Multiple simultaneous filter application
- **Edge Cases**: No results, invalid inputs, API failures

#### `api-response-handling.test.ts`

Tests API communication and error handling:

- **Successful responses** with various data structures
- **Error responses** (404, 500, 429, 400, network errors)
- **Malformed responses** and data validation
- **Authentication** and session handling
- **Concurrent requests** and race conditions
- **Performance** and resilience testing

### Component Integration Tests

#### `search-filters-behavior.test.tsx`

Tests SearchFilters component integration:

- **Debounced search input** behavior
- **Real-time filter updates**
- **URL state synchronization**
- **Form validation** and error handling
- **User interaction patterns**

#### `dropzone-list-rendering.test.tsx`

Tests DropzoneList component integration:

- **Rendering with various data states**
- **Empty state handling**
- **Save/unsave functionality**
- **Performance with large datasets**
- **Accessibility compliance**

## Business Scenarios Covered

### 1. Budget-Conscious Skydiver

- **User Story**: "I want to find dropzones under $300 that offer AFF training"
- **Test Coverage**: Price filtering + facility filtering + result validation
- **Edge Cases**: No matches within budget, varying price ranges

### 2. Seasonal Planner

- **User Story**: "I want dropzones that operate year-round for flexible scheduling"
- **Test Coverage**: Seasonal availability filtering
- **Edge Cases**: Limited seasonal options, weather-dependent operations

### 3. Premium Experience Seeker

- **User Story**: "I want full-service dropzones with AFF, tunnels, and year-round operation"
- **Test Coverage**: Multiple facility filters combined
- **Edge Cases**: Very restrictive criteria, premium pricing validation

### 4. Travel Planner

- **User Story**: "I'm visiting California and want to find local dropzones"
- **Test Coverage**: Location-based search and filtering
- **Edge Cases**: International locations, special characters in place names

### 5. First-Time Skydiver

- **User Story**: "I need a dropzone with training programs and safety features"
- **Test Coverage**: AFF availability, safety-focused filtering
- **Edge Cases**: Limited training availability, beginner-friendly options

### 6. Experienced Jumper

- **User Story**: "I want dropzones with advanced facilities and varied jump options"
- **Test Coverage**: Advanced facility filtering, specialized equipment
- **Edge Cases**: Niche requirements, specialized facilities

## Test Data Strategy

### Mock Dropzones

The tests use realistic mock data representing:

- **US Dropzones**: Various states, pricing, facilities
- **International Dropzones**: Europe, different currencies
- **Budget Options**: Sub-$200 pricing
- **Premium Options**: $400+ with full amenities
- **Specialized Dropzones**: Unique facility combinations

### API Scenarios

Tests cover realistic API responses:

- **Successful responses** with 1-1000+ dropzones
- **Empty responses** for restrictive searches
- **Error responses** for system failures
- **Partial responses** for degraded service
- **Slow responses** for performance testing

## Performance Requirements

### Response Time Targets

- **Search results**: < 2 seconds for 100+ dropzones
- **Filter application**: < 500ms for immediate feedback
- **Error recovery**: < 1 second for graceful fallbacks

### Scale Testing

- **Large datasets**: 1000+ dropzones handled efficiently
- **Concurrent users**: Multiple simultaneous searches
- **Memory usage**: Controlled growth with large result sets

## Error Handling Coverage

### Network Errors

- **Connection failures**: Offline scenarios
- **Timeouts**: Slow API responses
- **Rate limiting**: API quota exceeded

### Data Errors

- **Malformed JSON**: Invalid API responses
- **Missing fields**: Incomplete dropzone data
- **Type errors**: Unexpected data types

### User Input Errors

- **Invalid filters**: Impossible combinations
- **Special characters**: Unicode, HTML entities
- **Long queries**: Stress testing search input

## Running the Tests

```bash
# Run all integration tests
npm test tests/integration/

# Run specific test suites
npm test tests/integration/business-scenario-flows.test.ts
npm test tests/integration/dropzone-search-scenarios.test.ts
npm test tests/integration/api-response-handling.test.ts

# Run with coverage
npm run test:coverage
```

## Maintenance Notes

### Adding New Scenarios

1. Create realistic mock data in test utilities
2. Follow the business scenario pattern
3. Test both success and failure paths
4. Document the user story being tested

### Performance Monitoring

- Monitor test execution time for performance regressions
- Update scale testing as user base grows
- Verify memory usage remains controlled

### API Changes

- Update mock responses when API evolves
- Maintain backward compatibility testing
- Document breaking changes impact

These tests ensure SkyDrop's search functionality works reliably for real users in real scenarios,
providing confidence in the core business functionality.
