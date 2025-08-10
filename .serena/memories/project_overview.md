# SkyDrop Directory - Project Overview

## Purpose
A Next.js web application for finding and comparing skydiving dropzones worldwide. Features include:
- Interactive map with dropzone locations
- Filtering by location, pricing, facilities (AFF, indoor tunnel, year-round operation)
- User authentication with magic link/passwordless email
- Saved dropzone lists (guest sessions + persistent user accounts)
- Admin interface for managing dropzones
- Public submission system for operators to add/update dropzone information

## Tech Stack
- **Frontend**: Next.js 15 App Router, React 19, TypeScript, Tailwind CSS 4
- **Backend**: Next.js API routes, Prisma ORM
- **Database**: PostgreSQL (development via Kubernetes, production configurable)
- **Validation**: Zod schemas
- **State Management**: Zustand
- **Maps**: React Leaflet
- **Testing**: Vitest (unit), Testing Library, Playwright (E2E)
- **Linting/Formatting**: ESLint, lint-staged with Husky hooks
- **Build**: Next.js with Turbopack in development
- **Deployment**: Kubernetes containers, GitHub Actions CI/CD

## Current Status
Based on .cursor/tasks analysis:
- ✅ Tasks 1-2 Complete: Postgres migration, user auth with saved lists
- 🚧 Task 3 Started: Operator submissions (schema ready, UI/API pending)
- 📋 Tasks 4-15 Planned: Reviews, pricing normalization, weather data, etc.