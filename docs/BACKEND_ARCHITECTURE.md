# Wanderling — Backend & Architecture Plan

_Status: draft for review. Derived directly from the v2 clickable prototype (17 screens)._

This document designs the backend, data model, and supporting systems for Wanderling:
a mobile + web app where a physical keepsake (or digital adoption) carries a QR code that
unlocks a **real, satellite-tracked wild animal**, revealed at random. Users follow the
animal's recorded journey, collect it as a card, learn about the species, and fund conservation.

---

## 1. Principles

1. **One source of truth.** The app (iOS + Android), the web store, and the admin panel all
   read/write the *same* Postgres database. No data silos. (This answers the earlier Shopify
   question — see §3.)
2. **The QR code is the product; the physical item is the delivery vehicle.** Codes are generic
   and unassigned until first scan, so the random reveal and inventory both stay clean.
3. **The individual animal is assigned at claim time, never at pack time.** Preserves the surprise.
4. **Honesty about data.** MVP uses historical open-license tracks replayed on a clock. We label
   it as a recorded journey, never fake "live GPS." Attribution is shown where the license requires it.
5. **Physical vs digital is a compliance boundary, not a UX detail.** It dictates how money is
   collected (see §7).

---

## 2. Recommended stack

| Layer | Recommendation | Why |
|---|---|---|
| Mobile app | **React Native (Expo)** | One TS codebase → iOS + Android; matches a JS/TS toolchain; OTA updates; Expo push. |
| Web (store, marketing, web-claim) | **Next.js** | Shares TS types & validation with the app; SSR for SEO on species/shop pages; hosts Stripe web checkout. |
| Backend / DB | **Postgres + PostGIS**, via **Supabase** | Relational commerce data + geospatial journeys in one engine. Supabase gives Auth, Storage, Realtime, row-level security out of the box — fastest path for a small team. |
| Custom services | **Node/TypeScript** (small service or Supabase Edge Functions) | For the tracking-ingestion cron, claim/assignment logic, Stripe webhooks, certificate rendering — logic that shouldn't live in the client. |
| Payments | **Stripe** (Checkout + Payment Intents + Stripe Tax) | Handles EU VAT/OSS, shipping, cards, wallets. See §7 for the store-tax question. |
| Transactional email | **Resend / Postmark** | Certificate PDFs, order confirmations, journey digests. |
| Object storage + CDN | **Supabase Storage / S3 + CloudFront** | Animal photos, card art, range maps, generated certificate PDFs. |
| Push | **Expo Push → APNs/FCM** | Journey update notifications ("Lola crossed the Atlantic"). |
| Admin panel | **Custom (Next.js) or Retool/Payload** | Manage animals, codes, batches, orders, content, donations. |
| Errors/observability | **Sentry + structured logs** | |

**Alternative if you want maximum control:** custom Node (NestJS/Fastify) + your own Postgres +
Clerk/Auth0 for auth. More work, more flexibility. Recommend starting on Supabase and extracting
services later only if you outgrow it.

**Hosting strategy (cost vs ops):** start on **Supabase Cloud, EU/Frankfurt region** — gives GDPR
data residency with near-zero ops, so MVP velocity stays high. Postgres is portable, so plan a
migration to a **self-hosted Supabase on Hetzner** (Coolify, ~€7–40/mo) once the Cloud bill crosses
**~$200/mo** or data-sovereignty demands it. Self-hosting is cheaper on infrastructure at every stage
but adds real ops (backups, patching, upgrades, email deliverability, monitoring) — don't take that on
during MVP.

---

## 3. The commerce architecture (reconciling the Shopify question)

You were right to push back on a Shopify storefront. The **product/tracking/QR/journey core must
be your own DB** — that's the app. But you still want a proven engine for the parts that are pure
undifferentiated pain: **payments, tax, and fulfillment ops.**

Recommended split:

- **Your Postgres = source of truth** for users, animals, journeys, claim codes, adoptions,
  products, orders, conservation ledger.
- **Stripe = checkout + payments + tax** (Stripe Tax for EU VAT). Not Shopify's storefront.
- **Fulfillment (physical packing/shipping):** start by self-fulfilling or a lightweight 3PL.
  If ops volume grows, plug in a 3PL/OMS or use **Shopify purely as a back-office fulfillment
  system** (not the storefront) via its Admin API. The QR-code allocation stays in your DB either way.

This keeps one database and a clean QR→animal binding, while not reinventing tax/shipping.

---

## 4. Data model (core tables)

Postgres. `id` = uuid pk unless noted. Timestamps in UTC. Geo columns use PostGIS `geography(Point,4326)`.

### Identity & collection
- **users** — `id, email, display_name, locale, marketing_consent, created_at`
  _(Auth handled by provider; this is the profile row.)_
- **adoptions** — the user↔animal "unlock". `id, user_id, animal_id, claim_code_id, source(enum: product|digital|gift), rarity_revealed, dedication, certificate_url, adopted_at`
  - Many users can adopt the same animal (real tracked animals are shared, not consumed).

