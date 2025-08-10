# Task: Migrate to Postgres with Prisma Migrate

Instructions:

- Convert from SQLite to Postgres (Neon or local Kubernetes)
- Create Prisma migrations and update DATABASE_URL
- Ensure seed works on Postgres

Cursor prompt: You are working in a Next.js + Prisma project. Goal: Migrate the data layer from
SQLite to Postgres using Prisma Migrate. Do: Set up Kubernetes Postgres, update prisma schema
provider, generate and apply migrations, update env and docs, adjust CI to use Postgres, run tests.
Don\'t: Change app behavior. Validation: pnpm typecheck && pnpm test && pnpm build.
