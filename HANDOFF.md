# Iboren project handoff

Last updated: 2026-12-12
Project: Iboren cleaning/booking website
Production: https://iboren.se
Vercel preview/main: https://iboren.vercel.app
Repository: ibboabdoli-ai/iboren
Official public email: hej@iboren.se

## Working rules

- Work step by step.
- Keep changes small and reversible.
- Check deploy status after each change.
- Do not continue to the next step until the current step is verified or clearly marked as pending user test.
- Avoid unnecessary Vercel deploys and avoid wasting build minutes.
- After meaningful project changes, update this handoff.
- Treat this handoff as the project lead source of truth for future Iboren work.

## Recurring home cleaning paths (2026-12-13)

- Existing Stockholm and Södertälje hubs link to the local home service and now offer both a calculator and a guest enquiry for each of five services. The phone link appears before the home price example. Tablet information cards use a wider layout.
- Both home pages explain a separate paid first visit and an optional later agreement. Stockholm compares the calculator estimates for a single and a fortnightly visit. Availability and final prices require confirmation. No changes to calculators, booking, scheduling, RUT, database or tracking.
- Based on main after #128. Keep #129 separate. Lint, typecheck, 65 tests and build passed locally. Checked server HTML, four widths (320–1280), phone hit targets, price and guest routes in both cities without submission. For a normal 65 m² home with three rooms, one bathroom and own supplies the current display with RUT is 840 kr once or 638 kr per fortnightly visit. Verify estimates against the calculator before editing.
- After release, compare 28 days by local page. Keep phone taps, answered enquiries, genuine forms, tests, completed visits and new recurring agreements separate. No customer counts or endorsements on public pages.

## Organic local acquisition follow-up (2026-12-12)

- PR #120 is live at production commit `51d365fe1f6c3e802b6288be2f081024ba816351`. Standalone window-cleaning requests and the calculator omit floor area, rooms and bathrooms. Live www/bare-domain checks passed without submitting requests; all 59 tests and CI passed.
- PR #119 clarifies the existing Södertälje home-cleaning title and description around price examples with RUT and the no-account enquiry path. Its branch includes current main, including the published window-form fix. No prices, services, booking logic or schema are changed by the SEO diff.
- The saved Search Console baseline is Web, 2026-11-12 through 2026-12-09, all countries/devices: 7,336 impressions and 5 clicks; `hemstädning södertälje` has 166 impressions, 0 clicks and average position 47.4. Do not import this report twice or describe average position as a fixed rank.
- Google profile read-back confirms the approved cleaning plus website-development description, tracked website link, public phone and five cleaning services. All-time reviews returned 0 on December 12. True operating hours still need owner confirmation; never invent work photos or reviews. Existing Bing listing remains pending in the last December 12 dashboard check; do not register again.
- Search Console inspection on December 12 confirms `/tjanster/storstadning` is now indexed. Last crawl: December 8, 20:51:33, Googlebot smartphone; fetch successful, indexing allowed and Google-selected canonical matches the inspected URL. Do not repeat the prior indexing request.
- Robin's historical 23% is a vendor score, not a Google ranking or customer-growth percentage. No refreshed Robin report or verified customer-growth result exists. Preserve unknowns and the distinction between public profiles, candidate channels and measurement tools.

## Organic local acquisition (2026-12-07)

### Södertälje service paths (2026-12-12)

- Search Console's November 13–December 10 export records 2,053 impressions and zero clicks for `/stadning-sodertalje`, average position 56.12. This is a prioritization signal, not proof that page copy caused low clicks.
- The existing hub now explains all five bookable services, including windows and deep cleaning, with links to real service pages and direct request links that carry the selected service and Södertälje. Window guidance asks for window count/sides instead of residential size.
- Hero copy explains the customer outcome, a shared public phone link offers contact, and the final request CTA now opens the request form. The search title/description and matching visible FAQ clarify service selection and quote expectations. Canonical and language pairs still use the existing helper.
- The analytics endpoint previously allowed preview traffic into shared `site_events`. It now ignores events when the server's `VERCEL_ENV` is `preview`, before creating a database client. Isolated tests cover all five ignored events and unchanged production validation/storage. Existing rows are not changed; historical preview contamination remains unquantified.
- See PR #122 for verification, deployment and rollback information.

### Official audit and homepage image delivery (2026-12-12)

- The language link is now rendered in both homepage navigation bars beside the mobile menu. This reserves room before hydration and prevents the hover stylesheet from shifting it over the menu on narrow screens.

