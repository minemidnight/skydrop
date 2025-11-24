# SkyDrop Lead Gen Engine - Implementation Tracker

## PHASE 1: SEO Foundation (Days 1-2)

- [x] Enable SSR in React Router
- [x] Add lead gen fields to Prisma schema (isClaimed, outboundClicks, isFeatured, etc.)
- [x] Add lead gen fields to TypeScript types
- [x] Update API transformers for new fields
- [x] Convert dropzone routes to use loaders (SSR data fetching)
- [x] Add meta tags with dynamic SEO titles/descriptions
- [x] Add JSON-LD structured data (LocalBusiness schema)
- [x] Add PostHog analytics tracking
- [x] Add "Claim This Listing" CTA
- [x] Add "Book Now" button with click tracking
- [x] Create API endpoint to track outbound clicks
- [x] Create sitemap.xml endpoint
- [x] Create database migration file
- [x] Fix Prisma schema deprecation warnings
- [x] Write unit tests for lead gen fields
- [x] Write component tests for DropzoneDetail
- [x] Write Storybook stories for lead gen features
- [x] Write integration tests for click tracking API
- [x] Write E2E tests for SEO and lead gen features
- [x] K8s build completing
- [x] Run database migration

## PHASE 2: Lead Gen Features (Days 3-4)

- [ ] Build admin dashboard for claimed listings
- [ ] Create claim listing flow
- [ ] Add "Featured" listing UI in search results
- [ ] Manual pricing entry for top 50 DZs

## PHASE 3: Launch Prep (Days 5-7)

- [ ] Deploy to production (Cloudflare Pages for frontend)
- [ ] Submit sitemap to Google Search Console
- [ ] Set up PostHog project
- [ ] Create "For Dropzones" landing page

## Revenue Targets

- Month 1: $0 (SEO indexing)
- Month 2: $1-2k (first claims)
- Month 3: $5-10k (sponsored listings)
