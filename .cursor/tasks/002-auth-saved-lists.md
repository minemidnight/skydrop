# Task: Add user auth and persist saved lists

Instructions:

- Implement auth (email magic link or passwordless)
- Associate sessions with users and persist saved lists
- Add profile page

Cursor prompt: You are working in a Next.js + Prisma project. Goal: Add user accounts using
passwordless email, migrate saved lists from session to user, expose a profile page with saved
dropzones. Do: Add users table, auth provider (e.g., Lucia/Auth.js), update API to use userId when
present, migration and tests. Validation: pnpm typecheck && pnpm test && pnpm build.
