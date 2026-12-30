# Wanderling — working notes

Buy a keepsake → scan its QR → unlock a **real tracked wild animal** → follow its
journey. Expo app + Supabase. See `PROJECT_SPEC.md` for product scope,
`SETUP.md` to get running, `docs/CHECKOUT_PLAN.md` for commerce design.

Renamed from Wanderwild on 2026-12-25. The old name stays on purpose in the
AsyncStorage keys (`wanderwild.*.v1`), the `wanderwild` map skin id (both saved on
phones), the Expo `slug` (it must match the EAS project), applied migrations and
dated design docs. The domain is planned as `meetwanderling.com`.

Supabase project ref: **`ylieimszldbvcqvggwoy`** (hosted; there is no local DB).

---

## Running things

- App: `cd mobile && npm start` (custom dev build required — **Expo Go won't work**,
  native Mapbox + camera). Pure JS changes need only a reload, no rebuild.
- Before committing app changes: `cd mobile && npx tsc --noEmit && npx jest`
  (pure logic lives in small modules under `mobile/src/` with tests in
  `mobile/src/__tests__/`).
- Other tests: `node --experimental-strip-types --test supabase/functions/_shared/shipping.test.ts supabase/functions/_shared/lines.test.ts`
  (shipping + colour rules) and `cd tools/content && node --test` (story + store CSV).
- SQL against the hosted DB: `npx supabase db query --linked "<sql>"`.
  Multi-line SQL can fail — keep it on one line. Apply a migration with `-f <file>`, never
  `supabase db push`: the live DB has no migration history, so push would replay all of them.
- Admin/content scripts in `tools/` read the service key from gitignored
  `supabase/.env`. They write to the **live** database — there's no staging.

## Conventions

- **App:** TypeScript, expo-router file routes, `StyleSheet.create` per screen,
  tokens from `mobile/src/theme.ts` (never hardcode colors/fonts), shared
  `Button`/`Input` in `mobile/src/components`. Data access goes through
  `mobile/src/api.ts` — don't call supabase directly from screens.
- **App structure** (our own design, not Fahlo's; see
  `docs/superpowers/specs/2026-11-26-cards-redesign-design.md`): tabs Cards (home,
  with a switch: "My cards" is the trading-card binder (your cards newest first in a sideways row, then the habitat sets), "Learn & play" holds the games,
  Big ideas and quizzes to try; `/cards?view=play` opens it) · Atlas (opens on the whole globe, turning to an animal only while you browse; kept clear: one settings button, species wheel behind "Browse species") · Scan (raised centre button, opens
  `/scan`) · Shop · Ranger (rank card with the habitat badges, "next for your
  collection", kit shortcuts, collapsible "your journey" from `src/rangerJourney.ts`). One card = one real animal (`src/cardCatalog.ts`,
  `src/components/card/`); `app/set/[id].tsx` is one habitat; `app/card/[id].tsx` flips to the
  documentary back, whose details open in a `Drawer`.
  The welcome screen is first-run only (`src/onboarding.ts`). Tracking screen =
  `app/journey/[id].tsx`, which opens on the whole globe turned to the animal (playing the journey or
  tapping a stop zooms to the path) with a bottom sheet (Updates / About); `/animal/:id` and
  `/my-animals` just redirect. "Your impact" (`app/impact.tsx`:
  partners you support, your species' status; no money figures until a donation
  ledger exists) opens from Ranger's kit. Each habitat's relics are on `app/biome/[id].tsx`.
  Settings (gear on Ranger) holds only account, preferences and help.
  **Encyclopedia** (spec `docs/superpowers/specs/2026-12-09-encyclopedia-design.md`):
  `app/species/[id].tsx` is each animal's page (fact cards, then a quiz for animals you
  own, field notes, neighbours); `app/topic/[id].tsx` are topic pages; `app/quiz.tsx` is
  the quiz modal (a wrong answer shows a hint and stays on the question). Topic rows sit
  on each habitat page and under "Big ideas" on Cards' Learn & play side. Passing a species quiz puts an
  expert seal on its card. Facts are open to everyone; content is written for about
  age 9, and every fact carries a checked source.
