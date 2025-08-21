# SkyDrop Directory

Find and compare skydiving dropzones around the world. Filter by location, pricing, AFF
availability, year-round operation, and more — with an interactive map.

## Quick Start

Get SkyDrop running locally using Kubernetes in under 5 minutes:

```bash
# Install dependencies
pnpm install

# Generate environment from 1Password (recommended)
pnpm env:generate dev

# Build and start Kubernetes cluster
pnpm --filter @skydrop/cli run setup

# Visit the application
open https://app.local.skydrop.zone:47281
```

## Tech Stack

- **Frontend**: React 19 with React Router v7 and Vite
- **Backend**: Hono API server with TypeScript
- **Infrastructure**: Kubernetes with k3d for local development
- **Styling**: Tailwind CSS v4 with Radix UI
- **Database**: PostgreSQL with Prisma ORM
- **Maps**: React Leaflet with clustering
- **Authentication**: Passwordless (Magic Links) & Passkeys with Lucia Auth
- **Validation**: Zod schemas
- **Testing**: Vitest for unit/integration, Playwright for E2E

## Prerequisites

- **Node.js** v22 (use `nvm use` to match .nvmrc)
- **pnpm** v10+ (run `corepack enable` to activate)
- **Docker** & **k3d** for local Kubernetes development
- **1Password CLI** (optional, for environment management)

## Architecture

SkyDrop follows a modern, cloud-native architecture:

- **Frontend** (`apps/web`): React Router v7 + Vite application
- **Backend** (`apps/api`): Hono API server
- **Infrastructure** (`infrastructure/`): Kubernetes manifests and local development setup
- **Local Development**: k3d cluster with non-privileged ports (47280:80, 47281:443)

## Environment Setup

SkyDrop uses 1Password for secure environment management. Refer to `scripts/env-config.json` for the
required secret structure in your "skydrop" vault.

```bash
# Generate .env file from 1Password for local development
pnpm env:generate dev
```

## Development Commands

```bash
# Local Kubernetes Development
pnpm --filter @skydrop/cli run setup    # Start full k3d cluster
pnpm --filter @skydrop/cli run reset    # Stop and cleanup cluster

# Development (individual services)
pnpm --filter @skydrop/web dev        # React Router dev server (port 47200)
pnpm --filter @skydrop/api dev        # Hono API server (port 47201)

# Build
pnpm build                     # Build all apps

# Database
pnpm prisma:generate           # Generate Prisma client
pnpm prisma:migrate            # Run database migrations
pnpm prisma:seed               # Seed with sample data

# Testing
pnpm test                      # Unit & integration tests
pnpm test:e2e                  # End-to-end tests
```

## Local Development URLs

When running the local Kubernetes cluster:

- **Main App**: https://app.local.skydrop.zone:47281
- **API**: https://api.local.skydrop.zone:47281
- **Admin**: https://admin.local.skydrop.zone:47281
- **Traefik Dashboard**: https://traefik.local.skydrop.zone:47281

## Project Structure

```
apps/
├── web/                   # React Router v7 + Vite application
│   ├── app/               # Application routes and components
│   └── vite.config.ts     # Vite configuration
└── api/                   # Hono API server
    └── src/               # API source code

infrastructure/
├── local/                 # Local k3d development manifests
├── production/            # Production Kubernetes manifests
└── scripts/               # Build and automation scripts

packages/                  # Shared packages
├── ui/                    # UI component library
├── shared/                # Shared utilities, types, and constants
└── ...
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes with tests
4. Commit using conventional commits (`pnpm commit`)
5. Push and create a Pull Request

````

### `infrastructure/docs/ARCHITECTURE.md`

The architecture diagram and component descriptions are updated to remove the `docs` service and clarify the secrets management strategy.

```markdown
# 🏗️ SkyDrop Infrastructure Architecture

## Overview

The SkyDrop infrastructure is designed as a modern, cloud-native solution built on Kubernetes with a
focus on developer experience, security, and cost-effectiveness. It supports both local development
(k3d) and production deployment (cloud-agnostic k3s).

## Design Principles

- **Zero Trust Security**: Only application services exposed externally
- **Cloud Agnostic**: Works on any Kubernetes provider
- **Developer Experience**: Simple TypeScript tooling, automatic SSL, hosts management
- **Cost Effective**: Lightweight, efficient resource usage
- **Extensible**: Modular design for easy additions

## Architecture Components

````

┌─────────────────────────────────────────────────────────────┐ │ Internet │ │ (HTTPS Only) │
└─────────────────────┬───────────────────────────────────────┘ │
┌─────────────────────▼───────────────────────────────────────┐ │ Traefik │ │ • SSL Termination
(mkcert/Let's Encrypt) │ │ • Automatic Service Discovery │ │ • Security Headers & Middleware │ │ •
Dashboard & Metrics │ └─────────┬─────────────────────┬─────────────────────┬───────┘ │ │ │
┌─────▼─────┐ ┌─────▼─────┐ ┌─────▼─────┐ │ Web App │ │ API Server │ │ Grafana │ │(Vite+React)│ │
(Hono) │ │(Optional) │ │Static PWA │ │ Backend │ │Monitoring │ └───────────┘ └─────┬─────┘
└───────────┘ │ ┌───────────────────────────▼───────────────────────────┐ │ PostgreSQL │ │ •
StatefulSet with PVC │ │ • Persistent Data Storage │ │ • Internal Network Only │
└───────────────────────────────────────────────────────┘

```

## Component Details

### Traefik Load Balancer

- **Why Traefik?** Modern, Kubernetes-native, automatic service discovery, built-in Let's Encrypt support, and excellent middleware system.
- **Features:** Automatic HTTPS redirect, security headers, dashboard at `traefik.local.skydrop.zone`.

### PostgreSQL Database

- **Configuration:** PostgreSQL 16 Alpine, StatefulSet for stable network identity, Persistent Volume Claim.
- **Features:** Persistent data, automated health monitoring, internal-only network access.

### Vite Frontend Application (`web`)

- **Deployment:** Static assets built by Vite, served by a lightweight web server. Multi-replica deployment with rolling updates for high availability.
- **Features:** Blazing fast performance, client-side routing with React Router v7, PWA capabilities.

### Hono API Server (`api`)

- **Deployment:** High-performance server on a minimal Node.js container, designed for edge compatibility.
- **Features:** Lightweight and fast, type-safe with Zod, secure authentication with Lucia Auth, and direct database access via Prisma ORM.

## Network Architecture

### Local Development

```

Host: 127.0.0.1 ├── app.local.skydrop.zone:443 → Traefik → Web App Service → Pod:47200 (Static) ├──
admin.local.skydrop.zone:443 → Traefik → Web App Service → Pod:47200 (Static, client-routed) ├──
api.local.skydrop.zone:443 → Traefik → API Service → Pod:47201 (Hono) ├──
traefik.local.skydrop.zone:443 → Traefik Dashboard └── postgres:5432 → Internal cluster network only

```

## Secrets Management

- **Local Development:** Uses a simple, hardcoded `skydrop-secrets.yaml` for ease of use.
- **Production:** Designed for the **1Password Kubernetes Operator**, ensuring no secrets are stored in manifests.
```
