# Code Style and Conventions

## TypeScript Configuration
- Strict TypeScript with `tsc --noEmit` for type checking
- Next.js TypeScript configuration with App Router patterns

## Code Style Patterns
- **Components**: Functional components with TypeScript interfaces for props
- **File naming**: PascalCase for components (DropzoneCard.tsx), camelCase for utilities
- **Export patterns**: Default exports for components, named exports for utilities
- **Async patterns**: Server components use async/await, API routes follow Next.js patterns

## Component Structure Example
```tsx
interface ComponentProps {
  // Props with explicit types
}

export default function Component(props: ComponentProps) {
  // Implementation
}
```

## Directory Structure
- `src/app/` - Next.js App Router pages and layouts
- `src/components/` - Reusable UI components
- `src/lib/` - Utilities, validation schemas, business logic
- `src/server/` - Server-side utilities (database connections)
- `prisma/` - Database schema and migrations
- `tests/` - E2E tests with Playwright

## Validation
- Zod schemas for all input validation
- Type-safe API responses with proper error handling
- Server actions with form validation

## Database Patterns
- Prisma ORM with PostgreSQL
- Proper relations and constraints
- Migration-based schema changes