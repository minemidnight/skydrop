# SkyDrop Golden Path TODO

> Keep this list in priority order. Agents should start from item 1 and delete entries as they complete them.

1. Expand the dropzone submission pipeline with validation and anti-abuse controls—validate payload shape beyond the current few fields, capture metadata (IP/user), rate limit, and trigger admin/submitter notifications so `SubmissionStatus` transitions are auditable.
2. Turn the Prisma seed script into a real importer backed by `raw-data/uspa.org`: convert the processed dataset into insert statements, reset dependent tables safely, and document how automated refreshes keep staging/local data current.
3. Flesh out admin analytics: replace the `monthlyRevenue = 0` stub with real billing/reporting integration (Stripe), add pending review/submission metrics tests, and expose endpoints/front-end cards that stay in sync.
4. Add Windows support to the CLI reset workflow—fill in the TODO branch in `packages/cli/src/commands/reset.ts` so hosts/certs cleanup works cross-platform and update docs accordingly.
5. Replace placeholder secrets in `infrastructure/local/secrets/local-secrets.yaml` with a documented 1Password-driven flow; ensure local defaults never ship to prod manifests and add validation in the CLI/infrastructure scripts.
6. Purge lingering `VITE_*` environment usage from the API layer—introduce an explicit server config module for public app URLs so Hono routes don’t rely on front-end env conventions.
