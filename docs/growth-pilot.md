# Iboren organic growth pilot

Internal route: `/admin/growth`. The working label is مرغی; the business and repository remain Iboren.

## Data and access

- The public capability catalog contains 17 Robin reference names and a separate candidate list. Unknown price, Sweden eligibility, profile presence and publication are explicitly unknown. Free routes are not published profiles. Google/Search Console and Bing/Webmaster belong to shared families; measurement tools are not extra listings.
- Private account observations and search metrics are stored in `growth_documents`, not committed to this public repository. Existing company reference defaults contain public facts only. Legal name, conflicting opening hours and actual work photographs remain unconfirmed until reviewed.
- Every API request verifies the Supabase token with `getUser`, then requires an active `user_roles` row for that verified ID. Email and user-editable metadata cannot grant access. RLS and explicit grants deny anonymous/authenticated direct access. Server credentials never reach the client.
- The only write function checks the bound admin again, uses optimistic revisions and a transaction lock, skips identical writes and records before/after history atomically. Direct table writes by service_role are revoked by the follow-up migration. Limits: 20 changes/admin/hour, 200 documents, 32 KiB/document, 180 kB/CSV, 1,000 data rows. GET uses a 60-second server cache after fresh authorization; no polling or scheduler.
- No OAuth, new account, profile publishing, messages, paid plan, ads, crawler, review generation or external write exists in this pilot. Sync is disabled. Official manual guides and internal review drafts provide the next-step queue.

## Measurement

Select the engine that produced the export for iboren.se. Both preview and save validate the five query columns in order before accessing the report. If the header does not match, check the source and file instead of relabelling another engine's data.

- Google Search Console (English export, `Queries.csv`) requires `Top queries,Clicks,Impressions,CTR,Position`.
- Bing Webmaster (normalized template) requires `Query,Clicks,Impressions,CTR,Position`.

Only the 15 allowlisted purchase-intent queries are retained. All other query strings are discarded. Blank/missing measurements remain null. No customer data belongs in these files.

Optional `Chart.csv`: `Date,Clicks,Impressions,CTR,Position`, with every day of the selected 28-day period. Scope is entered explicitly: engine, start/end, country and device. Use iboren.se only. Verify these filters in the source before import. Current and previous reports compare only if filters match and the periods are adjacent and equally long. Chart totals are kept separate from query rows; average position is weighted by impressions, not averaged across query averages. CTR is calculated from totals. Raw files are not retained by the application.

The 1–10 count is a count of **average positions**, with a measurable denominator and missing-data count. It is not a fixed Google/Bing result position or a local Maps grid rank. Place names in a query do not prove the searcher's location. Maps and AI are separate; AI discovery remains qualitative/unverified. No rank or customer-growth guarantee.

The existing GBP connector provides a dated, read-only snapshot. It is not a new always-on application connection. No paid refresh or historical upgrade is enabled. Keep unavailable comparison data unknown.

Funnel RPC returns aggregate counts only. Uniqueness approximates contact identity by normalized email across requests/bookings, avoiding converted-request double counting. Booking statuses describe the **current state of the cohort created in the period**. Completion dates, real calls, channel revenue and profit remain unknown without authoritative fields. Form-start events can undercount when tracking does not run. Do not add clicks, contacts and bookings together. UTM links contain only platform/service labels and do not yet establish revenue attribution.

## Release and rollback

1. Verify the two additive migrations: `20261208084738_growth_pilot.sql`, then `20261208090006_growth_pilot_privileges.sql`. The latter accounts for hosted Supabase default grants. No booking or RUT table is modified. On the existing Iboren project these SQL changes are already applied under hosted history versions `20261208085750` and `20261208090047`; their SQL was compared with these files after normalizing comments/whitespace. Do not execute the create-table migrations again or repair production history as part of this application release.
2. Verify anon/authenticated lack table access and function execute; service_role has table SELECT only and execute on the two functions. Audit INFO for RLS-without-policies is intentional default-deny for these server-only tables.
3. Run lint, typecheck, all tests and build. Open the protected preview with existing accounts. Verify admin GET and denied customer GET/POST. Preview and production share the same database: synthetic upload → preview → save → duplicate testing must run in an isolated database. Do not submit a real booking or save synthetic growth reports to the hosted preview.
4. Merge through the normal PR workflow only after required checks and authenticated preview verification. Keep Vercel protection intact; do not broaden OAuth redirects or issue bypass secrets merely to test.
5. Roll back the application via the prior production deployment or a revert PR. The additive tables can remain unused, preserving audit/data; no destructive down migration is needed. A Vercel rollback may pause automatic alias assignment, so explicitly review promotion state afterward.

Tests use synthetic fixtures only in the test process. Production data is never seeded from test fixtures. Existing booking, RUT, supplies and onboarding tests must continue passing.

## Verification on 2026-12-08

All 43 tests pass, including the HTTP preview/save flow, denial of non-admin requests even with a warm cache, bounded payloads, database privileges, revisions, deduplication and the existing booking/RUT regressions. Lint, typecheck and production build pass; existing unrelated lint warnings remain. Built HTML checks cover canonical/hreflang, sitemap inclusion, valid JSON-LD and 191 internal links across the nine target pages. Admin HTML is noindex and contains no private imported metrics.

Desktop and mobile presentation were inspected with a temporary local, read-only snapshot of authorized aggregate data. The mobile check used a 390px iframe because the browser viewport override did not take effect. Tab navigation, company fields, CSV controls and the platform review drawer were checked. Temporary routes and their data were removed before the release build. This visual check does not replace authenticated end-to-end testing against the preview API. The deep-cleaning enquiry link selects the existing service and city; no test booking was submitted.

The exact previously authorized preview `/profile` redirect is present. Existing Google sign-in now returns to that preview and the administrator can read the dashboard. A user-selected ordinary test account was confirmed to have no active admin role; its actual panel GET and a non-saving POST validation probe were denied. No fixture report was saved and the hosted documents/history/revisions stayed unchanged. Authenticated CSV save, deduplication and denial tests also run against independent in-memory PostgreSQL with all network traffic intercepted.

Account-switch verification exposed stale client rendering in an already-open admin tab. The panel now resets its document when the authenticated identity changes, including direct sign-in as another account without a preceding sign-out. This removes previous data, previews and in-flight responses; repeated sign-in events for the same identity and token refresh do not reload-loop. Two regression tests cover these transitions. After incorporating the existing main changes from PRs 117 and 118, all 54 repository tests pass. Final CI and deployment checks must match the release head; historical checks alone are not release approval. No OAuth scope, user role or preview-protection setting changes are required.

## Open work

Verify home-address-safe eligibility before registering any map/directory location. Resolve opening-hour discrepancies and legal name from authoritative company records. Obtain Bing Webmaster data through existing access or separately approve a new connection. Establish reliable form-start and attributable revenue data before making ROI claims. More keyword ideas remain backlog; do not mass-produce location pages.
