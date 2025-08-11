# SkyDrop Directory

Find and compare skydiving dropzones around the world. Filter by location, pricing, AFF
availability, year-round operation, and more — with an interactive map.

## Quick Start

Get SkyDrop running locally in under 2 minutes:

```bash
# Install dependencies
pnpm install

# Set up environment
cp .env.example .env
# Edit .env with your database URL and admin password

# Set up database
pnpm prisma:generate
pnpm prisma:migrate
pnpm prisma:seed

# Start development server
pnpm dev
```

Visit [http://localhost:3000](http://localhost:3000) to see your local SkyDrop instance.

## Tech Stack

- **Frontend**: Next.js 15 with App Router, React 19, TypeScript
- **Styling**: Tailwind CSS v4
- **Database**: PostgreSQL with Prisma ORM
- **Maps**: React Leaflet with clustering
- **Authentication**: Magic link (passwordless)
- **Validation**: Zod schemas
- **Testing**: Vitest + Testing Library + Playwright

## Prerequisites

- **Node.js** v24 (use `nvm use` to match .nvmrc)
- **pnpm** 10.14.0 (run `corepack enable` to activate)
- **PostgreSQL** database (local or hosted)

## Environment Setup

1. Copy `.env.example` to `.env`
2. Set your `DATABASE_URL` (PostgreSQL connection string)
3. Set `ADMIN_PASSWORD` for admin panel access
4. Optional: Configure email provider for magic links

## Development Commands

```bash
# Development
pnpm dev                    # Start dev server
pnpm build                  # Build for production
pnpm start                  # Start production server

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
2. Set environment variables in Vercel dashboard
3. Deploy automatically on push to main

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
