# 01 - Product & UX Overhaul: SkyDrop 2030

Owner: Product/Design
Status: In progress
Last updated: 2025-08-13

## Scope
Ship a premium, cohesive, “from 2030” user experience across SkyDrop with a customer-obsessed focus. This includes first-time tandems, operators, directory/search, map, reviews/community, pricing/discounts, marketing loops, and technical cache/perf.

## Completed (this iteration)
- Standardized Buttons/Cards, added heading utilities, global line-height.
- Homepage map-first with CTAs and highlights; toggleable map legend, filters (tunnels/AFF), bounds-based fetch; slugged marker links.
- Directory split (`/directory`) with Filters + Paginated list; Tunnels page.
- Verified badge on cards (via `listing` presence); Tandem badge if tandem pricing available.
- Slugged links across cards/profile; breadcrumbs on dropzone page.
- Reviews: endpoints for helpful/report + UI hooks; schema `helpfulCount`/`reportCount` (migration pending).
- Dynamic country suggestions API for filters; removed hardcoded list.
- Weather TTL: current 15m revalidate; seasonal long-lived cache.
- PublicProfileCard on profile page.

## In progress / Next up
1) First-time Tandem Experience
- Add first-timer CTA/entry points (homepage highlights, directory chip).
- Add “Tandem available” filter and dedicated `/tandem` page with curated instructions, safety info, FAQs.
- Dropzone detail: First-time section (what to expect, weight limits, media packages), operator-managed content.

2) Pricing & Discounts
- Extend Dropzone model: `discounts`: array of { type: 'group' | 'bulk' | 'multi', threshold, percent|amount, notes }.
- Render Discounts section when present; surface badges in cards (e.g., “Group Discount”).
- Operator controls to edit discounts (B2B portal task 03 linkage).

3) Operator Onboarding & Verification
- Simple “Claim this Dropzone” flow; verification badge pipeline; email sequences for operators.
- Segmented mailing lists (`general` | `operators` | `customers`) with address collection for swag (stickers) in `/api/email/subscribe`.
- Partner/submit page: add operator-focused lead magnet and demo booking CTA.

4) Marketing Loops
- Lead magnets (guides/calculators/calendar) surfaced in directory, country pages, and dropzone pages; capture list+tag.
- Post-subscribe: drip sequences; operators to operators list; customers to customers list.
- Onboarding checklists for operators; reminder emails (pricing stale, missing info, add discounts, upload images).

5) Map UX
- On-map filter chips synced to API (done); add “First-time” chip; hover popovers; cluster theming.
- Geolocate control (done); add map “reset view” control.

6) Directory & Search
- Add quick chips: Tandem, Group Discounts, Year-round, AFF.
- Country/Region pages: add Filters header + highlights, lead magnet injection.
- Improve Empty States and loading skeletons.

7) Reviews & Community
- Surface helpful counts; moderation tooling; verified-badge on reviewer if customer.
- Profile pages: saved lists, recent reviews, simple social links.

8) Content & Branding
- Tone, imagery, consistent brand tokens; swap to “Parachute Design System” (task 06) in phases.
- Replace remaining ad-hoc typography with utilities.

9) Perf & Cache
- Ensure Redis in prod; cache keys documented; rate-limit sensitive endpoints.
- Bounded markers fetch (done) + stale-while-revalidate for directory & weather.

## Acceptance criteria
- First-time tandem UX discoverable in <=2 clicks from homepage; filterable and clearly labeled.
- Operators can claim listing, set tandem availability, and configure discounts.
- Directory cards clearly show Tandem + Verified; discounts visible when present.
- Unified UI components; consistent heading hierarchy and spacing across core pages.
- Reviews helpful/report persisted; moderation view available (follow-up task).
- All public pages responsive and performant (LCP < 2.5s on 4G, map excluded from LCP where possible).

## Dependencies
- Task 03: B2B Dropzone Portal (operator controls, verification)
- Task 04: Content Marketing System (email sequences, lead magnets)
- Task 06: Parachute Design System rollout
- Task 08: Enhanced Map Experience (hover popovers, reset)

## Open questions
- Discount schema ranges vs. thresholds per aircraft/load? MVP: thresholds.
- Media rights/storage for operator uploads (Task 05 Vercel Blob).
- Verification workflow details (docs required for claim?).
