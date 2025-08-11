# Technology Stack & Build System

## Build System

- **Monorepo**: Turborepo with pnpm workspaces
- **Package Manager**: pnpm 10.14.0 (managed via corepack)
- **Node.js**: v24 (specified in .nvmrc)
- **TypeScript**: 5.9.2 across all packages

## Frontend Stack

- **Framework**: Next.js 15 with App Router and Turbopack
- **Styling**: Tailwind CSS v4
- **State Management**: Zustand
- **Forms**: React Hook Form with Zod validation
- **Maps**: React Leaflet with clustering support
- **UI Components**: Custom component library (@skydrop/ui)

## Backend & Database

- **Database**: PostgreSQL with Prisma ORM
- **Caching**: Redis (ioredis)
- **API**: Next.js API routes
- **Validation**: Zod for runtime type checking

## Infrastructure

- **Containerization**: Docker with multi-stage builds
- **Orchestration**: Kubernetes (k3d for local development)
- **CLI**: Custom SkyDrop CLI for all operations
- **Reverse Proxy**: Traefik for local development

## Testing Framework

- **Unit Tests**: Vitest with Testing Library
- **Integration Tests**: Vitest with separate config
- **E2E Tests**: Playwright
- **Coverage**: @vitest/coverage-v8

## Development Tools

- **Linting**: ESLint 9 with custom config
- **Formatting**: Prettier
- **Git Hooks**: Husky with lint-staged
- **Commits**: Conventional commits with commitizen
- **Security**: audit-ci, custom secret scanning

## Common Commands

```bash
# Setup & Development
pnpm install                    # Install dependencies
skydrop setup --force          # Complete environment setup
skydrop status                  # Check system health
skydrop logs --follow          # Monitor logs

# Build & Test
pnpm build                      # Build all packages
pnpm dev                        # Start development servers
pnpm test                       # Run unit tests
pnpm test:integration           # Run integration tests
pnpm test:e2e                   # Run E2E tests
pnpm test:all                   # Run all tests

# Code Quality
pnpm lint                       # Lint all packages
pnpm typecheck                  # Type check all packages
pnpm format                     # Format code
pnpm format:check               # Check formatting

# Database
pnpm prisma generate            # Generate Prisma client
pnpm prisma migrate dev         # Run migrations
pnpm prisma db seed             # Seed database

# Security & Maintenance
pnpm audit                      # Security audit
pnpm audit:secrets              # Custom secret scanning
pnpm syncpack:check             # Check dependency versions
pnpm syncpack:fix               # Fix dependency mismatches
```

## Package Structure

- `@skydrop/web` - Main Next.js application
- `@skydrop/cli` - Infrastructure management CLI
- `@skydrop/ui` - Shared UI components
- `@skydrop/types` - Shared TypeScript types
- `@skydrop/utils` - Shared utilities
- `@skydrop/secrets` - Secret management utilities
- `@skydrop/shared` - Shared business logic
- `@skydrop/eslint-config` - Shared ESLint configuration
- `@skydrop/tsconfig` - Shared TypeScript configurations