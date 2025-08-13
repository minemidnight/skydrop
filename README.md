# SkyDrop Directory

Find and compare skydiving dropzones around the world. Filter by location, pricing, AFF
availability, year-round operation, and more — with an interactive map.

## Quick Start

Get SkyDrop running locally in under 2 minutes:

```bash
# Install dependencies
pnpm install

# Generate environment from 1Password (recommended)
pnpm env:generate dev

# Set up database
cd packages/web && pnpm prisma db push && pnpm seed

# Start development server
pnpm dev
```

Visit [http://localhost:47200](http://localhost:47200) to see your local SkyDrop instance.

## Tech Stack

- **Frontend**: Next.js 15 with App Router, React 19, TypeScript
- **Styling**: Tailwind CSS v4
- **Database**: PostgreSQL with Prisma ORM
- **Maps**: React Leaflet with clustering
- **Authentication**: Magic link (passwordless)
- **Validation**: Zod schemas
- **Testing**: Vitest + Testing Library + Playwright

## Prerequisites

- **Node.js** v22 (use `nvm use` to match .nvmrc)
- **pnpm** 10.14.0 (run `corepack enable` to activate)
- **PostgreSQL** database (local or hosted)

## Environment Setup

### 🔐 1Password Integration (Recommended)

SkyDrop uses 1Password for secure environment management:

1. **Install 1Password CLI**: `brew install 1password-cli` (or
   [other methods](https://developer.1password.com/docs/cli/get-started/))
2. **Sign in**: `op signin` and authenticate
3. **Set up vault structure** in your 1Password vault named `skydrop`:

```
Tags to create in 1Password:
- database/dev, database/prod, database/staging
- app/dev, app/prod, app/staging
- security/dev, security/prod, security/staging
- stripe/dev, stripe/prod, stripe/staging
- weather/dev, weather/prod, weather/staging
- maps/dev, maps/prod, maps/staging
- redis/dev, redis/prod, redis/staging
- seo/prod (production only)
```

4. **Generate environment**: `pnpm env:generate dev`
5. **Configure vault**: Edit `scripts/env-config.json` if needed

### Manual Setup (Alternative)

If you prefer manual setup:

1. Create `.env` at project root
2. Set your `DATABASE_URL` (PostgreSQL connection string)
3. Set `ADMIN_PASSWORD` for admin panel access
4. Optional: Configure other services (Stripe, weather, etc.)

## Development Commands

```bash
# Development
pnpm dev                    # Start dev server
pnpm build                  # Build for production
pnpm start                  # Start production server

# Environment Management
# Uses unified @skydrop/secrets package for 1Password integration
pnpm env:generate dev       # Generate .env from 1Password
pnpm env:generate prod      # Generate production env vars
pnpm env:copy prod          # Copy prod vars to clipboard (for Vercel)

# Database
pnpm prisma:generate        # Generate Prisma client
pnpm prisma:migrate         # Run database migrations
pnpm prisma:seed           # Seed with sample data

# Testing
pnpm test                   # Unit tests
pnpm test:integration       # Integration tests
pnpm test:e2e              # End-to-end tests
pnpm test:all              # All tests

# Data Management
pnpm import:csv            # Import dropzones from CSV
```

## Deployment

### Vercel (Recommended)

1. Connect your GitHub repository to Vercel
2. **Copy environment variables**: `pnpm env:copy prod`
3. Paste into Vercel dashboard environment variables
4. Deploy automatically on push to main

### Other Platforms

SkyDrop is a standard Next.js app and works on any platform supporting Node.js:

- Railway
- Render
- DigitalOcean App Platform
- AWS Amplify
- Netlify

## Project Structure

```
packages/web/               # Main Next.js application
├── src/app/               # Next.js App Router pages
├── src/components/        # React components
├── src/lib/              # Utilities and configurations
├── prisma/               # Database schema and migrations
└── public/               # Static assets
```

## Features

- **Interactive Map**: Explore dropzones worldwide with clustering
- **Advanced Filtering**: Location, pricing, facilities, weather
- **User Accounts**: Magic link authentication with saved lists
- **Admin Panel**: Manage dropzones and users
- **SEO Optimized**: Country/region pages, sitemaps, meta tags
- **Mobile First**: Responsive design with PWA support
- **Real-time Data**: Weather integration and currency conversion

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes with tests
4. Commit using conventional commits (`pnpm commit`)
5. Push and create a Pull Request

## Future Architecture (v2.0)

This repository contains a complete Kubernetes-native infrastructure designed for scale. When we
reach 1000+ users and validated revenue, we can activate the full infrastructure stack including:

- Custom SkyDrop CLI for unified operations
- Kubernetes deployment with k3d local development
- Advanced monitoring and observability
- Multi-environment CI/CD pipelines

See [docs/future-architecture.md](docs/future-architecture.md) for complete details.

## License

MIT License - see [LICENSE](LICENSE) for details.
