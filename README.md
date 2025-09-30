# SkyDrop Directory

Find and compare skydiving dropzones around the world. Filter by location, pricing, AFF
availability, year-round operation, and more — with an interactive map.

## 🚀 Documentation

**The complete documentation for architecture, development, and deployment is available on our
documentation site.**

- **[Read the SkyDrop Documentation](https://your-docs-url.com)** (Once deployed)
- To run the documentation site locally, run `pnpm --filter @skydrop/docs dev`.

## Quick Start

Get SkyDrop running locally using Kubernetes in under 5 minutes:

```bash
# Install dependencies through Domavia
pnpm domavia ci bootstrap

# Generate environment from 1Password (recommended)
pnpm env:generate dev

# Build and start Kubernetes cluster
pnpm domavia setup

# Visit the application
open https://app.local.skydrop.zone:47281
```

## Tech Stack

- **Frontend**: React 19 with React Router v7 and Vite
- **Backend**: Hono API server with TypeScript
- **Infrastructure**: Kubernetes with k3d for local development
- **Styling**: Tailwind CSS v4 with Radix UI
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: Passwordless (Magic Links) & Passkeys with Lucia Auth
- **Testing**: Vitest for unit/integration, Playwright for E2E

## Prerequisites

- **Node.js** v22 (use `nvm use` to match .nvmrc)
- **pnpm** v10+ (run `corepack enable` to activate)
- **Docker** & **k3d** for local Kubernetes development
- **1Password CLI** (optional, for environment management)
