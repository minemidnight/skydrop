# Project Structure & Organization

## Monorepo Layout

```
skydrop-monorepo/
├── packages/                   # Core application packages
│   ├── web/                   # Main Next.js application
│   ├── cli/                   # SkyDrop infrastructure CLI
│   ├── ui/                    # Shared UI component library
│   ├── types/                 # Shared TypeScript types
│   ├── utils/                 # Shared utility functions
│   ├── secrets/               # Secret management utilities
│   ├── shared/                # Shared business logic
│   ├── eslint-config/         # Shared ESLint configurations
│   └── tsconfig/              # Shared TypeScript configurations
├── infrastructure/            # Kubernetes manifests and deployment configs
├── docs/                      # Documentation site (Next.js)
├── tests/                     # Centralized test suites
│   ├── e2e/                  # End-to-end tests (Playwright)
│   ├── integration/          # Integration tests
│   ├── unit/                 # Unit tests
│   ├── fixtures/             # Test data and fixtures
│   └── utils/                # Test utilities and helpers
└── scripts/                   # Build and utility scripts
```

## Key Directories

### `/packages/web` - Main Application
- **`src/app/`** - Next.js App Router pages and layouts
- **`src/components/`** - React components
- **`src/lib/`** - Application utilities and configurations
- **`prisma/`** - Database schema and migrations
- **`public/`** - Static assets

### `/packages/cli` - Infrastructure CLI
- **`src/`** - CLI source code
- **`dist/`** - Built CLI executable
- Binary name: `skydrop` (alias: `sd`)

### `/infrastructure` - Deployment Configs
- **`local/`** - k3d local development setup
- **`production/`** - Production Kubernetes manifests
- **`docs/`** - Infrastructure documentation

### `/tests` - Testing Structure
- **`e2e/`** - Playwright end-to-end tests
- **`integration/`** - Cross-package integration tests
- **`unit/`** - Package-specific unit tests
- **`fixtures/`** - Sample data (CSV files, etc.)

## Naming Conventions

### Packages
- All packages use `@skydrop/` namespace
- Package names are lowercase with hyphens
- Internal dependencies use `workspace:*` protocol

### Files & Directories
- **Components**: PascalCase (e.g., `DropzoneCard.tsx`)
- **Pages**: lowercase with hyphens (e.g., `dropzone-details`)
- **Utilities**: camelCase (e.g., `formatCurrency.ts`)
- **Types**: PascalCase with `.types.ts` suffix
- **Tests**: Match source file with `.test.ts` or `.spec.ts`

### Git & Commits
- **Branches**: `feature/`, `fix/`, `chore/` prefixes
- **Commits**: Conventional commits format
- **PRs**: Descriptive titles with issue references

## Configuration Files

### Root Level
- **`turbo.json`** - Turborepo build configuration
- **`pnpm-workspace.yaml`** - Workspace package definitions
- **`.nvmrc`** - Node.js version specification
- **`tsconfig.json`** - Root TypeScript configuration

### Package Level
- Each package has its own `package.json`, `tsconfig.json`
- Shared configs extend from `@skydrop/tsconfig`
- ESLint configs extend from `@skydrop/eslint-config`

## Development Workflow

1. **Setup**: Use `skydrop setup --force` for complete environment
2. **Development**: Run `pnpm dev` for all packages or target specific ones
3. **Testing**: Use appropriate test commands based on scope
4. **Building**: `pnpm build` builds all packages in dependency order
5. **Deployment**: Infrastructure managed through SkyDrop CLI

## Import Patterns

### Internal Packages
```typescript
import { Button } from '@skydrop/ui'
import { DropzoneType } from '@skydrop/types'
import { formatCurrency } from '@skydrop/utils'
```

### Relative Imports
- Use relative imports within the same package
- Prefer absolute imports from `src/` for deep nesting
- Keep imports organized: external, internal packages, relative

## Environment Management

- **`.env.example`** - Template for environment variables
- **`.env`** - Local development environment (gitignored)
- **Kubernetes secrets** - Production environment variables
- **CLI management** - Use `skydrop` CLI for environment operations