### Animals & biology
- **species** — `id, common_name, scientific_name, category(enum: sea|land|air), iucn_status, habitat, diet, range_description, threats(jsonb: [{name,severity}]), fun_facts(jsonb), hero_image, range_map_image, conservation_notes`
- **animals** (individual tracked animals) — `id, species_id, name, rarity(enum: common|rare|legendary), assign_weight(numeric), tagged_lat, tagged_lng, tagged_place, tagged_on, tracker_type, status(enum: active|complete|retired), is_assignable(bool), hero_image, card_art, total_km(cached), total_days(cached), last_known_lat, last_known_lng, last_known_at, data_source_id`
- **journey_points** — `id, animal_id, ts, geo(geography Point), cumulative_km, source_batch` — the big table; index on `(animal_id, ts)`.
- **journey_milestones** — `id, animal_id, day_number, ts, title, description, place_label, cumulative_km` — editorial highlights shown on the journey screen.

### Data provenance (licensing lives here — see §8)
- **data_sources** — `id, provider(movebank|ocearch|partner|…), study_id, study_url, license(cc0|cc-by|partner), attribution_text, ingest_config(jsonb), delay_days, last_synced_at`

### Commerce
- **products** (SKUs) — `id, type(bracelet|plush|pin|keychain|tote|bottle|card|digital), title, unlock_species_id | unlock_category, price_cents, currency, variants(jsonb: colors/sizes), description, images(jsonb), conservation_cents, active`
- **claim_codes** — `id, code(unique, high-entropy), status(unclaimed|claimed|void), unlock_species_id | unlock_category, batch_id, product_id, order_id, claimed_by_adoption_id, created_at, claimed_at`
- **code_batches** — `id, label, count, product_id, printed_at, notes`
- **orders** — `id, user_id, stripe_payment_intent, status, subtotal_cents, shipping_cents, tax_cents, total_cents, conservation_cents, shipping_address(jsonb), fulfillment_status, created_at`
- **order_items** — `id, order_id, product_id, variant, qty, unit_price_cents, cert_addon(bool), allocated_code_ids(jsonb)`

### Conservation & engagement
- **conservation_partners** — `id, name, region, description, url, species_ids(jsonb)`
- **donations_ledger** — `id, order_id, partner_id, amount_cents, allocated_at` — powers the "$X donated / nests patrolled" impact numbers with real, auditable figures.
- **notifications** — `id, user_id, animal_id, type, title, body, sent_at, read_at`

---

## 5. Core subsystems

### 5.1 Tracking ingestion & the "replay vs live" clock
- **MVP (historical, open-license data):** pre-load each animal's full track into `journey_points`,
  precompute `cumulative_km` and milestones. The map screen replays this track.
- **The clock decision (recommended):** anchor each user's replay to *their* `adopted_at`, so the
  animal appears to progress over time from when they adopted it — staggered per user, feels alive,
  and drives push notifications. **Label it clearly as a recorded journey** (ethics + honesty).
- **Later (live partner feeds):** a scheduled ingestion job pulls new points from partner APIs,
  applies a `delay_days` (e.g. 7 days, anti-poaching — same pattern aninu uses), appends to
  `journey_points`, updates `last_known_*`, and fires milestone notifications.
- **Delivery optimization:** serve **downsampled polylines** (Douglas–Peucker) for the map; full
  resolution on demand. Tracks can be thousands of points — never ship raw to the client.

### 5.2 Claim → assignment → reveal (the rarity engine)
1. `POST /claim { code }` → validate code is `unclaimed` (rate-limited; codes high-entropy to prevent guessing).
2. Determine eligible pool: animals of the code's `unlock_species_id`/`category`, `is_assignable = true`.
   - Note from the prototype: the **product picks the species**, the **reveal picks the individual + rarity**.
3. **Weighted random pick** by `assign_weight` (legendary animals weighted low). Because animals are
   shared, there's no inventory depletion — assignment is pure weighted random.
4. Create `adoption`, mark code `claimed`, return the reveal payload (animal + rarity + first journey frame).
5. Generate the certificate asynchronously; email it; make it available in-app.

### 5.3 QR code lifecycle & fulfillment binding
`generate batch → print on tags → attach to products → order paid → allocate unclaimed codes to
order_items → ship → user scans → claim`. The code carries only a unique token (and optionally a
species constraint); it holds **no animal identity** until claimed. This is what lets pack-time and
reveal-time be decoupled.

### 5.4 Payments & App Store compliance ⚠️
- **Physical goods** (bracelet, plush, pin, keychain, tote, bottle, card): Apple/Google **require**
  external payment (not IAP). Use Stripe. Zero platform commission. ✅
- **Digital adoption ($10, no physical item):** this is digital content consumed in-app → on iOS,
  Apple's rules would require **IAP**. **Decision: sell it on the web only** (see model below).
- **Printed keepsake certificate add-on:** ships physically → external payment, fine.