- **Journey replay** (spec `docs/superpowers/specs/2026-12-13-journey-replay-design.md`):
  an owned animal's recorded track plays back at real speed from the day you got it
  (`src/replay.ts`: `trackTime = first fix + (now − adopted_at)`). Everything an owned
  animal shows — map path, cards' km/days, km relics, Atlas position, Ranger moments —
  is "so far"; places, paths, distances and speeds past today are spoilers and never
  shown (spoiler milestones stay hidden until the journey is complete). Animals you
  don't own keep their full track. Replay badges (first week, 100 / 1,000 km, complete)
  are keepsakes and don't count toward habitat level or skins. Tracks load once through
  `loadJourney` in `src/useReplays.ts`. Cards home's "Today" strip comes from `src/todayStrip.ts`.
- **Journey alerts** are scheduled by the phone (`src/notifyPlan.ts` → `src/notifications.ts`,
  asked once from Cards home by `src/useJourneyNotices.ts`): 5 pm local, at most two per
  seven days, only for animals whose bell (`adoptions.notify`) is on. No server push.
- **Games:** "Where next?" (`app/play.tsx` quick play with animals you don't own,
  `app/predict/[id].tsx` a week-ahead guess about your own animal, checked when the
  replay gets there; logic `src/guess.ts`, stars on the phone in `src/guessStore.ts`).
  "Head to head" (`app/battle.tsx`, `src/battle.ts`): your cards against wild ones with
  stats measured from the tags, both at the same journey day. The card back's third row
  is "Battle stats" (the study credit lives on the tracking screen's About tab).
  Camera mode (`app/camera/[id].tsx`) puts your card over the live camera to photograph
  and share; nothing is uploaded. True AR is deferred (no 3D models or AR library).
- **State:** `src/prefs.tsx` (units, hide-inactive, map skin) and `src/cart.tsx`
  (cart lines, no prices) persist to AsyncStorage. Every distance/speed shown goes
  through `formatDistance`/`formatSpeed` in `src/units.ts`.
- **Look and feel:** reference designs in `docs/design/`. Titles use `font.display` (Fredoka), body text Nunito.
  Coral (`primary`) is for things you press, one main coral button per screen; counts and prices are ink on tan or card,
  and coral text on a light surface uses `primaryDark`. Small text needs 4.5:1 (never `faint`), tap targets 44 px,
  side margin 18, section titles 24 with 28 above and 12 below.
  Colours per habitat come from `habitat` in `theme.ts`; pressable surfaces have a darker bottom edge. Icons come
  only from `src/components/Icon.tsx` (no text glyphs or one-off SVG icons). Photos use
  `FadeImage`, loading screens use `Skeleton`, and pop-ups use `Dialog.alert` from
  `src/dialog.tsx` (same call shape as `Alert.alert`) — never the system `Alert`.
- **Forms:** use `useKeyboardPadding()` from `src/keyboard.ts` (the Android
  edge-to-edge keyboard fix below, packaged as a hook).
- **Money paths** (`supabase/functions/`) are server-authoritative: prices are always
  recomputed from the DB; the client never sends amounts. Callbacks must stay idempotent.
- Commit messages: what changed and *why*, wrapped ~72 chars.

## Hard-won gotchas — read before touching these areas

- **Assets: self-host, never hotlink.** Animal photos live in the Supabase Storage
  bucket `animal-photos`. Hotlinked Wikimedia/Unsplash URLs broke in-app. Add new
  images via `tools/photos/fetch-variants.mjs` → `assign-photos.mjs`.
- **Bundled pictures: never `StyleSheet.absoluteFill`.** A `require()`d image gets its
  file's own pixel size, and absoluteFill doesn't override it, so only the top-left
  corner shows. Use `fillArt` from `mobile/src/components/art/assets.ts`.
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
- **PostGIS sits in `public`**, so Supabase flags `spatial_ref_sys` (no RLS). We don't own that table: only
  Supabase Support can move the extension to `extensions` (run `0018` first). Never `drop extension postgis`:
  it deletes every animal's position and track. New functions using `st_*` need `search_path = public, extensions`.
- **Edge Function HTML:** the `*.supabase.co` functions domain forces `text/plain` on
  HTML responses, so a page loaded by URL in a WebView renders as source. `mobile/app/pay.tsx`
  fetches the mock page and loads it inline instead.

## Testing shortcuts — REMOVE BEFORE LAUNCH

Ranger tab → Testing section (only rendered in `__DEV__`):
- **Reveal** auto-scans real test codes via the normal claim path (no typing).
- **Reset my collection** needs `supabase/patch_dev_testing.sql` applied once
  (`npx supabase db query --linked -f supabase/patch_dev_testing.sql`).
- The scan screen's **Simulate a scan** link is also `__DEV__`-only.

Mock payments **fail closed**: they work only when the Edge Function secrets
`ALLOW_MOCK=1` and `MOCK_SECRET` (16+ random chars) are both set. Unset either and
checkout returns 503 / the callback returns 403. Never add a fallback default.

Also before launch: `drop function if exists dev_reset_me();`, unset `ALLOW_MOCK`,
switch `PAYMENT_PROVIDER=paysera`, and replace the three fabricated seed animals
(Lola, Kai, Luna — invented data among otherwise real published studies).
Also replace the AI concept bracelet photos (`tools/photos/assets/products/`) with
real photos of the stock actually sold, and update the "woven cord" product copy.
Also before launch: a children's-privacy check (COPPA in the US, GDPR parental
consent in the EU) of sign-in, the shop and invites, now that the app is aimed at
families with children.

