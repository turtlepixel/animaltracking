# Wanderwild — setting up on a new computer

Everything needed to get from a fresh `git clone` to a running app.

> **The one thing git does NOT carry: `.env` files.** They're gitignored (correctly —
> they hold secrets), so they do **not** come with the clone. Recreating them is
> step 2 below and is the most common reason a fresh machine fails to start.

---

## 1. Prerequisites

| Need | Notes |
|---|---|
| **Node.js 22.x** | Developed on v22.14.0 / npm 10.9. Node 24 works but a lint plugin prints a harmless deprecation warning. |
| **Git** | — |
| **A phone with the dev build** | The app uses native modules (Mapbox, camera), so **Expo Go will not work** — you need the custom dev build. If your phone already has "Wanderwild (dev)" installed, nothing to do. Otherwise see §6. |
| **Supabase account access** | The project is hosted, not local. Project ref: `ylieimszldbvcqvggwoy`. |

```bash
git clone https://github.com/turtlepixel/animaltracking.git
cd animaltracking
```

---

## 2. Create the two `.env` files  ← the step people forget

### `mobile/.env` — the app
Copy the template and fill it in:
```bash
cp mobile/.env.example mobile/.env
```
| Key | Where to get it |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | `https://ylieimszldbvcqvggwoy.supabase.co` |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Supabase dashboard → Project Settings → API Keys → **Legacy** → `anon`. Public/safe to ship. |
| `EXPO_PUBLIC_MAPBOX_TOKEN` | Mapbox account → a **public** `pk.…` token. Safe in the bundle. |
| `MAPBOX_DOWNLOAD_TOKEN` | Mapbox → **secret** `sk.…` token with `DOWNLOADS:READ`. Build-time only, never shipped. |

### `supabase/.env` — the admin tools
Not in `.env.example` because it holds the most dangerous key. Create it by hand:
```
SUPABASE_URL=https://ylieimszldbvcqvggwoy.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<legacy service_role key>
```
Get it from Supabase dashboard → Project Settings → API Keys → **Legacy API keys** → `service_role`.

> ⚠️ Use the **legacy `service_role`** key (a long `eyJ…` JWT), *not* "Secret keys → default"
> (`sb_secret_…`). Everything in this repo, including the deployed Edge Functions, expects the
> legacy one. This key **bypasses all row-level security** — it belongs only in this gitignored
> file. Never put it in `mobile/.env` or anything that ships in the app.

Only the tools in `tools/` need this file; the app itself does not.

---

## 3. Install dependencies

```bash
cd mobile && npm install && cd ..
cd tools/photos && npm install && cd ../..
cd tools/fulfillment && npm install && cd ../..
```
`tools/ingest` has no dependencies (pure Node built-ins).

---

## 4. Link the Supabase CLI

No global install needed — `npx` works:
```bash
npx supabase login
npx supabase link --project-ref ylieimszldbvcqvggwoy
```
This enables running SQL against the hosted database without a password:
```bash
npx supabase db query --linked "select count(*) from animals;"   # expect 32
```

---

## 5. Run the app

```bash
cd mobile
npm start
```
Then open the **Wanderwild dev build** on your phone (not Expo Go) and connect.

### If the phone can't connect to the dev server
This bites whenever the network changes. Symptom: `failed to connect to /192.168.x.x (port 8081)`.

1. **Phone and computer must be on the same network.** Phone on 4G while the laptop is on
   Wi-Fi will never work. (Laptop on the phone's hotspot is fine — that counts as the same network.)
2. **Metro can cache a stale IP.** Restart with the cache cleared:
   ```bash
   npx expo start -c
   ```
3. Check the IP Metro advertises matches your active adapter (`ipconfig`). Ignore
   `vEthernet (Default Switch)` — that's a Hyper-V virtual adapter the phone can never reach.
4. VPNs and "guest" Wi-Fi (client isolation) both block it.

---

## 6. Rebuilding the dev build (only if the phone doesn't have it)

Needed only when native modules change or on a new phone — **not** for JS changes.
```bash
cd mobile
npx eas login
npx eas build --profile development --platform android
```
Install the resulting APK on the phone. Pure JS/TS edits just need a reload.

---

## 7. What lives where

```
mobile/              Expo app (expo-router). All app code.
supabase/
  migrations/        schema (0001-0006). 0005/0006 = the animal roster.
  functions/         Edge Functions: create-payment, payment-callback, mock-pay
tools/
  fulfillment/       fulfill.mjs — list paid orders, print QR cards, mark shipped
  photos/            photo pipeline + live Movebank ingest + milestone generator
  ingest/            ingest-movebank.mjs — archival Movebank DOI → SQL
docs/                CHECKOUT_PLAN.md, BACKEND_ARCHITECTURE.md
PROJECT_SPEC.md      product spec, data-licensing rules, roadmap
CLAUDE.md            conventions + gotchas (read this if using Claude Code)
```

### Tool commands
```bash
# Fulfillment (needs supabase/.env)
cd tools/fulfillment
node fulfill.mjs list                    # paid orders awaiting shipment
node fulfill.mjs cards <order-id>        # printable QR cards -> cards-<id>.html
node fulfill.mjs ship <order-id> --tracking <n>

# Content (needs supabase/.env)
cd tools/photos
node fetch-variants.mjs                  # download CC0/CC-BY photos from iNaturalist
node assign-photos.mjs                   # upload to Storage + one photo per animal
node ingest-movebank-live.mjs            # refresh/add live CC0 animal tracks
node gen-milestones.mjs                  # derive milestones from real tracks
node seed-products.mjs                   # shop products
```

---

## 8. Current state (July 2026)

**Working:** in-app checkout (mock payments end-to-end), fulfillment tooling, 32 animals
across 14 species with distinct photos and milestones, Fahlo-style journey map
(tappable pins, stats card, 3D terrain), orders list.

**Data lives in Supabase, not git.** A fresh clone gives you the code; the animals,
photos and products are already in the hosted database, so a new computer sees them
immediately — no re-seeding.

**Not done yet:** digital certificate, transactional email (needs a domain), web
storefront, real payment provider (Paysera account), email sign-in.

**Mock checkout needs two Edge Function secrets** (it fails closed without them):
```bash
npx supabase secrets set ALLOW_MOCK=1 MOCK_SECRET=<16+ random characters>
```

**Before launch:** remove the dev testing shortcuts (see `CLAUDE.md`), unset
`ALLOW_MOCK`, and switch `PAYMENT_PROVIDER` to `paysera`.
