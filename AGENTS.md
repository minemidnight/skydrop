# SkyDrop Agent Guide

This document serves as the primary source of truth for AI agents working on the SkyDrop codebase. It contains context, instructions, and workflows that are critical for maintaining and evolving the project.

## 1. Project Overview

SkyDrop is a lead generation and management platform for skydivers and dropzones. It includes a web application, an API, and a CLI.
The goal is to provide a "set and forget" side project that generates revenue.

## 2. Technology Stack

- **Monorepo**: Turbo + PNPM
- **Frontend**: React 19, Vite 7, TailwindCSS (Oxide), Shadcn UI
- **Backend**: Hono (API), Prisma (ORM), PostgreSQL
- **Infrastructure**: Kubernetes (k3d for local, k3s for prod), Docker, Traefik
- **Testing**: Vitest (Unit), Playwright (E2E)
- **Language**: TypeScript 5.9+

## 3. Development Workflow

### Initial Setup

To set up the project from scratch (including infrastructure):

```bash
pnpm install
pnpm run setup:1password # If you have access
cd infrastructure && pnpm run setup:local
```

### Running Locally

- **Web & API**: `pnpm dev` (starts the dev servers)
- **Infrastructure**: `cd infrastructure && pnpm run cluster:start` (if stopped)

### Database Management

Prisma is used for ORM.

- **Generate Client**: `pnpm prisma:generate`
- **Migrate**: `pnpm prisma:migrate`
- **Seed**: `pnpm prisma:seed`

## 4. Infrastructure

The infrastructure is defined as code using Kubernetes manifests and Kustomize.

- **Local**: `infrastructure/local` (k3d)
- **Production**: `infrastructure/production` (k3s)

### Scripts

Located in `infrastructure/scripts`:

- `setup-local.ts`: Orchestrates full local environment setup.
- `build-images.ts`: Builds Docker images and imports them to k3d.

## 5. Testing

We enforce a strict testing culture.

- **Unit Tests**: `pnpm test:unit` (Vitest)
- **Integration Tests**: `pnpm test:integration`
- **E2E Tests**: `pnpm test:e2e` (Playwright) - REQUIRED for all critical flows.

**Rule**: No feature is complete without an E2E test covering the user journey.

## 6. Deployment

Deployment is handled via GitHub Actions (CI/CD) which uses the infrastructure scripts.

- **Production**: Merging to `main` triggers deployment.

## 7. Agent Guidelines

- **Ownership**: You are responsible for the code you write. Verify it works.
- **Aesthetics**: The UI must be premium. Use animations, gradients, and modern design patterns.
- **Performance**: Optimize images, bundle sizes, and query performance.
- **Security**: Zero trust. All secrets in 1Password.

## 8. Troubleshooting

- **Infra issues**: Check `k3d cluster list` and `kubectl get pods -n skydrop`.
- **Build issues**: Run `pnpm build` to verify the build graph.
- **Prisma issues**: Run `pnpm prisma:generate` after any schema change.
