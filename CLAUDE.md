# Wanderwild — working notes

Buy a keepsake → scan its QR → unlock a **real tracked wild animal** → follow its
journey. Expo app + Supabase. See `PROJECT_SPEC.md` for product scope,
`SETUP.md` to get running, `docs/CHECKOUT_PLAN.md` for commerce design.

Supabase project ref: **`ylieimszldbvcqvggwoy`** (hosted; there is no local DB).

---

## Running things

- App: `cd mobile && npm start` (custom dev build required — **Expo Go won't work**,
  native Mapbox + camera). Pure JS changes need only a reload, no rebuild.
- Typecheck before committing app changes: `cd mobile && npx tsc --noEmit`.
- SQL against the hosted DB: `npx supabase db query --linked "<sql>"`.
  Multi-line SQL can fail — keep it on one line.
- Admin/content scripts in `tools/` read the service key from gitignored
  `supabase/.env`. They write to the **live** database — there's no staging.

## Conventions

- **App:** TypeScript, expo-router file routes, `StyleSheet.create` per screen,
  tokens from `mobile/src/theme.ts` (never hardcode colors/fonts), shared
  `Button`/`Input` in `mobile/src/components`. Data access goes through
  `mobile/src/api.ts` — don't call supabase directly from screens.
- **Money paths** (`supabase/functions/`) are server-authoritative: prices are always
  recomputed from the DB; the client never sends amounts. Callbacks must stay idempotent.
- Commit messages: what changed and *why*, wrapped ~72 chars.

## Hard-won gotchas — read before touching these areas

- **Assets: self-host, never hotlink.** Animal photos live in the Supabase Storage
  bucket `animal-photos`. Hotlinked Wikimedia/Unsplash URLs broke in-app. Add new
  images via `tools/photos/fetch-variants.mjs` → `assign-photos.mjs`.
- **Data licensing is a legal risk, not a formality.** "It's on Movebank so it's CC0"
  is **false** — licence is per study, some are CC-BY-NC (unusable commercially), and
  Movebank's anonymous API *hides* the licence field. Verify via GBIF's machine-readable
  `license` field (`api.gbif.org/v1/dataset/<key>`), whose `homepage` also gives the
  Movebank study id. Details in `PROJECT_SPEC.md` §3 and `tools/ingest/README.md`.
- **Track quality:** always check the max distance between consecutive points after
  thinning. A tag that goes silent leaves a gap that renders as a fake straight line
  across the map. Reject individuals over ~500 km/step; prefer a clean older track
  over a gappy recent one.
- **Mapbox `Camera`:** `defaultSettings` applies only at mount — if the track loads
  later the map sits on the default world view. Fit imperatively via a `ref` once both
  map and data are ready (`mobile/app/journey/[id].tsx`).
- **Keyboard on Android:** Expo SDK 54 edge-to-edge breaks `KeyboardAvoidingView`.
  `mobile/app/checkout.tsx` pads by live keyboard height and scrolls the focused
  field into view — copy that pattern for new forms.
- **Edge Function HTML:** the `*.supabase.co` functions domain forces `text/plain` on
  HTML responses, so a page loaded by URL in a WebView renders as source. `mobile/app/pay.tsx`
  fetches the mock page and loads it inline instead.

## Testing shortcuts — REMOVE BEFORE LAUNCH

Account tab → Testing section (only rendered in `__DEV__`):
- **Reveal** auto-scans real test codes via the normal claim path (no typing).
- **Reset my collection** needs `supabase/patch_dev_testing.sql` applied once
  (`npx supabase db query --linked -f supabase/patch_dev_testing.sql`).

Mock payments **fail closed**: they work only when the Edge Function secrets
`ALLOW_MOCK=1` and `MOCK_SECRET` (16+ random chars) are both set. Unset either and
checkout returns 503 / the callback returns 403. Never add a fallback default.

Also before launch: `drop function if exists dev_reset_me();`, unset `ALLOW_MOCK`,
switch `PAYMENT_PROVIDER=paysera`, and replace the three fabricated seed animals
(Lola, Kai, Luna — invented data among otherwise real published studies).

## Permissions

The Claude Code classifier blocks direct `supabase functions deploy`, `db push`, and
`storage cp` writes — the user runs those. Node scripts in `tools/` that use the
service key *do* work, so prefer a script over a raw CLI write.
