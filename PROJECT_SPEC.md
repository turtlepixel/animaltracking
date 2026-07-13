# Animal Journey — Project Spec

> Track a real wild animal's journey. Buy a physical keepsake (bracelet, plush, collectible card, pin, tote, bottle…), scan its QR code, and unlock a specific real animal — its journey, story, species info — with a surprise "reveal" and a collectible card gallery.

Status: **Planning / pre-build.** This document is the source of truth for scope and decisions. Nothing is built yet.

---

## 1. Concept

Inspired by [Fahlo](https://myfahlo.com/) and [aninu](https://aninu.de/en). A user buys a physical product; every product ships with a **unique QR code**. Scanning it unlocks a **specific real animal** and reveals its recorded journey on an interactive map, plus species info and a collectible card. Collecting animals (Pokémon-style) is a core loop.

**Positioning:** "Follow **[Name]**'s real journey" — *not* "live GPS tracking" (see §3, the live-data reality).

---

## 2. How it works (customer flow)

1. Customer buys a product (physical from day one). A **digital "adopt" option always ships a printed card**, so it also counts as a physical good.
2. Box contains: the product + a **card/tag with a unique single-use QR** + a generic "Scan to meet your animal" insert. **No animal named in the box** — preserves the surprise.
3. Customer scans → claim page → sign in / create account → **random reveal** of their animal 🎉.
4. A **personalized digital certificate** (animal name, photo, adopt date, dedication) is generated → shown in-app **+ emailed as PDF**.
5. Animal is added to their **collection / card binder**. Journey plays as an animated replay; species page gives context.
6. Optional upsell: a **printed keepsake certificate**, shipped *after* the reveal (no spoiler).

**Certificate model decision: Option A (digital certificate, in-app + email) + Option C (printed certificate as paid add-on).** Random reveal confirmed.

### Critical rule: assign the animal at **scan time**, not at pack time
The QR carries only a unique code. The animal is assigned on **first scan**. This is what makes both the surprise reveal *and* clean, dynamic inventory possible. Never pre-print the animal on anything in the box.

---

## 3. Data strategy (the foundation)

### The key legal insight
**"Free to view" ≠ "free to reuse in a paid product."** OCEARCH / Fahlo animals are viewable for free but licensed only through **paid conservation partnerships** — that *is* their business model. We cannot scrape or reuse them.

### The live-data reality
Nobody offers true real-time. Even aninu's "Live GPS" is **delayed 7 days** ("poacher protection" — which is also what makes partner data shareable). **Truly live GPS is expensive and restricted.** So:
- **MVP = historical / delayed journeys** replayed as an unfolding animation + "last known position." Emotionally ~identical, fully legal on open data.
- **Live/near-live = a partnership feature for later.**

### Source tiers

| Tier | Source | License | Use |
|---|---|---|---|
| **A (build now)** | [Movebank Data Repository](https://datarepository.movebank.org/) | **CC0 / CC-BY** only | MVP animals — real named individuals w/ full recorded tracks |
| **A (build now)** | [Movebank live API](https://github.com/movebank/movebank-api-doc), open studies | per-study | some ongoing studies (often need owner OK) |
| **B (education)** | [Journey North](https://journeynorth.org/) (monarchs), [Motus](https://motus.org/) | open/varies | migration stories, classroom mode |
| **C (later — partnerships)** | OCEARCH, Sea Turtle Conservancy, Save the Elephants, Happywhale, Project SNOWstorm | contract/permission | live/famous animals **+ the conservation brand story** |
| **D (never)** | scraping any tracker | ❌ ToS violation | — |

### ⚠️ Movebank license screen (must-do in the content pipeline)
Movebank Data Repository datasets carry **one of three** licenses, chosen per dataset:
- **CC0** → free commercial use. ✅ **Preferred.**
- **CC-BY** → commercial OK **but must attribute** the data owner + study. ✅ (track attribution).
- **CC-BY-NC** → **non-commercial only. ❌ DO NOT USE.**

Every dataset must be license-checked before ingest. Store the license + required attribution string with each animal record.

---

## 4. Animal roster (target 8–10 for launch)

**All 9 CC0 datasets below were verified via the Movebank REST API on 2026-07-11** (license field read directly, not assumed). CC0 = public domain, free commercial use, no attribution required (we'll credit anyway). Re-confirm at ingest as a formality.

| # | Animal | License | Verified dataset |
|---|---|---|---|
| 1 | 🐢 Galápagos giant tortoise | ✅ **CC0** | Allometric/temporal scaling of movement (46 tortoises) — DOI [10.5441/001/1.2cp86266](https://doi.org/10.5441/001/1.2cp86266) · move.549 |
| 2 | 🕊️ White stork | ✅ **CC0** | LifeTrack White Stork SW Germany 2013–2023 (Fiedler et al.) — DOI [10.5441/001/1.ck04mn78_2](https://doi.org/10.5441/001/1.ck04mn78_2) |
| 3 | 🦌 Caribou | ✅ **CC0** | South Peace Northern Caribou, BC (Seip & Price) — move.956 |
| 4 | 🐘 African elephant | ✅ **CC0** | Shuttling behavior to water, *Loxodonta africana* (Slotow, Thaker, Vanak) — DOI [10.5441/001/1.403h24q5](https://doi.org/10.5441/001/1.403h24q5) |
| 5 | 🐢 Loggerhead sea turtle | ✅ **CC0** | Oceanic loggerheads, Mediterranean (11 turtles, Hochscheid) — DOI [10.5441/001/1.1f1h87r8](https://doi.org/10.5441/001/1.1f1h87r8) |
| 6 | 🦅 Osprey | ✅ **CC0** | N. American fall migration (74 adults, Martell & Douglas) — DOI [10.5441/001/1.sv6335t3](https://doi.org/10.5441/001/1.sv6335t3) |
| 7 | 🐺 Gray wolf | ✅ **CC0** | Alberta peatland wolves (Latham & Boutin) — DOI [10.5441/001/1.7vr1k987](https://doi.org/10.5441/001/1.7vr1k987) |
| 8 | 🦅 Turkey vulture | ✅ **CC0** | Movement ecology, N & S America (Bildstein et al.) — DOI [10.5441/001/1.46ft1k05](https://doi.org/10.5441/001/1.46ft1k05) |
| 9 | 🐋 Humpback whale | ✅ **CC0** | Australia east coast, 50 whales 2008–2010 (Andrews-Goff et al.) — DOI [10.5441/001/1.294](https://doi.org/10.5441/001/1.294) |
| 10 | 🦉 Snowy owl | 🔶 **Partnership** | [Project SNOWstorm](https://www.projectsnowstorm.org/) — public + education-friendly but *not* CC0; ideal first partnership target |

Spread spans land / sea / air and cute / majestic. Add a **rarity tier** (common / rare / legendary) for collectibility.

**Screening method (repeatable for future animals):** hit `https://datarepository.movebank.org/server/api/pid/find?id=10255/move.XXXX` (or `/core/items/{uuid}`) and read `dc.rights`. Accept **CC0** and **CC-BY** (store attribution); reject **CC-BY-NC**.

---

## 5. Product / SKU catalog

The **QR is the real product**; the physical item is the delivery vehicle + keepsake.

| SKU | Role | Margin | Priority |
|---|---|---|---|
| **Collectible card** | Hero collectible; Pokémon-style; **design art to be AR-image-trackable now** | low cost / high repeat | ⭐ launch |
| **Bracelet** | Fahlo-style hero, giftable impulse buy | low | launch |
| **Plush** | Kids / gifting, higher margin | high | launch |
| **Pin / keychain** | Cheapest entry, print-on-demand | low | launch |
| **Tote bag** | Utility + walking ad | med | launch/soon |
| **Premium water bottle** | Gift & B2B/partner-gifting play; strong margin | high | soon |
| **Digital "adopt"** (ships a printed card) | Cheapest entry; validates demand; **counts as physical** | high | launch (see §7) |
| **Printed keepsake certificate** | Post-reveal upsell (Option C) | customer-paid | launch upsell |

Each purchase = random animal reveal → collection loop.

---

## 6. Feature set

**MVP (v1)**
- Order → unique QR per unit (single-use)
- Scan → claim/account → **random reveal**
- **Animal profile:** name, species, photo, fun facts, conservation status
- **Journey map:** animated replay of the real track + last known position
- **Species page:** habitat, diet, threats, range
- **Collection / card binder** (beautiful — build this in MVP; it's a retention engine)
- **Digital certificate** in-app + emailed PDF
- Attribution display for CC-BY datasets

**v2**
- Journey milestones + push notifications ("Luna crossed the Atlantic!")
- **AR: scan card → 3D animal** (design cards for image-tracking from day one)
- 3D globe reveal view
- Rarity system, badges, shareable social cards
- Conservation impact page
- Printed-certificate upsell fulfillment

**v3 / premium**
- Live/partnership animals (near-real-time, delayed)
- Gifting flow, "animal of the month" subscription
- Classroom / education mode
- Native AR plush interactions

---

## 7. Tech architecture

**Own a single, unified backend + DB across web + iOS + Android.** This is the product; do not split it.

- **Apps:** **React Native (Expo)** → iOS + Android from one codebase, shares logic with a **Next.js** web app. (Maps: Mapbox/react-native-maps. AR later: Viro or 8thWall.)
- **Backend/DB:** Node/TypeScript API + **Postgres (PostGIS** for geo tracks). Supabase or Prisma-based.
- **CMS / admin:** **An animal is a content record, never code** — `{ profile, species info, journey GeoJSON, card art, rarity, license, attribution }`. Use Payload/Sanity/Strapi or an admin panel so adding an animal = filling a form + uploading a track. This is what makes "just add animals later" real. **Design this in from day one.**
- **Commerce:** **Stripe** for payments on web + in-app (physical goods). Add **print-on-demand / 3PL** for fulfillment (cards, pins, totes). Optionally headless-Shopify later purely for logistics — not as the platform. *(Rejected: Shopify-as-platform, because it splits the DB.)*
- **QR/codes:** generate unique single-use claim codes; assign animal at claim time (enables reveal + dynamic inventory).
- **Data pipeline:** ingest chosen CC0/CC-BY datasets → license-screen → normalize tracks → **cache locally** (never hit source live) → store per-animal journeys.

---

## 8. App Store compliance (IAP)

| SKU | Sell in-app via Stripe? | Risk |
|---|---|---|
| Physical goods (bracelet, plush, card, pin, tote, bottle) | ✅ Required (IAP is *forbidden* for physical) | None |
| Digital "adopt" **bundled with a mailed card** | ✅ Counts as physical | None |
| Pure digital-only, delivered in-app | ⚠️ Web only, or use IAP (15–30%) | Flagging risk outside US if done in-app |

Rule of thumb: **every SKU ships something physical (even a printed card)** → the whole catalog is physical goods → no Apple/Google commission, no anti-steering trap. This is the same, well-established path Amazon/Nike/Etsy use.

---

## 9. Business & conservation model

CC0 data gives a legal product but **not** the built-in conservation donation story that drives these purchases emotionally. So:
- **Pledge a % to conservation orgs from day one**, even before formal data partnerships.
- Treat that as the **on-ramp to Tier C partnerships** (which unlock famous/near-live animals + the strongest brand story).
- Match aninu/Fahlo framing: "your purchase funds real conservation," and use the **7-day delay** framing when partner/live data arrives.

---

## 10. Roadmap

1. **Lock the roster & licenses** — confirm 8–10 CC0/CC-BY datasets, download & cache tracks, record attribution.
2. **Prototype the "wow"** — one animal: scan → reveal → animated journey. Build this first; it's make-or-break.
3. **Collection binder** — beautiful card gallery + rarity.
4. **Commerce + QR claim** — Stripe + unique code generation + claim/reveal + certificate email.
5. **Fill roster + species pages + polish.**
6. **Conservation partnership outreach** (brand story + eventual live animals).
7. **v2:** AR card scanning, 3D globe, notifications, printed-cert upsell.
8. **v3:** native apps polish, live animals, subscriptions, education mode.

---

## 11. Open decisions / to confirm

- Final animal roster (which of the ⚠️ candidates survive license check).
- Brand name & visual identity.
- Card art direction (must be AR-trackable — distinct, high-contrast, asymmetric).
- Rarity tiers & drop rates for the random reveal.
- Which conservation orgs to approach first (Save the Elephants and Project SNOWstorm are natural early targets — they map to roster animals).
- Fulfillment partner (print-on-demand vs 3PL) per SKU.

---

## 12. Reference links

- Movebank Data Repository — https://datarepository.movebank.org/
- Movebank API docs — https://github.com/movebank/movebank-api-doc
- Movebank data policy — https://www.movebank.org/cms/movebank-content/data-policy
- Project SNOWstorm — https://www.projectsnowstorm.org/
- Journey North (monarchs) — https://journeynorth.org/
- Motus Wildlife Tracking — https://motus.org/
- GTOPP (marine predators) — https://gtopp.org/
- Fahlo (reference) — https://myfahlo.com/
- aninu (reference) — https://aninu.de/en
