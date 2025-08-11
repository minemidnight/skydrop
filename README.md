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
skydrop setup --force

# View logs and monitor system
skydrop logs --follow
```

Access your local environment:

- **Application**: <https://app.local.skydrop.zone:47281>
- **Admin Panel**: <https://admin.local.skydrop.zone:47281>
- **Documentation**: <https://docs.local.skydrop.zone:47281>
- **Traefik Dashboard**: <https://traefik.local.skydrop.zone:47281>

## CLI Commands

The SkyDrop CLI (`skydrop`) provides all necessary operations:

```bash
# Infrastructure Management
skydrop setup          # Complete environment setup
skydrop setup --force  # Setup without confirmation prompts
skydrop reset          # Safe reset with confirmations
skydrop reset --confirm # Reset without prompts

# Monitoring & Debugging
skydrop status         # Check system health
skydrop logs           # View application logs
skydrop logs --follow  # Follow logs in real-time

# Utilities
skydrop token          # Generate authentication token
skydrop docs           # Open documentation
```

## Development Workflow

1. **Initial Setup**: Run `skydrop setup --force` to configure your complete development environment
2. **Daily Development**: Monitor with `skydrop logs --follow` for real-time feedback
3. **Health Checks**: Use `skydrop status` to verify all services are running
4. **Debugging**: Use `skydrop logs` to troubleshoot issues

For detailed local development instructions, see the **[Local Setup Guide](https://docs.local.skydrop.zone:47281/development/local-setup)** in the documentation.

## Database Operations

Database operations are integrated into the CLI workflow:

```bash
# Database is automatically set up during 'skydrop setup'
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
3. Run `skydrop setup --force` to configure your development environment
4. Make your changes with tests
5. Submit a pull request

## Documentation

Comprehensive documentation is available at the `/docs` endpoint when running locally, or visit our documentation site for detailed guides and API references.