- The second production PageSpeed run on December 12 (13:41 CET, report `e2gjv1cjqa13x2m6cflz2d`) scored 98 mobile and 99 desktop before this draft. The header switched from fixed to sticky after first paint, moving the hero. Both homepages now start with the existing final sticky geometry and mobile sizing. The hero image and preload request high priority in the initial document. Re-measure after release to assess the actual effect.

- The Swedish hero and closing quote links now render visibly in the initial HTML. Both languages already render a request link alongside the price link. Removed the redundant client-side link injector, which could duplicate the English request button and retried up to 40 times on the Swedish homepage. Keep the two links in each section when editing these pages.

- Official PageSpeed report `7vg1uc00d6iyjfr9mvzk4y` for production: mobile/desktop performance 97; accessibility, best practices and SEO 100. Mobile LCP 2.0s, TBT 40ms, CLS 0.089; CrUX has no field data. These are laboratory scores, not rankings or customer growth.
- The homepage now mounts only visited gallery frames, preserving backward navigation and reduced-motion styles. Five unvisited raw images total 615,534 bytes and no longer load merely because transparent slides sit near the viewport. The separate hero image remains unchanged.
- Static 480/768px service-card variants and responsive srcsets reduce transfers without a new runtime image service. Original assets remain the fallback. Regenerate with `node scripts/generate-home-card-images.mjs` after `npm ci`; Sharp is already present through the locked Next dependency.
- Browser review also found long service titles clipped in the four-column desktop cards; smaller headings at that breakpoint and word wrapping keep the service names readable.
- The four original cards total 202,262 bytes; all 480px variants total 77,896 bytes, all 768px variants 144,716 bytes. Actual savings depend on viewport/device pixel ratio. No post-release PageSpeed score is claimed.
- Booking, RUT, pricing, auth, database and third-party profiles are outside this change. Rollback is a deployment revert; no migration is required. Final build, CI and browser evidence belong in the PR record; production release is separate.
- The homepage improvements in PR #121 went live at commit `5bb818b`. The 14:40 CET PageSpeed run returned 100 for all four categories on mobile and desktop. The Södertälje home-cleaning snippet change was merged separately in PR #119 at `733e9d3`.

- The user prioritizes customer acquisition without paid advertising. Do not invent reviews, customer stories or real-work photographs.
- A truthful Swedish flyttstädning post was published and verified LIVE on Iboren's Google Business Profile, linking to `/flyttstadning-sodertalje`.
- PR #111 (`14d5d82`) improved the Södertälje hub's local service links and carried service/area context into quote links. Production reached READY and the live page was checked.
- Search Console, Web, November 8–December 5: 4 clicks, approximately 6.58k impressions, average position 43.4. These are organic search metrics, separate from Google Business Profile views. This is a baseline, not a growth forecast.
- The sitemap showed Success. The December 4 indexing report showed 31 indexed pages, 27 discovered but not indexed and 6 crawled but not indexed; redirects and proper canonical alternatives are not automatically defects.
- Search Console accepted indexing requests for `/kontorsstadning-sodertalje` (not indexed, last crawl September 4) and the updated `/stadning-sodertalje` hub (already indexed). Acceptance does not guarantee indexing or ranking; do not repeatedly submit them.
- The `/hemstadning-sodertalje` update adds illustrative 65 m² prices for one-off and biweekly visits using the existing calculator, with both pre/post-RUT amounts and the shared supplies fee. It clarifies scope, conditions, preparation and account-free requests. Validation and deployment evidence belong in the PR/release record.

## Employee wage offers (2026-12-03)

The Iboren wage defaults are 170 SEK/hour for weekdays, 225 SEK/hour for weekends and ordinary public holidays, and 285 SEK/hour for major holidays. Vacation pay is displayed separately at 12% where the percentage rule applies.

The major-holiday rate takes precedence on these full calendar dates: December 24–26, December 31 and January 1, Good Friday through Easter Monday, and Midsummer Eve and Midsummer Day. This is Iboren's date-based wage schedule. Hour-by-hour OB windows are outside the current model.

The defaults become effective for a worker after an administrator approves a dated version with that worker's agreed pay terms in Personalärenden. The acceptance RPC records the employee, offer revision, work date and approved wage version atomically. Historical jobs without a wage record are labeled explicitly.

## Home-cleaning supplies (local review, 2026-12-02)

The standalone equipment branch starts from `9e51094`. Home cleaning requires a choice on each new request; the same choice transfers from the calculator. Set `NEXT_PUBLIC_CLEANING_SUPPLIES_FEE_SEK` at build time to change the proposed 199 SEK fee (whole SEK including 25% VAT per visit). Only labour is eligible for RUT and date premiums. Existing booking notes retain the quoted choice and amount. Office cleaning uses a monthly quotation, move-out and deep cleaning depend on condition and scope, and window work can require specialist access equipment. Those services keep their existing quote pending equipment review. Iboren supplies required PPE regardless of the choice.

