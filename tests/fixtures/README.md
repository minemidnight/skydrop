# Test Fixtures

This directory contains test data and fixtures used across different test types.

## Structure

- `sample-dropzones.csv` - Sample dropzone data for testing imports
- Additional fixture files as needed

## Usage

Test fixtures provide consistent test data that can be used across:

- Unit tests
- Integration tests
- E2E tests
- Development seeding

## Adding New Fixtures

When adding new fixture files:

1. Use descriptive names that indicate the data type
2. Keep data realistic but anonymized
3. Include both valid and edge case data
4. Document the fixture format and usage

## File Formats

- CSV files for bulk data imports
- JSON files for structured test data
- SQL files for database fixtures
- Image files for upload testing

## Best Practices

- Keep fixture data minimal but representative
- Use consistent naming conventions
- Version control all fixture files
- Avoid sensitive or real user data
