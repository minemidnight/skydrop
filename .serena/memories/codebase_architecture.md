# Codebase Architecture

## Database Schema (Prisma)
- **User**: User accounts with email-based auth
- **Session**: Session management for guest/authenticated users  
- **Dropzone**: Core entity with location, pricing, facilities data
- **SavedDropzone**: User/session bookmarks for dropzones
- **MagicLinkToken**: Passwordless authentication tokens
- **DropzoneSubmission**: Public submissions for operator updates (Task 3)

## API Structure
- `/api/dropzones/` - CRUD operations for dropzones
- `/api/saved/` - Manage user's saved dropzone list
- `/api/auth/` - Authentication endpoints (login, callback, session merge)
- Admin protected routes with HTTP Basic auth

## Key Components
- **DropzoneCard**: Display dropzone information with save functionality
- **MapLeaflet**: Interactive map with dropzone markers
- **SearchFilters**: Filter UI for location, price, facilities
- **SaveButton**: Toggle save/unsave with optimistic updates

## Utilities
- `src/lib/validation.ts`: Zod schemas for type-safe validation
- `src/lib/geo.ts`: Haversine distance calculations for radius filtering  
- `src/lib/session.ts`: Session management utilities
- `src/lib/auth.ts`: Authentication helpers
- `src/server/db.ts`: Prisma client singleton

## Route Structure
- `/` - Main search interface with map and filters
- `/country/[country]` - Country-specific dropzone listings
- `/country/[country]/[region]` - Region-specific listings
- `/profile` - User dashboard with saved dropzones
- `/admin` - Admin interface for dropzone management
- Static pages: `/privacy`, `/terms`

## Current Implementation Status
- Core search and filtering: ✅ Complete
- User authentication: ✅ Complete  
- Saved lists: ✅ Complete
- Operator submissions: 🚧 Schema ready, UI pending
- Reviews system: 📋 Planned
- Currency normalization: 📋 Planned