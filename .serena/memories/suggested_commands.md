# Essential Development Commands

## Development Setup
```bash
# Install dependencies
pnpm install

# Set up local Kubernetes infrastructure
pnpm run setup

# Generate Prisma client and run migrations
pnpm prisma generate
pnpm prisma migrate dev --name init

# Seed database with sample data
pnpm prisma db seed

# Start development server
pnpm dev
```

## Daily Development
```bash
# Development server with Turbopack
pnpm dev

# Type checking
pnpm typecheck

# Linting
pnpm lint

# Unit tests
pnpm test

# Unit tests with UI
pnpm test:ui

# Test coverage
pnpm test:coverage

# End-to-end tests
pnpm test:e2e

# Build production
pnpm build
```

## Database Operations
```bash
# Generate Prisma client after schema changes
pnpm prisma generate

# Create new migration
pnpm prisma migrate dev --name <migration_name>

# Reset database (development only)
pnpm prisma migrate reset

# Seed database
pnpm prisma db seed

# Import CSV data
pnpm tsx scripts/import-dropzones.ts tests/fixtures/sample-dropzones.csv
```

## Production/Deployment
```bash
# Build and start production server
pnpm build && pnpm start

# Deploy to Kubernetes
pnpm run deploy

# Check deployment status
pnpm run status

# View logs
pnpm run logs
```