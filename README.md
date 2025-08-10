# SkyDrop Directory

Find and compare skydiving dropzones around the world. Filter by location, pricing, AFF availability, year-round operation, and more — with an interactive map.

## Architecture

SkyDrop is built with modern web technologies and cloud-native infrastructure:

- **Frontend**: Next.js 15 with App Router, TypeScript, Tailwind CSS
- **Backend**: Prisma ORM with PostgreSQL database
- **Infrastructure**: Kubernetes-native with local development support
- **Testing**: Comprehensive test suite with Vitest, Testing Library, and Playwright
- **Validation**: Zod for runtime type checking and data validation

## Prerequisites

- **Node.js** v24 (use `nvm use` to match .nvmrc)
- **pnpm** 10.14.0 (managed via corepack - run `corepack enable`)
- **Docker Desktop** or Docker Engine
- **kubectl** CLI tool
- **k3d** for local Kubernetes

## Quick Start

SkyDrop uses a unified CLI for all development and infrastructure operations. Get started in minutes:

```bash
# Install dependencies
pnpm install

# Complete setup (installs CLI, sets up cluster, database, and application)
pnpm sd setup

# Start development
pnpm sd deploy --watch
```

Access your local environment:

- **Application**: <https://app.local.skydrop.dev>
- **Admin Panel**: <https://admin.local.skydrop.dev>
- **Documentation**: <https://docs.local.skydrop.dev>
- **Traefik Dashboard**: <https://traefik.local.skydrop.dev>

## CLI Commands

The SkyDrop CLI (`sd` or `skydrop`) provides all necessary operations:

```bash
# Infrastructure Management
sd setup              # Complete environment setup
sd cluster start      # Start Kubernetes cluster
sd cluster stop       # Stop cluster
sd cluster reset      # Reset cluster state

# Application Operations  
sd deploy              # Deploy application
sd deploy --watch      # Deploy with file watching
sd status              # Check system health
sd logs                # View application logs
sd logs --follow       # Follow logs in real-time

# Utilities
sd token               # Generate authentication token
sd reset               # Safe reset with confirmations
sd docs                # Open documentation
```

## Development Workflow

1. **Initial Setup**: Run `sd setup` to configure your complete development environment
2. **Daily Development**: Use `sd deploy --watch` for hot-reloading development
3. **Health Checks**: Use `sd status` to verify all services are running
4. **Debugging**: Use `sd logs` to troubleshoot issues

## Database Operations

Database operations are integrated into the CLI workflow:

```bash
# Database is automatically set up during 'sd setup'
# Manual operations if needed:
pnpm prisma generate           # Generate Prisma client
pnpm prisma migrate dev        # Run migrations
pnpm prisma db seed           # Seed database
```

## Testing

Comprehensive testing across all levels:

```bash
# Unit tests
pnpm test

# Integration tests  
pnpm test:integration

# End-to-end tests
pnpm test:e2e

# All tests
pnpm test:all
```

## Data Import

Import dropzone data from CSV files:

```bash
pnpm tsx scripts/import-dropzones.ts tests/fixtures/sample-dropzones.csv
```

## Production Deployment

SkyDrop is designed for Kubernetes deployment:

1. **Container Images**: Automatically built and pushed to GHCR on releases
2. **Kubernetes Manifests**: Production-ready configurations in `infrastructure/`
3. **CI/CD**: GitHub Actions workflows for automated deployment

## Configuration

Environment configuration is managed through `.env` files:

- Copy `.env.example` to `.env` for local development
- Set `ADMIN_PASSWORD` for admin panel access
- All other configuration is handled automatically by the CLI

## Features

- **Interactive Map**: Explore dropzones worldwide with clustering and filtering
- **Advanced Search**: Filter by location, pricing, AFF availability, and more
- **Admin Panel**: Manage dropzones, users, and system settings
- **SEO Optimized**: Automatic sitemaps, robots.txt, and country-specific pages
- **Responsive Design**: Mobile-first design with accessibility support
- **Real-time Data**: Weather integration and currency normalization

## Contributing

1. Fork the repository
2. Create a feature branch
3. Run `sd setup` to configure your development environment
4. Make your changes with tests
5. Submit a pull request

## Documentation

Comprehensive documentation is available at the `/docs` endpoint when running locally, or visit our documentation site for detailed guides and API references.