Local checks cover both languages, customer/admin email rendering, eight weekly visits and a duplicate submission, plus Chrome at 390 and 1280 pixels. New photographs are illustrative ImageGen images of a domestic set and a professional travel kit.

## Admin UI compactness work (2026-12-01)

- PR #85 was merged into `main` and its production deployment reached `READY` on 2026-12-01.
- The admin layout now uses one compact Swedish navigation. The public header, operations promo, and public chat no longer appear over `/admin` pages.
- Booking and public request dashboards use shorter headings, compact search/status controls, and cards that wrap long text. Operations counters use three columns at desktop widths instead of six.
- Admin roles remain available in a collapsed section; booking status, assignment, pricing, and public request conversion logic were not changed.
- Local typecheck, lint, and production build passed. Visual browser testing is pending because the browser's saved security setting denied access to the local preview origin.
- PR #86 was merged and deployed: booking cards start collapsed and reveal status actions, cleaner assignment, request details, and internal notes only when opened. The duplicate Supervisor button injected by `app/admin/template.tsx` was removed; Supervisor remains in the admin tools menu.
- Status clarity follow-up branch `codex/admin-booking-status-clarity`: the booking list will show booking status and staff confirmation separately. A confirmed cleaner does not automatically confirm the customer's booking or send its status email. This is display-only; no booking or assignment status is changed.

## Business context

Iboren is being built as a serious local cleaning services business in Södertälje and Stockholm.

Main positioning:
- Local cleaning company, Swedish-first.
- Services for private customers and companies.
- Clear pricing, RUT handling, simple booking, and fast follow-up.
- Website must feel like a real Swedish cleaning business, not a tech/AI product.

## Tax, registration and accounting context

### Preliminary tax / debiterad preliminärskatt

- Skatteverket has sent a `Debiterad preliminärskatt` letter.
- For tax year 2026, debiterad preliminärskatt is `0 kr`.
- For now, nothing is paid for preliminärskatt.
- If real income/profit starts, `preliminär inkomstdeklaration` should be updated.

### VAT / moms

- Skatteverket has sent a `Mervärdesskatt / moms` letter.
- Iboren / verksamheten is registered for moms from `20 maj 2026`.
- Sales of services in Sweden must charge moms.
- Cleaning services should normally use `25% moms`.
- Because moms was chosen voluntarily, moms must be charged even if omsättning is under `120 000 kr`.
- This applies until `31 december 2028`.
- Earliest possible return to momsbefrielse is likely `1 januari 2029`, if conditions are met.
- Current decision: keep moms registration because it is more professional and better for Iboren's growth.

### Pricing and invoice implications

For the website:
- Prices for private customers should be displayed as `inkl. moms`.
- Add wording such as: `Alla priser visas inklusive moms för privatpersoner.`
- For private customers with RUT, write clearly:
  - `Pris efter RUT: X kr`
  - `Moms ingår`

For invoices, the preferred structure is:
- `Pris exkl. moms`
- `+ Moms 25%`
- `= Pris inkl. moms`
- `- RUT-avdrag`
- `= Att betala`

Pending tax/accounting verification:
- Check the moms reporting period in Skatteverket / Mina sidor: månad / kvartal / år.
- Even if sales are zero, a zero momsdeklaration may still be required depending on the reporting period.
- Create folder `Iboren Bokföring 2026` and save Skatteverket letters there.
- After the first customer, prepare invoice workflow with moms and RUT correctly.

## Email, DNS and domain context

### Email status

- Domain `iboren.se` has been moved to Cloudflare and Cloudflare is active.
- Previous Inleed DNSSEC/DS record was removed.
- Cloudflare Email Routing is active.
- Email address `hej@iboren.se` has been created.
- `hej@iboren.se` forwards to the user's personal Gmail.
- Email test was completed and works.
- Official public Iboren email from now on: `hej@iboren.se`.

### DNS / hosting caution

- The site is hosted on Vercel.
- Do not move the site to webhotell.
- Do not enable Cloudflare proxy for Vercel website records.
- Keep Vercel website DNS records as `DNS only`.
- Do not change DNS / MX / TXT without checking first.

### Email / contact follow-up tasks

- Add `hej@iboren.se` to Google Business Profile, website footer, contact page, Facebook and Instagram.
- Test `/boka` and booking forms so booking emails arrive correctly.
- Later check Vercel environment variable: `BOOKING_TO_EMAIL=hej@iboren.se`.