**Chosen model (competitor-proven): the app sells nothing; everything is sold on the web.**
Both Fahlo and aninu avoid the App Store digital-goods rule entirely by making the app a **free
unlock + tracking client** and selling **all** products (physical *and* digital adoption) on their
**website via Stripe**. Wanderling does the same:
- 100% of revenue, no 30% platform cut, no digital-goods review risk.
- The app = free download → scan QR / claim code → reveal → follow journey → collect. No checkout in-app.
- **RevenueCat is not needed** for this model (it's an IAP/subscription layer). Only revisit it if we
  later add an **in-app subscription** ("Wanderling+") or in-app digital impulse buys — then it becomes
  the cleanest way to manage IAP across iOS+Android. For MVP: Stripe on web only.

### 5.5 Certificates
Server-side render (HTML→PDF) with animal + adopter + dedication → store in object storage → email
+ in-app view + "Download PDF". Printed add-on routes the same data to a print partner.
**Moderate dedications** (profanity filter + manual review) since they appear on shareable cards/certs.

### 5.6 Push / journey notifications
Ingestion (or the replay clock) detects a crossed milestone → writes `notifications` → Expo push.
Powers the bell badge and "Lola · crossing the Atlantic" home CTA seen in the prototype.

### 5.7 Conservation accounting
`donations_ledger` records the per-order conservation cut allocated to `conservation_partners`.
The impact numbers in the UI ("$18 donated", "214 nests patrolled") should trace to real ledger
rows and partner reporting — or be clearly labeled as program-wide estimates. Don't hardcode.

### 5.8 Content & admin
Species/animal editorial content, milestones, and images need a workflow. MVP: an **admin panel**
(Next.js) over the DB, or a headless CMS (Payload/Sanity). Admin also manages code batches, orders,
fulfillment status, and the donation ledger.

---

## 6. API surface (key endpoints)

```
Auth                         (provider: Supabase Auth — Apple, Google, email)
POST   /claim                { code } → validate + assign + reveal payload
GET    /me                   profile + conservation impact
GET    /me/animals           collection (binder)
GET    /animals/:id          profile
GET    /animals/:id/journey  ?from&to → downsampled points + milestones
PATCH  /adoptions/:id        { dedication }
GET    /adoptions/:id/certificate.pdf
GET    /species/:id
GET    /shop/products
POST   /checkout             → Stripe session (physical); web-only for digital adoption
POST   /webhooks/stripe      → create order, allocate codes, trigger fulfillment + emails
GET    /me/orders
GET    /me/notifications
```

Data mutations from the client go through these endpoints (or Supabase RLS-protected queries), never
raw table writes.

---

## 7. Licensing, legal & privacy constraints (do not skip)

- **Dataset licenses are not uniform.** Movebank studies are individually **CC0**, **CC-BY**, or
  **CC-BY-NC**. Because Wanderling is **commercial**:
  - ✅ **CC0** — use freely, no attribution required (attribution still nice).
  - ✅ **CC-BY** — usable commercially **but you must display attribution** → that's why
    `data_sources.attribution_text` exists and must render in the animal/journey UI.
  - ❌ **CC-BY-NC** — **non-commercial only. Cannot be used.** Screen these out at ingestion.
  - Store the license per source and **block NC data by policy**.
- **Public-domain data ≠ partnership/endorsement.** Using CC0/CC-BY tracks is legal without a deal,
  but don't imply a researcher/org endorses Wanderling. Partnership outreach is a separate track.
- **GDPR (EU):** consent for marketing, data export/delete, minimal PII, EU data residency options.
- **Children:** the audience skews young (plush, dedications). Consider GDPR-K / COPPA — avoid
  collecting kids' data; parent-managed accounts.
- **Moderation:** user dedications are user-generated content on shareable artifacts → filter + review.
- **Localization:** competitors are multilingual (aninu ships /en + German). Plan i18n in the schema
  (translatable species/animal content) from the start; cheaper than retrofitting.

---

## 8. Environments, security, ops
- Envs: `dev` / `staging` / `prod`, separate Supabase projects + Stripe test/live keys.
- Secrets in a manager (not in repo). Stripe webhook signature verification.
- Rate-limit `/claim` and code validation; codes must be high-entropy (unguessable).
- Row-level security so users read only their own adoptions/orders.
- Backups + PITR on Postgres. Sentry for errors. CI/CD (EAS for app builds, Vercel for web).

---

## 9. Open decisions (need your call — see chat)
1. **Backend approach:** Supabase-first (recommended) vs custom Node from day one.
2. **Fulfillment:** self/3PL + Stripe (recommended) vs Shopify-as-back-office.
3. **Digital adoption on iOS:** web-only (recommended) vs IAP vs drop.
4. **Tracking model:** per-user replay clock (recommended) vs static "last known position."

---

## 10. Suggested build order
1. **DB schema + Auth + admin skeleton** (animals, species, codes, adoptions).
2. **Claim → assignment → reveal** end-to-end with 1–2 seeded animals.
3. **Journey ingestion + replay + map delivery** (downsampled polylines, milestones).
4. **Shop + Stripe checkout + code allocation + fulfillment webhook.**
5. **Certificates + email + push notifications.**
6. **Conservation ledger + impact numbers + content for 5–10 launch animals.**
7. **Hardening:** moderation, rate limits, GDPR flows, i18n, observability.
