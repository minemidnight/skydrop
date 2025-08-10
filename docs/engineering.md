## Engineering Overview

- Stack: Next.js App Router (Node runtime), TypeScript, Tailwind v4, Prisma
- Dev DB: Postgres (Docker Compose); Prod DB: Postgres (e.g., Neon). Use Prisma migrations.
- API: Route handlers in `src/app/api/*`
- Testing: Vitest unit + Playwright e2e; GitHub Actions CI
- Quality: ESLint, Prettier (via Next), Husky + lint-staged
- Observability: Vercel Analytics + Sentry (future)
- Infra: Vercel deploy; GitHub env protection; Dependabot
- Build: Turbopack for dev, Turborepo pipeline for tasks

### Data Model

- `Dropzone`: base info, pricing, features. Future: `Review`, `Photo`, `Season` tables.

### Local domains

- Prefer env-driven base URLs. Avoid hardcoded domains in code.
- For convenience, add a local host alias (see `docs/internal-tools.md`) or use
  `*.sslip.io`/`*.nip.io`.

### Security

- Input validation with Zod; rate limit (future middleware) on public APIs
- Environment variables via `.env` and Vercel project vars

### Roadmap

- Migrations for Postgres
- Background refresh from public sources and operator submissions