## Current project status

### Site review and local search

- The Swedish and English public pages share one map for canonical URLs and language alternates in page metadata and the sitemap. The homepage contains the organization and service catalog markup. Private review links are marked noindex, and analytics accepts only known public page paths.
- Customers can start an unbinding request directly from the homepage. Service and city pages can prefill the corresponding request fields. The price calculator presents an estimate only after required details are filled in.
- Measure organic search clicks, impressions and average position in Search Console when access is available. Use the existing analytics events to follow visits, quote clicks, and request submissions as separate counts.

### Booking request delivery and dates

- Public requests are confirmed after storage succeeds or Resend accepts the admin email. If both fail, the form shows an error and keeps the entered details. The customer confirmation is sent only after one of those delivery paths succeeds.
- Both booking APIs reject invalid calendar dates and use Stockholm time to determine whether a date is in the past.

### Chat widget integration

- Current public chat widget source should be `https://chat.proffera.se/widget.js?v=20260616-4`.
- The widget is loaded in `app/layout.tsx` with `data-client-id="iboren"` and `data-api-base="https://chat.proffera.se"`.
- Legacy Service AI Chat assets should not be loaded by the public site.

### Calculator and booking flow

Completed:

- Swedish and English price calculators exist on `/priser` and `/en/prices`.
- Calculator starts with empty numeric/default input fields so customers enter their own values.
- Calculator hides the useful price estimate until required details are filled.
- Calculator has RUT display and risk/status level.
- Bathroom/Bathrooms logic blocks clearly unrealistic bathroom counts compared with size.
- Add-ons are aligned between calculator and booking.
- Calculator data is captured when the customer clicks the calculator CTA.
- Booking autofill has been rebuilt to separate service and extras more safely:
  - Calculator service maps only to booking service.
  - Calculator add-ons/tillval maps only to booking extra services.
- Booking now displays a `Prisindikation från kalkylatorn` card when entered from the calculator:
  - Före RUT / totalpris
  - Efter RUT / kundpris
  - Estimated time when available
  - Moms ingår
  - RUT status text
- Booking submission now forwards calculator RUT state into the API payload so Admin email says RUT Ja when calculator RUT is selected.
- `BookingValueSanityGuard` was added to clean unrealistic autofilled values:
  - Rooms > 20 becomes blank.
  - Bathrooms above a size-based maximum becomes blank.
  - Floor > 60 becomes blank.

Aligned add-ons:

SV:
- Fönsterputs
- Ugn
- Kyl/frys
- Balkong
- Grovstädning
- Skåp/lådor

EN:
- Window cleaning
- Oven
- Fridge/freezer
- Balcony
- Deep cleaning
- Cabinets/drawers

Add-on prices before RUT:
- Fönsterputs / Window cleaning: 700 kr
- Ugn / Oven: 350 kr
- Kyl/frys / Fridge/freezer: 350 kr
- Balkong / Balcony: 450 kr
- Grovstädning / Deep cleaning: 650 kr
- Skåp/lådor / Cabinets/drawers: 450 kr

Moms/pricing note:
- Website price copy must clarify that prices for private customers are shown including moms.
- Calculator and booking email should continue to distinguish before RUT / after RUT clearly.

### Step 50F/50G — Calculator snapshot, booking autofill and Admin email QA

Implemented:

- Helper: `app/BookingSubmissionSnapshot.tsx`
- Helper: `app/BookingRutEnhancer.tsx`
- Helper: `app/BookingValueSanityGuard.tsx`
- Enabled in: `app/template.tsx`
- On booking submit, calculator snapshot and final submitted booking are appended to `notes` before POST to `/api/bookings`.
- Admin email receives these sections:
  - `--- Calculator snapshot ---`
  - `--- Final booking submitted ---`
  - `--- Changes after estimate ---`

Latest production-tested result:

- Admin email is received.
- Calculator inputs are included.
- Final booking values are included.
- Extra services are included.
- RUT is now correct in Admin email when calculator RUT is selected.
- Price before RUT and price after RUT are included in Admin email.
- Booking form now shows calculator price indication card.
- Language translations such as `Home cleaning` vs `Hemstädning` and `One-time` vs `Engång` are not reported as real changes.
- Customer free text is shown separately and no longer repeats the whole property-details block.
- `Private customer` no longer appears as selected add-on.

Recent commits:

- `f3e89b96c014bf36385479a1b86567889b3514be` — restored calculator snapshot capture before booking autofill.
- `e0c189290a8242148b7fdea5f0df452ff23eda8f` — cleaned Admin email snapshot formatting and false changes.
- `c79b5cfbbeca60e4632205a98ef4446d4f457974` — fixed BookingRutEnhancer syntax error after failed deploy.
- `9f4253e467f629a0007e7f2a77826653efd19305` — sends calculator RUT state with booking payload.
- `45e62b2911037a2507421ef4996d56ece3ffbef5` — shows calculator price estimate inside booking form. Vercel success.
- `85d030b1e12b2ffb1c57f6304dda197ced337a5f` — added booking value sanity guard.
- `bffa0766643487b2460aa04dcac927378058838c` — enabled booking value sanity guard in template. Vercel pending at time of this handoff update.

## Important files touched recently

- `app/PriceCalculator.tsx`
- `app/EnglishPriceCalculator.tsx`
- `app/PriceCalculatorEmptyDefaults.tsx`
- `app/BookingRutEnhancer.tsx`
- `app/BookingCalculatorAutofillFix.tsx`
- `app/BookingAutofillSafetyGuard.tsx`
- `app/BookingSubmissionSnapshot.tsx`
- `app/BookingValueSanityGuard.tsx`
- `app/template.tsx`
- `app/api/bookings/route.ts` was inspected but not heavily changed for Step 50F/50G.
- `HANDOFF.md`

## Known pending verification

User should retest after latest deploy:

1. `/priser`
   - Fill calculator.
   - Choose service `Hemstädning`.
   - Add add-ons such as `Fönsterputs`, `Ugn`, `Skåp/lådor`, `Grovstädning`.
   - Continue to booking.
   - Confirm service stays `Hemstädning`.
   - Confirm add-ons appear under Extra services.
   - Confirm price card appears in booking with Före RUT / Efter RUT / Moms ingår.
   - Test unrealistic values: Size 55, Rooms 55, Bathrooms 5, Floor 555. Expected: Rooms and Floor become blank; Bathrooms should become blank if above the size-based maximum.
   - Submit booking.
   - Admin email should include calculator snapshot and final booking.
   - Admin email should NOT mark `Home cleaning -> Hemstädning` or `One-time -> Engång` as real changes.
   - Admin email should not list `Private customer` as an add-on.

2. `/en/prices`
   - Same flow in English.
   - Confirm `Home cleaning` does not become `Window cleaning` when Window cleaning is an add-on.
   - Confirm Admin email includes the same snapshot sections.

3. Email send behavior
   - Confirm submit does not get stuck at `Skickar bokningsförfrågan...` / sending state.
   - Confirm Admin email is received.
   - Confirm customer confirmation email is still received.

4. Moms/pricing copy
   - Add or verify wording: `Alla priser visas inklusive moms för privatpersoner.`
   - For RUT price presentation, verify wording includes `Moms ingår` where appropriate.

## Next recommended step

Step 50G-Final QA — retest latest guard

Goal:
- Confirm `BookingValueSanityGuard` cleans unrealistic autofilled values after deploy.
- Confirm price card remains visible.
- Confirm no regression in Admin email.

Step 50H — Moms and official contact cleanup

Goal:
- Add `hej@iboren.se` to visible contact areas.
- Check if `BOOKING_TO_EMAIL` should be changed to `hej@iboren.se` in Vercel.
- Add private customer price wording about moms included.
- Ensure invoice/RUT wording supports moms + RUT correctly.

## Current caution

The current Step 50F/50G implementation is still low-risk: it appends snapshot data to `notes` before existing API submission, instead of making a large API/database migration.

If later we need structured reporting, improve in this order:
1. Add typed `calculatorEstimate` to API payload.
2. Store calculator snapshot in Supabase JSONB column.
3. Render clean section in Admin email.
4. Render in Admin dashboard.

Tax/accounting caution:
- Information in this handoff is based on the user's Skatteverket letters and project decisions.
- Confirm exact moms reporting period in Skatteverket before deadlines.
- For invoice handling, verify with accounting/bookkeeping if unsure.

## Local price guides and enquiries (2026-12-13)

- The Swedish home price guide links directly to the calculator and guest enquiry with Hemstädning selected. The general RUT guide links to the existing price examples for home and window cleaning in Södertälje and move-out cleaning in Stockholm.
- Those three example sections now offer both routes with service and city retained. Example prices in descriptions use the same estimates as the pages. No pricing, RUT, booking logic, database or tracking changes.
- Local lint, typecheck, 65 tests and build passed. Four widths from 320 to 1280 px, canonical URLs, sitemap, structured data and eight calculator and guest journeys passed without submitting requests. Search performance needs fresh post-release data.
