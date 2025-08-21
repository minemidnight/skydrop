# SkyDrop Monorepo — Production Readiness Checklist

This task list is the authoritative guide for bringing each micro-package to production readiness.
It reflects the current, post-migration stack (Hono + React Router v7 + Vite) and the latest
conventions applied in this repo.

Key references:

- Web app: [apps/web](mdc:apps/web)
- API server (Hono): [apps/api](mdc:apps/api)
- UI library: [packages/ui](mdc:packages/ui)
- Shared utilities/types/config: [packages/utils](mdc:packages/utils),
  [packages/types](mdc:packages/types), [packages/eslint-config](mdc:packages/eslint-config),
  [packages/tsconfig](mdc:packages/tsconfig)
- i18n: [packages/i18n](mdc:packages/i18n)
- Secrets abstraction: [packages/secrets](mdc:packages/secrets)
- Shared domains: [packages/shared/src/domains.ts](mdc:packages/shared/src/domains.ts)
- Content/MDX (for future docs migration): [packages/content](mdc:packages/content)
- Tooling/Workspace:
  - Vite config (web): [apps/web/vite.config.ts](mdc:apps/web/vite.config.ts)
  - React Router config (web):
    [apps/web/react-router.config.ts](mdc:apps/web/react-router.config.ts)
  - Hono entry (api): [apps/api/src/index.ts](mdc:apps/api/src/index.ts)
  - ESLint flat config: [eslint.config.mjs](mdc:eslint.config.mjs)
  - Turbo tasks: [turbo.json](mdc:turbo.json)
  - Prisma schema (web): [apps/web/prisma/schema](mdc:apps/web/prisma/schema)

Ports and domains:

- Web dev: http://localhost:47200
- API dev: http://localhost:47201
- Local domains: `*.local.skydrop.zone`
- Production domains: `skydrop.zone` (e.g., `https://api.skydrop.zone`)

---

## apps/web (React Router v7 + Vite)

Must-do

- Validate build works: `pnpm --filter @skydrop/web build` (uses React Router build)
- Keep dev server on port 47200 ([apps/web/vite.config.ts](mdc:apps/web/vite.config.ts))
- Lint cleanliness: run `pnpm --filter @skydrop/web lint` and resolve remaining warnings (mostly
  import order)
- Typecheck: `pnpm --filter @skydrop/web typecheck`
- PWA: confirm `vite-plugin-pwa` manifest and SW are emitted in build (see
  `build/client/manifest.webmanifest`, `sw.js`)
- Testing (TDD):
  - Unit tests via Vitest ([apps/web/vitest.config.ts](mdc:apps/web/vitest.config.ts)); add tests
    under `apps/web/**/__tests__` or `tests/unit`
  - Integration/UI tests as needed (Testing Library)
  - E2E flows live under `tests/e2e` using Playwright (baseURL points at 47200)
- Remove any React/DOM globals lint issues (prefer TS DOM types or disable where appropriate under
  flat config ruleset already in place)
- Replace all placeholder content and emails/domains with realistic examples (prefer
  `*.skydrop.zone` in UI placeholders)

Nice-to-have

- Performance: code-splitting where beneficial; keep bundle budgets reasonable
- Accessibility: ensure core pages/components pass pa11y checks (see
  [.pa11yci.json](mdc:apps/web/.pa11yci.json))
- SEO basics: correct meta tags via route `meta()` exports

---

## apps/api (Hono)

Must-do

- Keep default port 47201; CORS origins include `http://localhost:47200`,
  `https://app.local.skydrop.zone`, `https://api.skydrop.zone`
  ([apps/api/src/index.ts](mdc:apps/api/src/index.ts))
- Replace mock data with actual persistence where planned; wire Prisma if API will use DB (current
  Prisma schema lives in web package)
- Validation: Use `zod` + `@hono/zod-validator` in all routes (pattern already in
  [routes/auth.ts](mdc:apps/api/src/routes/auth.ts))
- Error handling: ensure consistent JSON error responses; structured logging (JSON) for server logs
- Security: use env secrets only (no hardcoded secrets); JWT signing keys from env; rate limiting if
  exposed publicly
- Testing: Vitest unit/integration tests for all routes and error cases; CI must run tests
- Observability: basic health endpoint exists
  ([routes/health.ts](mdc:apps/api/src/routes/health.ts)) — extend as needed

Nice-to-have

- Add request ID propagation and access logs
- Add simple rate limiter middleware for public endpoints

---

## packages/ui (Component Library)

Must-do

- Ensure components are framework-agnostic and tree-shakeable; no framework imports
- Strict props typing (avoid `any`); address any lingering `no-explicit-any` where feasible
- Unit tests for critical components
- CSS tokens/vars consistent; styles compiled & published from `dist/`

Nice-to-have

- Visual regression tests or stories (if/when Storybook or similar is adopted)

---

## packages/utils

Must-do

- Collect cross-cutting helpers that are isomorphic
- Full unit test coverage for exported helpers

---

## packages/types

Must-do

- Centralize shared DTOs and contracts between web and API
- Version-breaking changes require coordinated updates across dependents
- Unit tests for runtime type validation helpers if provided

---

## packages/i18n

Must-do

- Finalize locale dictionaries under [packages/i18n/src/locales](mdc:packages/i18n/src/locales)
- Export stable, typed APIs to consume dictionaries in web
- Add simple tests for missing/unused keys

---

## packages/secrets

Must-do

- Abstract secret retrieval (`.env`, 1Password, Vercel envs) in a uniform API
- Strictly no secrets committed to the repo
- Unit tests for provider resolution logic

---

## packages/shared

Must-do

- Maintain canonical domain lists and small constants
  ([packages/shared/src/domains.ts](mdc:packages/shared/src/domains.ts))
- Keep exports minimal and documented

---

## packages/content (MDX/Vite) — future docs

Must-do (when docs migration begins)

- Implement MDX loading via Vite with typed content collections
  ([packages/content/src/index.ts](mdc:packages/content/src/index.ts))
- Provide APIs for docs site and web app to query content
- Unit tests for the content loader

---

## Tooling & CI/CD

Must-do

- ESLint flat config configured at root ([eslint.config.mjs](mdc:eslint.config.mjs)) — keep builds
  green
- TypeScript 5.9 across packages; keep typecheck passing (`pnpm -w typecheck`)
- Turbo tasks ([turbo.json](mdc:turbo.json)) — do not regress configured inputs/outputs
- Tests: `pnpm -w test`, `test:unit`, `test:integration`, `test:e2e` — aim for high coverage; prefer
  TDD
- Enforce ports and domains:
  - Dev: 47200 (web), 47201 (api). Increment by +1 as needed.
  - Domains: `skydrop.zone`, with local `*.local.skydrop.zone`.

Nice-to-have

- Coverage gates per package; badge reporting
- Pre-commit hooks to run lint/typecheck on changed files

---

## Known follow-ups (tracked, not blocking web/api prod readiness)

- Docs site still on Next/Nextra; migration to Vite MDX is planned (low priority)
- Some web lint warnings remain about import order — non-functional; address incrementally
- Strengthen API logging and rate limiting before opening public beta