## Backend pieces the app now expects

Migrations `0008`–`0017` (tracking/profile, biomes, shop, accounts, referrals,
stores, atomic reward claim, self-hosted product images, card paintings, encyclopedia) must be applied in order, and these Edge Functions
deployed: `quote-cart`, `delete-account`, `claim-referral-reward`, plus a redeploy
of `create-payment` (shared pricing changed: free shipping from €40, colours
validated, reward-only products refused). **Deploy the functions before applying
`0012`**: 0012 seeds the €0 VIP Bracelet, and only the new `priceCart` refuses it
(the new functions work fine before the migrations). Screens degrade gracefully
(empty or hidden) until their migration lands. All migrations are safe to re-run.

- **Email sign-in** uses one-time codes: Auth → Email Templates "Magic Link" and
  "Change Email Address" must include `{{ .Token }}`. Production needs custom SMTP
  (the built-in mailer is heavily rate-limited).
- **Stores** ship empty: load real retailers with
  `cd tools/content && node import-stores.mjs stores.csv`.
- **Stories:** `cd tools/content && node write-stories.mjs` (dry run), then `--write`.
- **Encyclopedia content** lives in `tools/content/encyclopedia/` (one JSON per species
  or topic, checked by `node --test`). `node write-encyclopedia.mjs > encyclopedia/REVIEW.md`
  (dry run, readable), then `--write` after the content is approved. Topic paintings:
  `tools/photos/set-topic-art.mjs` (Batch F in `docs/ASSET_PROMPTS.md`).
- **Read-aloud** uses `expo-speech` (native): it appears only in a dev build made after
  it was added; older builds hide the speaker button. The same goes for journey alerts
  (`expo-notifications`) and camera mode's shutter (`react-native-view-shot`,
  `expo-sharing`): a new dev build is needed, older ones skip them quietly.
- **Assumptions to confirm before launch:** free-shipping threshold
  (`supabase/functions/_shared/shipping.ts`), the support/legal links in
  `mobile/src/config.ts`, and `PARTNER_PLEDGE` there (kept general until the
  10–15% partner share is decided). Also `products.conservation_cents`: the product
  page promises "€X of every purchase goes to <partner>", and the seed's €5 per
  bracelet (and `example.org` partner URL) are placeholders.

## Permissions

The Claude Code classifier blocks direct `supabase functions deploy`, `db push`, and
`storage cp` writes — the user runs those. Node scripts in `tools/` that use the
service key *do* work, so prefer a script over a raw CLI write.
