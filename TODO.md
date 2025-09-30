# SkyDrop Golden Path TODO

> Keep this list in priority order. Agents should start from item 1 and delete entries as they complete them.

1. Replace `any` fallbacks in our auth stack with real Prisma/@skydrop/types models: strongly type the `AuthManager`, session payload, and `authMiddleware`, and guarantee downstream handlers (admin/profile/reviews) can rely on typed context instead of casting.
2. Align the dropzone API response contract with frontend expectations—model aircraft/facilities/openingMonths as typed objects instead of `z.any`, include pricing metadata, and remove the `as any` escape hatches on the React side so detail pages render safely typed data.
3. Stop double-fetching dropzone collections in loaders: share a single request/response for list + marker data in `apps/web/app/lib/data-loaders.ts`, add caching or batching, and surface failure states instead of throwing generic `Response` errors.
4. Harden the review submission flow: surface field-level errors returned by `/action/create-review`, add optimistic UI feedback in `ReviewForm`, and add API-side moderation safeguards/tests so duplicate or abusive reviews are rejected with clear messaging.
5. Expand the dropzone submission pipeline with validation and anti-abuse controls—validate payload shape beyond the current few fields, capture metadata (IP/user), rate limit, and trigger admin/submitter notifications so `SubmissionStatus` transitions are auditable.
6. Turn the Prisma seed script into a real importer backed by `raw-data/uspa.org`: convert the processed dataset into insert statements, reset dependent tables safely, and document how automated refreshes keep staging/local data current.
7. Flesh out admin analytics: replace the `monthlyRevenue = 0` stub with real billing/reporting integration (Stripe), add pending review/submission metrics tests, and expose endpoints/front-end cards that stay in sync.
8. Add Windows support to the CLI reset workflow—fill in the TODO branch in `packages/cli/src/commands/reset.ts` so hosts/certs cleanup works cross-platform and update docs accordingly.
9. Replace placeholder secrets in `infrastructure/local/secrets/local-secrets.yaml` with a documented 1Password-driven flow; ensure local defaults never ship to prod manifests and add validation in the CLI/infrastructure scripts.
10. Purge lingering `VITE_*` environment usage from the API layer—introduce an explicit server config module for public app URLs so Hono routes don’t rely on front-end env conventions.
