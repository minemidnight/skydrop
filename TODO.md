# SkyDrop Golden Path TODO

> Keep this list in priority order. Agents should start from item 1 and delete entries as they complete them.

1. Flesh out admin analytics: replace the `monthlyRevenue = 0` stub with real billing/reporting integration (Stripe), add pending review/submission metrics tests, and expose endpoints/front-end cards that stay in sync.
2. Add Windows support to the CLI reset workflow—fill in the TODO branch in `packages/cli/src/commands/reset.ts` so hosts/certs cleanup works cross-platform and update docs accordingly.
3. Replace placeholder secrets in `infrastructure/local/secrets/local-secrets.yaml` with a documented 1Password-driven flow; ensure local defaults never ship to prod manifests and add validation in the CLI/infrastructure scripts.
4. Purge lingering `VITE_*` environment usage from the API layer—introduce an explicit server config module for public app URLs so Hono routes don’t rely on front-end env conventions.
