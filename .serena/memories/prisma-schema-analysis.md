# Prisma Schema Analysis

## Structure
- Multi-file setup in `packages/web/prisma/schema/`
- Main schemas: base.prisma, user.prisma, dropzone.prisma, review.prisma, subscription.prisma, etc.
- PostgreSQL database with comprehensive models

## Key Models
- **User**: id, email, role (USER/MODERATOR/ADMIN/SUPER_ADMIN), sessions, saved dropzones, reviews
- **Dropzone**: Complete skydiving dropzone data with location, pricing, facilities, weather data
- **Session**: Cookie-based sessions for both users and anonymous visitors
- **Review**: User reviews of dropzones with moderation
- **Subscription**: Stripe-based subscription system
- **AuditLog**: Comprehensive audit logging for admin actions

## Migration Requirements
- Keep schema intact - generate clients for both apps/web and apps/api
- Session management compatible with both Remix and Hono
- Preserve all existing data relationships and indexes