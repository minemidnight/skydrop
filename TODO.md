# SkyDrop Golden Path TODO

> Keep this list in priority order. Agents should start from item 1 and delete entries as they complete them.

1. Replace placeholder secrets in `infrastructure/local/secrets/local-secrets.yaml` with a documented 1Password-driven flow; ensure local defaults never ship to prod manifests and add validation in the CLI/infrastructure scripts.
2. Purge lingering `VITE_*` environment usage from the API layer—introduce an explicit server config module for public app URLs so Hono routes don’t rely on front-end env conventions.
