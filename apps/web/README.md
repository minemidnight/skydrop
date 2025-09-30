# SkyDrop Web Application

This is the frontend for the SkyDrop project, a modern web application for discovering and reviewing
skydiving dropzones worldwide.

## Features

- 🗺️ Interactive map with dropzone locations powered by React Leaflet
- 🔍 Advanced search and filtering capabilities
- ⭐ User reviews and ratings system
- 📱 Fully responsive, Progressive Web App (PWA) for a native-like experience
- 🎨 Modern UI built with Tailwind CSS v4 and Radix UI

## Tech Stack

- **Framework**: React 19 with React Router v7
- **Build Tool**: Vite
- **Styling**: Tailwind CSS v4 with Radix UI
- **Authentication**: Client-side integration with the Hono API's Lucia Auth (Passwordless &
  Passkeys)
- **Maps**: React Leaflet
- **Language**: TypeScript
- **Testing**: Vitest for unit/integration tests, Playwright for E2E tests

## Getting Started

All development commands should be run from the monorepo root.

```fish
# From the monorepo root...

# Start the development server for the web app
pnpm --filter @skydrop/web dev

# Build the web app for production
pnpm --filter @skydrop/web build

# Run all tests for the web app
pnpm --filter @skydrop/web test
```

## Project Structure

```
app/
├── components/    # Reusable React components
├── lib/           # Core logic, hooks, and utilities
├── routes/        # Route components and loaders/actions
└── root.tsx       # The root layout of the application
tests/
├── e2e/           # Playwright smoke tests covering auth and core flows
├── integration/   # Integration tests for routes and features
└── unit/          # Unit tests for individual components/functions
```

## Environment Variables

The web application sources its environment variables from the root `.env` file, which is generated
from 1Password. All client-side variables must be prefixed with `VITE_`.

See the root `README.md` for instructions on generating the environment file.

## Testing

- Run unit and integration tests:

  ```bash
  pnpm --filter @skydrop/web test
  ```

- Run the Playwright smoke suite (requires Playwright browsers installed via
  `pnpm --filter @skydrop/web exec playwright install`):

  ```bash
  pnpm --filter @skydrop/web test:e2e
  ```

The smoke suite seeds a deterministic SQLite database, boots the API locally, and verifies
passwordless auth, dropzone discovery, and submission flows end-to-end.
