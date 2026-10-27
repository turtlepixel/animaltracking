# Fahlo Parity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild Wanderwild's navigation and screens so they match Fahlo's structure and features, while keeping Wanderwild's own brand.

**Architecture:**
- Pure logic lives in small tested modules under `mobile/src/`, and screens consume them. That covers units, track stats, the IUCN scale, the updates feed, impact and relics, and the cart.
- New data comes from three migrations (0008 to 0010) and one read-only Edge Function, `quote-cart`.
- All database access goes through `mobile/src/api.ts`.

**Tech Stack:**
- Expo SDK 54 and expo-router.
- @rnmapbox/maps 10.3.2, react-native-reanimated 4.1.7, react-native-gesture-handler 2.28 and react-native-svg.
- Supabase: Postgres plus Deno Edge Functions.
- jest-expo for unit tests.

**Spec:** `docs/superpowers/specs/2026-10-27-fahlo-parity-design.md`. Reference frames are in `docs/reference/fahlo/`, which is gitignored.

## Global Constraints

**Branch**
- Work on `feat/fahlo-parity`, created from `fix/security-hardening`. That branch holds the unmerged security fixes.

**Brand and content**
- Copy Fahlo's structure only. Never use its logo, artwork, text, partner logos or the "Fahlo-er" name.
- Take colours, fonts, radii and spacing only from `mobile/src/theme.ts`. Add new tokens there and never hardcode values.
- These are real animals. Stories and updates use only recorded data, species facts and licensed, self-hosted media from the Storage bucket `animal-photos`.
- CC-BY tracking data must show its attribution text in the app.

**App code**
- Screens use `StyleSheet.create`. Data access goes only through `mobile/src/api.ts`.
- Android forms copy the keyboard-padding pattern from `mobile/app/checkout.tsx`.
- Mapbox camera fits happen through a ref once the map and data are both ready, as in `mobile/app/journey/[id].tsx`.
- Every user-facing distance or speed goes through `formatDistance` or `formatSpeed` from `mobile/src/units.ts`.
- Dates use `toLocaleDateString('en-US', …)` so output is deterministic.

**Money**
- The server is authoritative. The client never computes a price, shipping cost or total that it sends or trusts. Client totals are display-only, copied from a server quote or product row.

**Backend changes need the user**
- The user applies migrations: `npx supabase db query --linked -f supabase/migrations/<file>.sql`.
- The user deploys Edge Functions: `npx supabase functions deploy <name>`.
- At those steps the agent writes the files, then stops and asks the user to run the command.

**Builds**
- No new native modules. `@gorhom/bottom-sheet` is JavaScript-only and runs on reanimated and gesture-handler, which are already installed. A reload is enough and no new dev build is needed.

**Before every commit that touches `mobile/`**
- `cd mobile && npx tsc --noEmit` exits 0.
- `npx jest` passes.

**Commit messages** say what changed and why, wrapped at about 72 characters.

## Review Focus

1. **Short tracks:** an animal with 0 or 1 track points, or two points with the same timestamp. The About stats should show "—", never NaN or Infinity. Tested in Task 3.
2. **New user:** someone with no adoptions. The Animals carousel, Impact ring, biome pages and Profile all render empty states, and every biome is at level 1. Tested in Task 13, checked by hand in Task 14.
3. **Missing species data:** a species whose biome is null, or whose `iucn_status` is null or unknown. It is left out of biome counts, and the IUCN scale highlights NE (Not Evaluated). Tested in Tasks 3 and 13.
4. **Imperial units:** every distance and speed on screen converts, including pin bubbles, stats and relic targets. Tested in Tasks 1 and 13, with a grep check in Task 16.
5. **Stale cart:** a saved cart line whose product has been deactivated. The quote flags it, the cart drops it with a notice, and checkout never sends it. Tested in Task 21, checked by hand in Task 25.

---

## File structure

**Pure modules, unit-tested in `mobile/src/__tests__/`:**

| File | Responsibility |
|---|---|
| `src/units.ts` | Unit conversion and display strings |
| `src/trackStats.ts` | The four About stats, computed from journey points |
| `src/iucn.ts` | IUCN codes, labels and the normaliser |
| `src/updates.ts` | Builds the Updates timeline |
| `src/biomes.ts` | Biome ids and labels |
| `src/impact.ts` | Relic rules, biome progress, levels and unlocked skins |
| `src/mapSkins.ts` | Map skin catalogue |
| `src/cartState.ts` | Cart reducer and reconcile |

**State providers:** `src/prefs.tsx` holds units, hide-inactive and the map skin. `src/cart.tsx` holds the cart. Both persist to AsyncStorage.

**Constants:** `src/config.ts` holds support and legal links. `src/content/faq.ts` holds the default product FAQ.

**Components in `src/components/`:**
- TrackingSheet, AboutTab, UpdatesTab, IucnScale and SpeciesCarousel.
- MapSettingsSheet, ImpactRing, BiomeCard and RelicBadge.
- Accordion, QtyStepper, FullScreenError and CartButton.

**Routes**
- **Modify:** these screens under `app/`:
  - `(tabs)/_layout.tsx`, `(tabs)/home.tsx` (the Animals tab), `(tabs)/shop.tsx` and `(tabs)/account.tsx` (the Profile tab).
  - `journey/[id].tsx`, `reveal.tsx`, `scan.tsx` and `claim.tsx`.
  - `product/[id].tsx`, `checkout.tsx`, `order/[id].tsx` and `_layout.tsx`.
- **Redirect:** `app/animal/[id].tsx` now redirects to the journey screen.
- **Move:** `app/(tabs)/binder.tsx` becomes `app/my-animals.tsx`.
- **Create:** these routes under `app/`:
  - `(tabs)/impact.tsx`, `biome/[id].tsx`, `relic.tsx` and `cart.tsx`.
  - `settings/index.tsx`, `settings/profile.tsx` and `settings/notifications.tsx`.

**Backend**
- Migrations: `supabase/migrations/0008_tracking_profile.sql`, `0009_biomes.sql` and `0010_shop.sql`.
- Edge Functions: `supabase/functions/_shared/orders.ts` and `supabase/functions/quote-cart/index.ts`.
- Tools: `tools/content/write-stories.mjs`.

---

## Phase 1: Foundation

### Task 1: Test harness, units and preferences

**Files:**
- Modify: `mobile/package.json`, `mobile/app/_layout.tsx`
- Create: `mobile/src/units.ts`, `mobile/src/prefs.tsx`
- Test: `mobile/src/__tests__/units.test.ts`

**Interfaces:**
- Produces:
  - `type Units = 'metric' | 'imperial'`
  - `formatDistance(km: number, units: Units): string`. Values of 100 or more are rounded to whole numbers, and smaller values get one decimal. Non-finite input returns `'—'`.
  - `formatSpeed(kmh: number, units: Units): string`. One decimal. Non-finite input returns `'—'`.
  - `type MapSkinId = 'satellite' | 'classic' | 'wanderwild' | 'ocean' | 'savanna' | 'forest' | 'skies'`
  - `usePrefs(): { units; setUnits(u: Units); hideInactive: boolean; setHideInactive(v: boolean); mapSkin: MapSkinId; setMapSkin(id: MapSkinId) }`
  - `<PrefsProvider>`, wrapped around the app.

- [ ] **Step 1: Install jest.**
  - Run `cd mobile && npx expo install jest-expo jest @types/jest -- --save-dev`.
  - Add the script `"test": "jest"` to `package.json`.
  - Add `"jest": { "preset": "jest-expo", "moduleNameMapper": { "^@/(.*)$": "<rootDir>/src/$1" } }` to `package.json`.
- [ ] **Step 2: Write the failing test.**

```ts
import { formatDistance, formatSpeed } from '@/units';
test('metric distance', () => {
  expect(formatDistance(5771.5, 'metric')).toBe('5,772 km');
  expect(formatDistance(25, 'metric')).toBe('25.0 km');
});
test('imperial distance', () => expect(formatDistance(5771.5, 'imperial')).toBe('3,586 mi'));
test('speed', () => {
  expect(formatSpeed(1, 'metric')).toBe('1.0 km/h');
  expect(formatSpeed(1, 'imperial')).toBe('0.6 mph');
});
test('non-finite input', () => {
  expect(formatDistance(NaN, 'metric')).toBe('—');
  expect(formatSpeed(Infinity, 'imperial')).toBe('—');
});
```

- [ ] **Step 3: Run the test and confirm it fails.** Run `cd mobile && npx jest src/__tests__/units.test.ts`. Expected: FAIL with "Cannot find module '@/units'".
- [ ] **Step 4: Implement `src/units.ts`.** Use `KM_PER_MILE = 1.609344` and `toLocaleString('en-US', …)`.
- [ ] **Step 5: Run the test and confirm it passes.** Run the same command. Expected: 4 passed.
- [ ] **Step 6: Implement `src/prefs.tsx`.**
  - Storage key: `'wanderwild.prefs.v1'`.
  - Defaults: `{ units: 'metric', hideInactive: false, mapSkin: 'satellite' }`.
  - Read once on mount and write on every change.
  - Wrap every AsyncStorage call in try/catch, so the defaults render if storage fails.
- [ ] **Step 7: Wire up the provider.** Wrap the root of `app/_layout.tsx` in `<PrefsProvider>`, inside `GestureHandlerRootView`. Then run `npx tsc --noEmit` and expect exit 0.
- [ ] **Step 8: Commit.** `git add mobile/package.json mobile/package-lock.json mobile/src/units.ts mobile/src/prefs.tsx mobile/src/__tests__ mobile/app/_layout.tsx && git commit -m "Add unit formatting, stored preferences and a jest harness"`

### Task 2: Navigation shell

**Files:**
- Modify: `mobile/app/(tabs)/_layout.tsx`, `mobile/app/_layout.tsx`, `mobile/src/theme.ts`
- Create: `mobile/app/(tabs)/impact.tsx`. This is a placeholder with only a "Your Impact" title, filled in by Task 14.
- Move: `mobile/app/(tabs)/binder.tsx` to `mobile/app/my-animals.tsx`, adding a back button and the title "My animals".

**Interfaces:**
- Produces: the `layout.tabBarSpace = 96` token in `theme.ts`. Every tab screen pads its bottom content by this value.

- [ ] **Step 1: Rebuild the tab bar.**
  - Tab order: `shop`, `home`, `impact`, `account`. Labels: Shop, Animals, Impact, Profile.
  - The app opens on Animals: `<Tabs initialRouteName="home">`.
- [ ] **Step 2: Style it as a floating pill.**
  - Position: absolute, 16 from the left and right, and `insets.bottom + 8` from the bottom. Radius: `radius.pill`.
  - Background: `colors.night2` on the dark tabs (home, shop, impact) and `colors.card` on Profile.
  - Active colour: `colors.gold` on dark tabs and `colors.primary` on Profile.
  - Draw the SVG icons in this file: a bag, a paw, a sun-medallion and a person.
  - Remove the Scan button from the bar.
- [ ] **Step 3: Register the moved screen.** Add `my-animals` to the root `Stack` in `app/_layout.tsx`. Point the binder's card taps to `/journey/${animal_id}`.
- [ ] **Step 4: Typecheck.** `npx tsc --noEmit` should exit 0.
- [ ] **Step 5: Check on a device.**
  - The four tabs appear in order and the app opens on Animals.
  - `/my-animals` opens and goes back.
  - The bar covers no content on any tab.
- [ ] **Step 6: Commit.** `git commit -am "Switch to Shop/Animals/Impact/Profile floating tab bar"`. Also `git add` the new files first.

---

## Phase 2: Tracking screen

### Task 3: Track stats and IUCN helpers

**Files:**
- Create: `mobile/src/trackStats.ts`, `mobile/src/iucn.ts`
- Test: `mobile/src/__tests__/trackStats.test.ts`, `mobile/src/__tests__/iucn.test.ts`

**Interfaces:**
- Produces:
  - `interface TrackStats { kmSinceLast: number; totalKm: number; kmhSinceLast: number | null; kmhSinceRelease: number | null }`
  - `computeTrackStats(points: JourneyPoint[]): TrackStats | null`
    - Returns null when there are fewer than 2 points.
    - `totalKm` is the last point's `km`.
    - A speed is null when its elapsed time is 0 or less.
  - `IUCN_SCALE = ['EX','EW','CR','EN','VU','NT','LC','DD','NE'] as const` and `type IucnCode`.
  - `IUCN_LABEL: Record<IucnCode, string>`, with these English names:
    - Extinct, Extinct in the Wild, Critically Endangered.
    - Endangered, Vulnerable, Near Threatened.
    - Least Concern, Data Deficient, Not Evaluated.
  - `normalizeIucn(status: string | null | undefined): IucnCode`. It accepts a code in any case or the full English label. Anything else returns `'NE'`.

- [ ] **Step 1: Write the failing tests.**

```ts
const p = (h: number, km: number) => ({ t: h * 3_600_000, lat: 0, lng: 0, km });
test('four stats', () => {
  expect(computeTrackStats([p(0, 0), p(5000, 5746.5), p(5062.5, 5771.5)])).toEqual({
    kmSinceLast: 25, totalKm: 5771.5, kmhSinceLast: 0.4, kmhSinceRelease: 5771.5 / 5062.5,
  });
});
test('fewer than two points', () => {
  expect(computeTrackStats([])).toBeNull();
  expect(computeTrackStats([p(0, 0)])).toBeNull();
});
test('zero elapsed time', () => expect(computeTrackStats([p(1, 0), p(1, 3)])?.kmhSinceLast).toBeNull());
test('iucn', () => {
  expect(normalizeIucn('cr')).toBe('CR');
  expect(normalizeIucn('Least Concern')).toBe('LC');
  expect(normalizeIucn(null)).toBe('NE');
  expect(normalizeIucn('???')).toBe('NE');
});
```

- [ ] **Step 2: Run the tests and confirm they fail.** `npx jest src/__tests__/trackStats.test.ts src/__tests__/iucn.test.ts` should fail with module not found.
- [ ] **Step 3: Implement both modules.**
- [ ] **Step 4: Run the tests and confirm they pass.** Expected: 4 passed.
- [ ] **Step 5: Commit.** `git commit -m "Add track stats and IUCN helpers for the About tab"`

### Task 4: Database for the tracking screen (migration 0008)

**Files:**
- Create: `supabase/migrations/0008_tracking_profile.sql`
- Modify: `mobile/src/types.ts`, `mobile/src/api.ts`

**Interfaces:**
- Produces (TypeScript):
  - `Animal.story: string | null`
  - `JourneyMilestone.image_url: string | null` and `JourneyMilestone.credit: string | null`
  - `Adoption.notify: boolean`
  - `GlobePoint.species_id: string`, `GlobePoint.status: 'active' | 'complete' | 'retired'` and `GlobePoint.last_known_at: string | null`
  - `interface Partner { id: string; name: string; description: string | null; url: string | null; logo_url: string | null; species_ids: string[] }`
- Produces (functions in `api.ts`):
  - `getFollowerRank(animalId: string): Promise<{ rank: number | null; total: number }>`
  - `unfollowAnimal(adoptionId: string): Promise<void>`
  - `setAnimalNotify(adoptionId: string, on: boolean): Promise<void>`
  - `getPartners(): Promise<Partner[]>`, which reads the whole small table.
  - `getPartnerForSpecies(speciesId: string): Promise<Partner | null>`, which uses `.contains('species_ids', [speciesId])`.

- [ ] **Step 1: Write the migration.**
  - Add the columns `animals.story text`, `journey_milestones.image_url text`, `journey_milestones.credit text` and `conservation_partners.logo_url text`.
  - Add `adoptions.notify boolean not null default true`.
  - Run `grant update (dedication, notify) on table adoptions to authenticated;`. This extends the column grant from 0007.
  - Add `get_follower_rank(p_animal_id uuid) returns json`:
    - Mark it `stable security definer set search_path = public`.
    - It returns `{rank, total}`, where `rank` is the caller's `row_number() over (order by adopted_at, id)` among that animal's adoptions.
    - `rank` is null when the caller doesn't follow the animal.
  - Add `unfollow_animal(p_adoption_id uuid) returns void`, also `security definer`:
    - First run `update claim_codes set claimed_by_adoption_id = null where claimed_by_adoption_id = p_adoption_id`. The code stays `claimed`, so it can't be reused.
    - Then `delete from adoptions where id = p_adoption_id and user_id = auth.uid()`.
    - Raise `'not found'` when no row was deleted.
  - For both functions, revoke execute from public and grant it to authenticated.
  - Replace `get_journey` with a copy of its 0002 body where only the milestone object changes: add `'image_url', image_url, 'credit', credit`.
  - Replace `get_my_globe_points` with its 0003 body plus `'species_id', a.species_id, 'status', a.status, 'last_known_at', a.last_known_at`.
- [ ] **Step 2: Update the app code.** Add the types and the api functions above. `npx tsc --noEmit` should exit 0.
- [ ] **Step 3: Stop for the user.** They run `npx supabase db query --linked -f supabase/migrations/0008_tracking_profile.sql`.
- [ ] **Step 4: Verify.**
  - Run `npx supabase db query --linked "select column_name from information_schema.columns where table_name='adoptions' and column_name='notify'"`. Expected: one row.
  - In the app, `getFollowerRank` for an animal you follow returns `rank: 1` or higher.
- [ ] **Step 5: Commit.** `git commit -m "Add follower rank, unfollow, per-animal notify and milestone media"`

### Task 5: Updates timeline builder

**Files:**
- Create: `mobile/src/updates.ts`
- Test: `mobile/src/__tests__/updates.test.ts`

**Interfaces:**
- Consumes: `JourneyMilestone` from Task 4.
- Produces:
  - `interface UpdateItem { key: string; at: number; kind: 'met' | 'milestone' | 'fact'; title: string; body: string | null; imageUrl: string | null; credit: string | null }`
  - `buildUpdates(input: { animalName: string; adoptedAt: string; milestones: JourneyMilestone[]; funFacts: string[]; now: number }): UpdateItem[]`
- Rules:
  - **The "met" item:** one item with `kind: 'met'` at the adoption time. Its title is `The day you first met ${name}` and its body is `This is the day you started following ${name}'s journey.`
  - **Milestones:** one item per milestone, at `m.t`, carrying its `image_url` and `credit`.
  - **Facts:** fact i (counting from 0) is released at adoption time + (i+1) × 7 days. It's included only when that time is at or before `now`. Its title is `Did you know?`.
  - **Order:** newest first, with ties broken by `key` ascending.

- [ ] **Step 1: Write the failing tests.**

```ts
const day = 86_400_000, adoptedAt = '2026-10-01T00:00:00Z', t0 = Date.parse(adoptedAt);
test('new follower sees only the met item', () => {
  const u = buildUpdates({ animalName: 'Nyx', adoptedAt, milestones: [], funFacts: ['a', 'b'], now: t0 + day });
  expect(u).toHaveLength(1);
  expect(u[0]).toMatchObject({ kind: 'met', title: 'The day you first met Nyx', at: t0 });
});
test('facts release weekly', () => {
  const u = buildUpdates({ animalName: 'Nyx', adoptedAt, milestones: [], funFacts: ['a', 'b', 'c'], now: t0 + 15 * day });
  expect(u.map((x) => x.kind)).toEqual(['fact', 'fact', 'met']);
  expect(u[0].body).toBe('b');
});
test('milestones keep their own date and media', () => {
  const m = { day: 3, t: t0 - 400 * day, title: 'Crossed the Gulf', description: null, place: null, km: 900, image_url: 'https://x/y.jpg', credit: 'Photo: X' };
  const u = buildUpdates({ animalName: 'Nyx', adoptedAt, milestones: [m], funFacts: [], now: t0 });
  expect(u[1]).toMatchObject({ kind: 'milestone', at: m.t, imageUrl: 'https://x/y.jpg', credit: 'Photo: X' });
});
```

- [ ] **Step 2: Run the tests and confirm they fail.** Command: `npx jest src/__tests__/updates.test.ts`.
- [ ] **Step 3: Implement `src/updates.ts`.**
- [ ] **Step 4: Run the tests and confirm they pass.** Expected: 3 passed.
- [ ] **Step 5: Commit.** `git commit -m "Add the Updates timeline builder (met, milestones, weekly facts)"`

### Task 6: Tracking screen layout and bottom sheet

**Files:**
- Modify: `mobile/app/journey/[id].tsx`, `mobile/src/theme.ts`
- Create: `mobile/src/components/TrackingSheet.tsx`

**Interfaces:**
- Consumes:
  - `getAdoption`, which already exists.
  - `getFollowerRank` and `setAnimalNotify` from Task 4.
- Produces:
  - `<TrackingSheet animal rank tab onTabChange onShare>{children}</TrackingSheet>`, with props `{ animal: Animal; rank: { rank: number | null; total: number } | null; tab: 'updates' | 'about'; onTabChange(t: 'updates' | 'about'): void; onShare(): void; children: React.ReactNode }`.

- [ ] **Step 1: Install the bottom sheet.** Run `cd mobile && npx expo install @gorhom/bottom-sheet`. Confirm that its peer range accepts reanimated 4.1.7.
- [ ] **Step 2: Build the header.**
  - Back button, then the title `Tracking ${name}` on one line.
  - A bell button that is filled when `adoption.notify` is true.
  - Tapping the bell toggles notify optimistically through `setAnimalNotify`, and reverts with an Alert if the call fails.
- [ ] **Step 3: Restyle the map.**
  - Remove the top stat card.
  - Draw the track line in `colors.primary` at width 3. Keep the split between the travelled and remaining parts for replay.
  - Put a 44 px round photo avatar with a `colors.card` ring at the last point. Below it, add a date pill such as "Jun 7", formatted with `{ month: 'short', day: 'numeric' }`.
  - Put a start pill reading `${date} · Origin`.
  - Keep the milestone pins.
- [ ] **Step 4: Move the map controls.**
  - Replace the bottom replay panel, the slider and the milestone list with two 40 px round buttons on the right edge: ▶/❚❚ for replay and 3D.
  - Replay animates `progress` exactly as it does today.
- [ ] **Step 5: Build the bottom sheet.**
  - Use `@gorhom/bottom-sheet` with snap points `['30%', '92%']`, background `colors.card` and the default tab set to `'about'`.
  - The header has a 56 px avatar in a ring and the name in `font.black` 22 `colors.primary`.
  - Below the name, show `You're follower #${rank} of ${total}`. Hide this line while `rank` is null.
  - Add a share icon that calls `Share.share({ message: \`Follow ${name}'s real journey on Wanderwild\` })`.
  - Add Updates and About tabs with an underline on the active one.
  - The camera fit uses a bottom padding of 30% of the window height.
- [ ] **Step 6: Typecheck.** `npx tsc --noEmit` should exit 0.
- [ ] **Step 7: Check on a device.**
  - The header, avatar and date pill appear at the last point, with the Origin label at the start.
  - The sheet drags between its two heights and the tabs switch.
  - The bell state survives a reload.
- [ ] **Step 8: Commit.** `git commit -m "Rebuild tracking screen around a Fahlo-style bottom sheet"`

### Task 7: About tab

**Files:**
- Create: `mobile/src/components/AboutTab.tsx`, `mobile/src/components/IucnScale.tsx`, `mobile/src/config.ts`
- Modify: `mobile/app/journey/[id].tsx`, `mobile/src/theme.ts`

**Interfaces:**
- Consumes:
  - `computeTrackStats`, `normalizeIucn`, `IUCN_SCALE` and `IUCN_LABEL` from Task 3.
  - `formatDistance`, `formatSpeed` and `usePrefs` from Task 1.
  - `getPartnerForSpecies` and `unfollowAnimal` from Task 4.
- Produces:
  - `<IucnScale code={IucnCode} />`
  - `AboutTab` with props `{ animal: Animal; species: Species | null; journey: Journey | null; partner: Partner | null; adoptionId: string }`
  - In `config.ts`: `SUPPORT_EMAIL = 'support@wanderwild.com'`, `TERMS_URL = 'https://wanderwild.com/terms'`, `PRIVACY_URL = 'https://wanderwild.com/privacy'` and `ABOUT_URL = 'https://wanderwild.com/about'`. These are assumptions to confirm before launch.
  - In `theme.ts`, a token `iucn` holding IUCN's standard colours:
    - `EX '#1B1B1B'`, `EW '#3D2B3D'`, `CR '#D81E05'`.
    - `EN '#FC7F3F'`, `VU '#F9E814'`, `NT '#CCE226'`.
    - `LC '#60C659'`, `DD '#D1D1C6'`, `NE '#FFFFFF'`.

- [ ] **Step 1: Build `IucnScale`.** Show nine 28 px circles. The active one is 40 px and has its `IUCN_LABEL` above it.
- [ ] **Step 2: Build `AboutTab`.** The sections run in this order:
  1. **Hero:** the hero photo with an SVG wave along its bottom edge, then the name.
  2. **Stats:** four rows, each with an icon, a value and a label. The labels are "since last location", "total distance", "avg speed since last location" and "avg speed since release". A null value shows "—".
  3. **About band:** an "About {name}" band in `colors.primary`. It holds a "Biggest threat" card using the `species.threats` entry with the highest severity, and the card is hidden when there are no threats. Below it is a "Species guide ›" row linking to `/species/{id}`.
  4. **Story:** a section titled "{name}'s story" showing `animal.story`.
     - When the story is null, build one sentence from recorded fields only: `tagged_place`, `tagged_on` and `tracker_type`.
     - Leave out any clause whose field is null.
     - End the section with a "Track another animal" button that opens `/scan`.
  5. **Conservation status:** `<IucnScale>` showing the species' status.
  6. **How you're helping:** the partner's logo (when `logo_url` is set), name and description, plus a "Visit partner's website" button that opens `partner.url`. The whole section is hidden when there's no partner.
  7. **Data credit:** `Tracking data: ${attribution_text ?? study_url} · licence ${license.toUpperCase()}`. Show it whenever `data_source` is present.
  8. **Things to know:** two paragraphs in Wanderwild's own words.
     - Explain how tags transmit and why gaps happen.
     - When `delay_days` is greater than 0, state the real protective delay.
  9. **Report a problem:** opens a `mailto:` link to `SUPPORT_EMAIL`.
  10. **Unfollow animal:** confirm with "Stop following {name}? Your code stays used." Then call `unfollowAnimal` and `router.replace('/home')`.
- [ ] **Step 3: Typecheck.** `npx tsc --noEmit` should exit 0.
- [ ] **Step 4: Check on a device.**
  - Check a CC-BY animal: the data credit shows.
  - Check an animal with no story: the fallback sentence has no "null" or "undefined" in it.
  - Check an unfollow on a dev test code: the animal leaves the globe.
- [ ] **Step 5: Commit.** `git commit -m "Add About tab: stats, story, IUCN scale, partner, data credit"`

### Task 8: Updates tab

**Files:**
- Create: `mobile/src/components/UpdatesTab.tsx`
- Modify: `mobile/app/journey/[id].tsx`

**Interfaces:**
- Consumes:
  - `buildUpdates` and `UpdateItem` from Task 5.
  - The species' `fun_facts`, the adoption's `adopted_at` and the journey's `milestones`.

- [ ] **Step 1: Build the timeline.**
  - A dashed vertical line in `colors.primary`, dash 6 and gap 6, at x = 24.
  - Each item has a round node with an icon for its kind: a heart for met, a pin for milestone and "?" for fact.
  - Below the node: the date, formatted with `{ month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }`.
  - Then the title in `font.black` 20 `colors.primary`, then the body.
  - When `imageUrl` is set, add a photo card rotated −2° with a white border and shadow, with the credit underneath in `colors.muted`.
  - When an image fails to load (`onError`), hide that card.
- [ ] **Step 2: Typecheck.** `npx tsc --noEmit` should exit 0.
- [ ] **Step 3: Check on a device.**
  - A fresh adoption shows only "The day you first met …".
  - For a milestone photo, ask the user to set one `image_url` by SQL, then confirm the card renders.
- [ ] **Step 4: Commit.** `git commit -m "Add Updates tab timeline"`

### Task 9: Fold the animal screen into tracking

**Files:**
- Modify: `mobile/app/animal/[id].tsx`, `mobile/app/(tabs)/home.tsx`, `mobile/app/reveal.tsx`, `mobile/app/my-animals.tsx`

- [ ] **Step 1: Make the animal screen a redirect.** Replace `animal/[id].tsx` with a component that renders `<Redirect href={\`/journey/${id}\`} />`.
- [ ] **Step 2: Repoint the links.** Change every `router.push(\`/animal/…\`)` to `/journey/…`.
- [ ] **Step 3: Verify.**
  - `grep -rn "/animal/" mobile/app mobile/src` should show only the redirect file.
  - `npx tsc --noEmit` should exit 0.
- [ ] **Step 4: Commit.** `git commit -am "Route animal taps straight to the tracking screen"`

### Task 10: Story content script

**Files:**
- Create: `tools/content/write-stories.mjs`, `tools/content/package.json`

**Interfaces:**
- Load `supabase/.env` the same way `tools/photos/import-photos.mjs` does.

- [ ] **Step 1: Write the script.**
  - For each animal whose `story` is null, compose 2 sentences using only recorded fields.
  - The fields are the name, the species' common name, `tagged_place`, `tagged_on`, `tracker_type`, `total_km` and `total_days`. Leave out any clause whose field is null.
  - By default the script is a dry run that prints the stories. `--write` saves them.
- [ ] **Step 2: Dry run.** `cd tools/content && npm install && node write-stories.mjs` should print 32 stories, with none containing "null", "undefined" or "NaN".
- [ ] **Step 3: Stop for the user.** They review the output, then run `node write-stories.mjs --write`. This writes to the live database.
- [ ] **Step 4: Commit.** `git commit -m "Add factual story generator for animals without a story"`

---

## Phase 3: Animals tab

### Task 11: Species carousel and "Track your first" button

**Files:**
- Create: `mobile/src/components/SpeciesCarousel.tsx`
- Modify: `mobile/app/(tabs)/home.tsx`, `mobile/src/components/Globe.tsx`, `mobile/src/api.ts`

**Interfaces:**
- Produces:
  - `getAllSpecies(): Promise<Species[]>`, ordered by `common_name`.
  - `getProductForSpecies(speciesId: string): Promise<Product | null>`. It looks for an active product whose `unlock_species_id` matches, falls back to one whose `unlock_category` matches the species' category, and returns null if neither exists.
  - `<SpeciesCarousel species owned selectedId onSelect />`, with props `{ species: Species[]; owned: Set<string>; selectedId: string | null; onSelect(id: string): void }`.
  - A new `Globe` prop: `focusAnimalId?: string`, which flies the camera to that point.

- [ ] **Step 1: Build `SpeciesCarousel`.**
  - A horizontal `FlatList` that snaps to 64 px items.
  - Each item is a 56 px circle showing the species' `hero_image`.
  - Owned species get a `colors.gold` ring. Unowned species show at opacity 0.5.
  - The selected item grows to 64 px and stays centred.
- [ ] **Step 2: Add it to the Animals screen.**
  - Above the carousel, show the selected species' common name on one line with an ellipsis.
  - When the selected species is owned, set `focusAnimalId` to the first `GlobePoint` with that `species_id`.
  - When it isn't owned, show the pill `Track your first ${common_name}`. It opens `/product/{id}` from `getProductForSpecies`, or `/shop` when that returns null.
- [ ] **Step 3: Typecheck.** `npx tsc --noEmit` should exit 0.
- [ ] **Step 4: Check on a device.**
  - All 14 species show, with owned ones ringed.
  - An unowned pick opens the right product. An owned pick flies the globe.
  - A user with no animals still sees the carousel and the pill.
- [ ] **Step 5: Commit.** `git commit -m "Add species carousel and track-your-first prompt to Animals"`

### Task 12: Animals header, markers and tap-to-track

**Files:**
- Modify: `mobile/app/(tabs)/home.tsx`, `mobile/src/components/Globe.tsx`

**Interfaces:**
- Consumes: `usePrefs().hideInactive` and `GlobePoint.status` from Task 4.

- [ ] **Step 1: Rebuild the header.**
  - A scan icon on the left opens `/scan`.
  - "Wanderwild" in `font.black` sits in the centre.
  - A list icon on the right opens `/my-animals`.
  - Remove the old title, the plus button and the adoption chips row.
- [ ] **Step 2: Add the right-edge buttons.**
  - Below the header, add layers, which opens the existing view sheet until Task 16 replaces it.
  - Add share, which calls `Share.share({ message: \`I'm following ${n} real wild animals on Wanderwild\` })`.
- [ ] **Step 3: Restyle the markers.**
  - A 40 px photo circle with a `colors.card` ring, and a name pill below it in `font.extrabold` 11.
  - Skip any point whose `status !== 'active'` while `hideInactive` is on.
- [ ] **Step 4: Add tap-to-track.**
  - The first tap on a marker selects it and shows a "Tap to track" pill above it.
  - A second tap calls `router.push(\`/journey/${id}\`)`.
  - Tapping the map clears the selection.
- [ ] **Step 5: Typecheck and check on a device.** `npx tsc --noEmit` should exit 0. Then check the tap flow and the hide-inactive toggle on a device.
- [ ] **Step 6: Commit.** `git commit -m "Restyle Animals header and markers with tap-to-track"`

---

## Phase 4: Impact

### Task 13: Biome data and impact logic

**Files:**
- Create: `supabase/migrations/0009_biomes.sql`, `mobile/src/biomes.ts`, `mobile/src/impact.ts`
- Modify: `mobile/src/types.ts`, `mobile/src/theme.ts`
- Test: `mobile/src/__tests__/impact.test.ts`

**Interfaces:**
- Consumes: `Units` and `formatDistance` from Task 1, and `MapSkinId` from Task 1.
- Produces:
  - `Species.biome: BiomeId | null`
  - `type BiomeId = 'ocean' | 'savanna' | 'forest' | 'skies'` and `BIOMES: readonly { id: BiomeId; label: string }[]`, in the order Ocean, Savanna, Forest, Skies.
  - A `biome` theme token: `{ ocean: colors.ocean, savanna: colors.goldDeep, forest: colors.forest, skies: '#5E8FB8' }`.
  - `interface RelicRule { id: string; biome: BiomeId; title: string; kind: 'animals' | 'km' | 'species'; target: number; speciesId?: string }`
  - `interface RelicProgress { rule: RelicRule; current: number; earned: boolean; earnedAt: string | null }`
  - `interface BiomeProgress { biome: BiomeId; speciesTotal: number; speciesCollected: number; animalsCollected: number; km: number; relics: RelicProgress[]; caretakers: RelicProgress[]; relicsEarned: number; level: number; nextLevelProgress: number }`
  - `computeBiomeProgress(adoptions: Adoption[], species: Species[]): BiomeProgress[]`. Returns one entry per biome, in `BIOMES` order.
  - `unlockedSkins(progress: BiomeProgress[]): MapSkinId[]`
  - `relicRuleText(rule: RelicRule, units: Units): string`
- Rules (from the spec, §7):
  - **The six relics:** Beginner, Explorer and Master for 1, 3 and 5 animals. Tracker I, II and III for 1,000, 10,000 and 50,000 km, summed over `animal.total_km` in the biome.
  - **Relic ids and titles:** ids are `${biome}-beginner` and so on. Titles are `${label} Beginner`, `${label} Tracker I` and so on.
  - **Caretaker relics:** one per species, titled `${common_name} Caretaker`, with target 1.
  - **Dates earned:** `earnedAt` for an animals relic is the `adopted_at` of the target-th adoption in that biome, sorted ascending. For a caretaker it's the species' first adoption. For km relics it's null.
  - **Ignored adoptions:** any adoption whose species' `biome` is null.
  - **Level:** `min(6, 1 + relicsEarned)`.
  - **Next-level progress:** 1 at level 6. Otherwise it's the highest `min(1, current/target)` among the unearned relics, and 0 when there are none.
  - **Unlocked skins:** always `['satellite','classic','wanderwild']`, plus each biome whose level is 2 or more.
  - **Rule text:** `Follow 1 Ocean animal`, `Follow 3 Ocean animals`, `Ocean animals travel ${formatDistance(target, units)}` and `Follow 1 ${common_name}`.

- [ ] **Step 1: Write the migration.**
  - `alter table species add column if not exists biome text check (biome in ('ocean','savanna','forest','skies'));`
  - Ocean: ids `11111111-1111-4111-8111-111111111111` and `33333333-3333-4333-8333-333333333333`.
  - Savanna: ids `33333333-3333-4333-8333-333333333332` and `33333333-3333-4333-8333-333333333331`.
  - Forest: id `22222222-2222-4222-8222-222222222222`.
  - Skies: every species with `category = 'air'`.
- [ ] **Step 2: Write the failing tests.**

```ts
const sp = (id: string, biome: BiomeId | null) => ({ id, common_name: id, biome } as Species);
const species = [sp('turtle', 'ocean'), sp('whale', 'ocean'), sp('wolf', 'forest'), sp('mystery', null)];
const ad = (speciesId: string, km: number, at: string) =>
  ({ adopted_at: at, animal: { total_km: km, species: species.find((s) => s.id === speciesId) } } as Adoption);

test('new user: every biome at level 1', () => {
  const p = computeBiomeProgress([], species);
  expect(p.map((b) => b.level)).toEqual([1, 1, 1, 1]);
  expect(p.every((b) => b.nextLevelProgress === 0)).toBe(true);
  expect(unlockedSkins(p)).toEqual(['satellite', 'classic', 'wanderwild']);
});
test('one ocean animal', () => {
  const ocean = computeBiomeProgress([ad('turtle', 2000, '2026-09-25T10:00:00Z')], species)[0];
  expect(ocean).toMatchObject({ speciesTotal: 2, speciesCollected: 1, animalsCollected: 1, relicsEarned: 2, level: 3 });
  expect(ocean.relics.find((r) => r.rule.id === 'ocean-beginner')?.earnedAt).toBe('2026-09-25T10:00:00Z');
  expect(ocean.caretakers.find((r) => r.rule.speciesId === 'turtle')?.earned).toBe(true);
  expect(unlockedSkins([ocean])).toContain('ocean');
});
test('species without a biome is ignored', () => {
  const p = computeBiomeProgress([ad('mystery', 5000, '2026-09-25T10:00:00Z')], species);
  expect(p.reduce((n, b) => n + b.animalsCollected, 0)).toBe(0);
});
test('rule text honours units', () => {
  const rule = { id: 'ocean-tracker-1', biome: 'ocean', title: 'Ocean Tracker I', kind: 'km', target: 1000 } as RelicRule;
  expect(relicRuleText(rule, 'imperial')).toBe('Ocean animals travel 621 mi');
});
```

- [ ] **Step 3: Run the tests and confirm they fail.** Command: `npx jest src/__tests__/impact.test.ts`.
- [ ] **Step 4: Implement `biomes.ts`, `impact.ts`, the theme token and `Species.biome`.**
- [ ] **Step 5: Run the tests and confirm they pass.** Expected: 4 passed. `npx tsc --noEmit` should exit 0.
- [ ] **Step 6: Stop for the user.** They run `npx supabase db query --linked -f supabase/migrations/0009_biomes.sql`.
- [ ] **Step 7: Verify.** `npx supabase db query --linked "select biome, count(*) from species group by biome"` should return ocean 2, savanna 2, forest 1 and skies 9, with no null row.
- [ ] **Step 8: Commit.** `git commit -m "Add biomes, relic rules and biome progress logic"`

### Task 14: Impact tab overview

**Files:**
- Modify: `mobile/app/(tabs)/impact.tsx`
- Create: `mobile/src/components/ImpactRing.tsx`, `mobile/src/components/BiomeCard.tsx`

**Interfaces:**
- Consumes: `getMyAnimals`, `getAllSpecies` (from Task 11) and `computeBiomeProgress` (from Task 13).
- Produces:
  - `<ImpactRing progress onPressCenter />`, with props `{ progress: BiomeProgress[]; onPressCenter(): void }`.
  - `<BiomeCard progress onPress />`, with props `{ progress: BiomeProgress; onPress(): void }`.

- [ ] **Step 1: Build `ImpactRing`.**
  - A 280 px SVG with four 84° arcs and 6° gaps.
  - Each arc has a track stroke of `colors.onDarkFaint` at 25% opacity, filled in the biome's colour to `(level − 1 + nextLevelProgress) / 5` of the arc.
  - Biome labels sit outside the ring on a `TextPath`.
  - A centre "Impact" button scrolls to the Biome Progress list.
- [ ] **Step 2: Build `BiomeCard`.**
  - A tinted card in the biome's colour.
  - "Lvl {level}" on the left and "Lvl {level+1}" on the right. Hide the right label at level 6.
  - "Species {collected} of {total}" and "Relics {earned} of 6".
  - A bar filled to `nextLevelProgress`, and a chest glyph.
- [ ] **Step 3: Build the screen.**
  - Background `colors.night`. The title "Your Impact" in `font.black` 32 `colors.gold`.
  - The ring, then "Biome progress" with a "?" button. The button opens an Alert that explains levels and relics in Wanderwild's own words.
  - Then four `BiomeCard`s, each opening `/biome/{id}`.
  - Reload the data with `useFocusEffect`.
- [ ] **Step 4: Typecheck.** `npx tsc --noEmit` should exit 0.
- [ ] **Step 5: Check on a device.**
  - A new user sees an empty ring and four cards at level 1.
  - After revealing an ocean animal, the Ocean arc fills and the Ocean card moves up a level.
- [ ] **Step 6: Commit.** `git commit -m "Build Impact tab with biome ring and progress cards"`

### Task 15: Biome page and relic card

**Files:**
- Create: `mobile/app/biome/[id].tsx`, `mobile/app/relic.tsx`, `mobile/src/components/RelicBadge.tsx`
- Modify: `mobile/app/_layout.tsx`. Register `relic` with `presentation: 'modal'`.

**Interfaces:**
- Consumes: `computeBiomeProgress`, `relicRuleText` and `getPartners` (from Task 4).
- Produces:
  - `<RelicBadge progress onPress />`, with props `{ progress: RelicProgress; tint: string; onPress(): void }`.
  - The route `/relic?biome={id}&relic={ruleId}`.

- [ ] **Step 1: Build the biome page shell.**
  - A header band in the biome's colour with a wave edge, a back button and the biome label in `font.black` 34 `colors.onDark`.
  - A floating Progress / Achievements switch at the bottom.
- [ ] **Step 2: Build the Progress view.**
  - Six level nodes alternate left and right along a dashed SVG path. Reached nodes are filled.
  - Tapping a node opens a modal card titled `Level ${n} reward`.
  - Level 2's reward is `${label} map skin`. Once reached, it adds the line "Unlocked. Choose it in Map settings".
  - Every other level's reward reads "More rewards coming soon".
  - Unreached levels show a lock.
- [ ] **Step 3: Build the Achievements view.**
  - **Animals row:** one photo circle per species in the biome with "{n} collected". Tapping one opens its caretaker relic.
  - **Relics grid:** two rows of three `RelicBadge`s with chevrons between them. Each shows "{current} of {target}", or the date earned formatted with `{ day: 'numeric', month: 'short', year: 'numeric' }`.
  - **Non-profit partners:** the partners whose `species_ids` overlap the biome's species. Show the name as text when there's no logo.
- [ ] **Step 4: Build the relic modal.**
  - A full-screen background in the biome's colour with a close button.
  - A 200 px circle holding the species photo for caretakers, or a biome glyph otherwise.
  - The title in `font.black` 32, then `relicRuleText`.
  - Then either "Earned {date}" with a "Share relic" button, which calls `Share.share({ message: \`I earned ${title} on Wanderwild\` })`.
  - Or "{current} of {target}" with a "Shop" button that opens `/shop`.
- [ ] **Step 5: Typecheck.** `npx tsc --noEmit` should exit 0.
- [ ] **Step 6: Check on a device.** Check both views, an earned relic and a locked one.
- [ ] **Step 7: Commit.** `git commit -m "Add biome pages with level path, achievements and relic cards"`

### Task 16: Map settings sheet and skins

**Files:**
- Create: `mobile/src/mapSkins.ts`, `mobile/src/components/MapSettingsSheet.tsx`
- Modify: `mobile/app/(tabs)/home.tsx`, `mobile/app/journey/[id].tsx`

**Interfaces:**
- Consumes: `usePrefs` (from Task 1) and `unlockedSkins` (from Task 13).
- Produces:
  - `MAP_SKINS: Record<MapSkinId, { label: string; styleURL: string; projection: 'globe' | 'mercator'; premium: boolean; preview: string }>`
  - `<MapSettingsSheet visible onClose unlocked spin onSpinChange />`
- The skins:

| Skin | Mapbox style | Premium |
|---|---|---|
| satellite | `mapbox://styles/mapbox/satellite-streets-v12` | No |
| classic | `mapbox://styles/mapbox/outdoors-v12` | No |
| wanderwild | `mapbox://styles/mapbox/dark-v11` | No |
| ocean | `mapbox://styles/mapbox/navigation-night-v1` | Yes |
| savanna | `mapbox://styles/mapbox/light-v11` | Yes |
| forest | `mapbox://styles/mapbox/streets-v12` | Yes |
| skies | `mapbox://styles/mapbox/navigation-day-v1` | Yes |

  All skins use the globe projection. `preview` is a theme colour.

- [ ] **Step 1: Build the sheet.** The sections run in this order:
  - A "Hide inactive animals on globe" switch.
  - A Metric / Imperial control for measuring units.
  - "My map skins": three swatches, each the preview colour with a small dashed-track SVG.
  - "Premium": four swatches. A locked one shows a lock and an "Impact" badge, and tapping it opens `/biome/{id}`.
  - An auto-spin switch.
- [ ] **Step 2: Use the skin everywhere.**
  - Both the globe and the journey map read `MAP_SKINS[prefs.mapSkin]`.
  - If the stored skin is premium and no longer unlocked, fall back to `satellite`.
  - Delete the old `VIEWS` sheet from `home.tsx`.
- [ ] **Step 3: Check for unformatted units.** Run `grep -rnE "['\`]\s*(km|mi|km/h)\b|\} km|\} mi" mobile/app mobile/src/components`. Expected: no matches. Every unit comes from `src/units.ts`.
- [ ] **Step 4: Typecheck and check on a device.**
  - `npx tsc --noEmit` should exit 0.
  - On a device, switching skins changes both maps, Imperial changes every number, and locked skins route to their biome.
- [ ] **Step 5: Commit.** `git commit -m "Replace globe view sheet with Fahlo-style Map settings and skins"`

---

## Phase 5: Reveal, scan and errors

### Task 17: Reveal flow

**Files:**
- Modify: `mobile/app/reveal.tsx`
- Create: `mobile/src/components/FullScreenError.tsx`

**Interfaces:**
- Produces: `<FullScreenError title detail onOk />`, with props `{ title: string; detail?: string; onOk(): void }`.

- [ ] **Step 1: Build `FullScreenError`.**
  - Background `colors.terracotta` with a binoculars SVG.
  - The title in `font.black` 22 `colors.onDark` and the detail in `colors.onDarkSoft`.
  - An OK pill with a `colors.cream` background.
- [ ] **Step 2: Model the reveal as states.**
  - The states are `'facedown' | 'flipping' | 'revealed'`.
  - `claimAnimal(code)` runs on mount, or `devSimulateScan()` when the `dev` parameter is set.
  - "Tap to reveal" works straight away. A tap before the claim finishes shows a small spinner on the card until it does.
  - A claim error renders `FullScreenError`, whose OK goes to `/claim`.
- [ ] **Step 3: Build the visuals.**
  - A `colors.cream` background.
  - A 300 px medallion: an SVG ring with a dotted pattern, in Wanderwild's own design.
  - A 180×250 card with radius 18.
  - The card back is `colors.forest` with the "Wanderwild" wordmark.
  - The front shows the photo on its top 60% with a wave edge, and `RarityBadge` below.
  - The flip is a reanimated `rotateY` from 0 to 180° over 600 ms, swapping faces at 90°.
  - Then "You're now tracking" and the name in `font.black` 30 fade in.
  - After 2,000 ms, call `router.replace(\`/journey/${id}\`)`.
  - Remove the old share and collection buttons.
- [ ] **Step 4: Typecheck and check on a device.**
  - `npx tsc --noEmit` should exit 0.
  - On a device, a test code shows the card. Tapping it flips the card, shows the name, and opens the journey 2 s later.
  - A used code shows the error screen.
- [ ] **Step 5: Commit.** `git commit -m "Rebuild reveal as tap-to-flip card into the tracking screen"`

### Task 18: Scan and claim screens

**Files:**
- Modify: `mobile/app/scan.tsx`, `mobile/app/claim.tsx`

- [ ] **Step 1: Restyle the scan screen.**
  - Background `colors.night`, with a close button at the top left.
  - The title "Scan your animal!", then "Find the card that came with your keepsake and scan its QR code."
  - A 240 px viewfinder with four `colors.gold` corner brackets and the camera clipped inside. The existing "Enable camera" button sits inside it while permission is missing.
  - At the bottom: "Don't have one? Enter code manually", which opens `/claim`, and "Shop the Wanderwild store", which opens `/shop`.
- [ ] **Step 2: Restyle the claim screen.** Use the same dark style and keep the keyboard pattern from `checkout.tsx`.
- [ ] **Step 3: Typecheck and check on a device.** `npx tsc --noEmit` should exit 0. Then check on a device with the camera allowed and denied.
- [ ] **Step 4: Commit.** `git commit -am "Restyle scan and manual code screens"`

---

## Phase 6: Profile and settings

### Task 19: Profile tab and settings screens

**Files:**
- Modify: `mobile/app/(tabs)/account.tsx`, `mobile/app/_layout.tsx`, `mobile/src/api.ts`, `mobile/src/config.ts`
- Create: `mobile/app/settings/index.tsx`, `mobile/app/settings/profile.tsx`, `mobile/app/settings/notifications.tsx`

**Interfaces:**
- Consumes: `setAnimalNotify` (from Task 4), and `usePrefs` and the `config.ts` constants (from Task 7).
- Produces:
  - `getMyProfile(): Promise<{ display_name: string | null; created_at: string; marketing_consent: boolean }>`
  - `updateDisplayName(name: string): Promise<void>`
  - `setMarketingConsent(on: boolean): Promise<void>`
  - `STORE_URL: string | null = null` in `config.ts`.

- [ ] **Step 1: Build the Profile header.**
  - A dark header in `colors.night` with a scan icon on the left and a gear on the right that opens `/settings`.
  - The name is `display_name ?? 'Explorer'` in `font.black` 34.
  - Below it: `Joined ${Month YYYY}` and `${n} Tracking`.
- [ ] **Step 2: Build the Profile body.**
  - The existing conservation impact card, restyled as a rounded card.
  - The "My orders" row.
  - The dev testing section, unchanged.
- [ ] **Step 3: Build the Settings screen.** It has a dark header with a wave edge.
  - **Account section:**
    - Edit profile, which opens `/settings/profile`.
    - Tracking settings, an inline hide-inactive switch.
    - Notifications, which opens `/settings/notifications`.
    - Measuring units, an inline Metric / Imperial control.
    - About us, which opens `ABOUT_URL`.
  - **Helpful links section:**
    - Contact us, `mailto:SUPPORT_EMAIL`.
    - Report a bug, `mailto:SUPPORT_EMAIL?subject=Bug%20report`.
    - Terms and Privacy links.
    - Rate us, hidden while `STORE_URL` is null.
  - **Log out:** a pill shown only when `canSignOut` is true, reusing the existing logic.
- [ ] **Step 4: Build the Edit profile screen.**
  - A name field using the shared `Input`. Trim it, and require 1 to 30 characters, showing an inline error otherwise.
  - Save calls `updateDisplayName`.
  - Use the keyboard pattern from `checkout.tsx`.
- [ ] **Step 5: Build the Notifications screen.**
  - One row per adoption, with photo, name and a switch bound to `notify`.
  - A "Product drops" switch bound to `marketing_consent`.
  - One line saying alerts arrive in a later update.
- [ ] **Step 6: Typecheck.** `npx tsc --noEmit` should exit 0.
- [ ] **Step 7: Check on a device.**
  - Name edits persist.
  - The notify switches match the bell on the tracking screen.
  - The units setting matches Map settings.
- [ ] **Step 8: Commit.** `git commit -m "Add Fahlo-style Profile header and settings screens"`

---

## Phase 7: Shop and cart

### Task 20: Shop data (migration 0010)

**Files:**
- Create: `supabase/migrations/0010_shop.sql`, `mobile/src/content/faq.ts`
- Modify: `mobile/src/types.ts`

**Interfaces:**
- Produces (added to `Product`):
  - `collection: 'seasonal' | 'classic' | 'off_season'`
  - `tagline: string | null` and `banner_image: string | null`
  - `swatches: { name: string; hex: string; image: string | null }[]`
  - `faq: { q: string; a: string }[]`
- Produces (in `faq.ts`): `DEFAULT_FAQ: { q: string; a: string }[]`, four Q&As in Wanderwild's own words:
  - "How does tracking work?"
  - "Does the tag harm the animal?"
  - "Why hasn't my animal moved?"
  - "Can I follow more than one animal?"

- [ ] **Step 1: Write the migration.**
  - Add `collection text not null default 'classic' check (collection in ('seasonal','classic','off_season'))`.
  - Add `tagline text` and `banner_image text`.
  - Add `swatches jsonb not null default '[]'` and `faq jsonb not null default '[]'`.
  - Add a comment: each swatch's `name` must match an entry in `variants`, which stays the source of truth for checkout.
- [ ] **Step 2: Update the types, add the FAQ file and typecheck.**
- [ ] **Step 3: Stop for the user.** They run `npx supabase db query --linked -f supabase/migrations/0010_shop.sql`.
- [ ] **Step 4: Commit.** `git commit -m "Add product collection, swatches, banner and FAQ fields"`

### Task 21: Cart state

**Files:**
- Create: `mobile/src/cartState.ts`, `mobile/src/cart.tsx`, `mobile/src/components/CartButton.tsx`
- Modify: `mobile/app/_layout.tsx`. Wrap the app in `<CartProvider>`.
- Test: `mobile/src/__tests__/cartState.test.ts`

**Interfaces:**
- Produces:
  - `interface CartItem { product_id: string; variant: string | null; qty: number }`. This is the same shape as `CartLine` in `api.ts`.
  - `MAX_QTY = 10`
  - `type CartAction`, one of these shapes:
    - `{ type: 'add'; item: CartItem }`
    - `{ type: 'setQty'; product_id: string; variant: string | null; qty: number }`
    - `{ type: 'remove'; product_id: string; variant: string | null }`
    - `{ type: 'clear' }`
    - `{ type: 'load'; items: CartItem[] }`
  - `cartReducer(state: CartItem[], action: CartAction): CartItem[]`
  - `reconcileCart(items: CartItem[], invalidProductIds: string[]): { items: CartItem[]; removed: number }`
  - `useCart(): { items: CartItem[]; count: number; add(item: CartItem): void; setQty(productId: string, variant: string | null, qty: number): void; remove(productId: string, variant: string | null): void; clear(): void }`
  - `<CartButton />`: a cart icon with a count badge that opens `/cart`.

- [ ] **Step 1: Write the failing tests.**

```ts
const a = { product_id: 'p1', variant: 'Blue', qty: 1 };
test('add merges same product and variant, capped', () => {
  const s = cartReducer(cartReducer([], { type: 'add', item: a }), { type: 'add', item: { ...a, qty: 12 } });
  expect(s).toEqual([{ ...a, qty: 10 }]);
});
test('different variant is a new line', () => {
  expect(cartReducer([a], { type: 'add', item: { ...a, variant: 'Red' } })).toHaveLength(2);
});
test('qty 0 removes the line', () => {
  expect(cartReducer([a], { type: 'setQty', product_id: 'p1', variant: 'Blue', qty: 0 })).toEqual([]);
});
test('reconcile drops deactivated products', () => {
  expect(reconcileCart([a, { product_id: 'p2', variant: null, qty: 2 }], ['p2'])).toEqual({ items: [a], removed: 1 });
});
```

- [ ] **Step 2: Run the tests and confirm they fail.** Command: `npx jest src/__tests__/cartState.test.ts`.
- [ ] **Step 3: Implement `cartState.ts`.**
- [ ] **Step 4: Run the tests and confirm they pass.** Expected: 4 passed.
- [ ] **Step 5: Implement `cart.tsx` and `CartButton`.** The provider persists to `'wanderwild.cart.v1'`, with every storage call in try/catch.
- [ ] **Step 6: Typecheck.** `npx tsc --noEmit` should exit 0.
- [ ] **Step 7: Commit.** `git commit -m "Add persisted cart state with reconcile"`

### Task 22: Server quote and free shipping

**Files:**
- Modify: `supabase/functions/_shared/orders.ts`, `mobile/src/api.ts`, `mobile/app/checkout.tsx`, `mobile/app/order/[id].tsx`
- Create: `supabase/functions/quote-cart/index.ts`

**Interfaces:**
- Consumes: `useCart` (from Task 21) and `priceCart`, which already exists.
- Produces:
  - `export const FREE_SHIPPING_FROM_CENTS = 4000` in `orders.ts`. €40 is an assumption to confirm with the user.
  - `POST /functions/v1/quote-cart` with body `{ cart: CartLine[] }`. It returns 200 with `{ subtotal_cents, shipping_cents, total_cents, currency, free_shipping_from_cents, invalid_product_ids: string[] }`.
  - `interface CartQuote` with the same fields, and `quoteCart(cart: CartLine[]): Promise<CartQuote>` in `api.ts`.

- [ ] **Step 1: Change shipping in `priceCart`.** Shipping becomes `hasPhysical && subtotal < FREE_SHIPPING_FROM_CENTS ? FLAT_SHIPPING_CENTS : 0`. `create-payment` inherits this automatically.
- [ ] **Step 2: Write `quote-cart`.**
  - Use the same CORS headers as `create-payment`, with the anon key and no user session required.
  - Load the cart's product ids and collect unknown or inactive ones into `invalid_product_ids`.
  - Price the remaining lines with `priceCart`. When no lines remain, return zeros.
  - The function is read-only and writes nothing.
- [ ] **Step 3: Update the checkout.**
  - Delete `const shippingCents = 500`.
  - Checkout reads the lines from `useCart()`, shows the values from `quoteCart`, and passes the same lines to `createPayment`.
- [ ] **Step 4: Clear the cart after payment.** `order/[id].tsx` calls `clear()` when the order status is `paid`.
- [ ] **Step 5: Typecheck.** `npx tsc --noEmit` should exit 0.
- [ ] **Step 6: Stop for the user.** They run `npx supabase functions deploy quote-cart create-payment`.
- [ ] **Step 7: Verify.** Run this request against the deployed function:

```bash
curl -s -X POST "https://ylieimszldbvcqvggwoy.supabase.co/functions/v1/quote-cart" -H "apikey: $EXPO_PUBLIC_SUPABASE_ANON_KEY" -H "Content-Type: application/json" -d '{"cart":[{"product_id":"b0000002-0000-4000-8000-000000000002","variant":null,"qty":1},{"product_id":"00000000-0000-4000-8000-000000000000","variant":null,"qty":1}]}'
```

  Expected: `subtotal_cents` of 2900 and `shipping_cents` of 500. The id `00000000-…` appears in `invalid_product_ids`. With `qty: 2` on the first line, `shipping_cents` is 0.

- [ ] **Step 8: Commit.** `git commit -m "Price shipping server-side with a free threshold; add quote-cart"`

### Task 23: Shop screen

**Files:**
- Modify: `mobile/app/(tabs)/shop.tsx`

**Interfaces:**
- Consumes: `getProducts` (which exists), `CartButton` (from Task 21) and the `Product` fields from Task 20.

- [ ] **Step 1: Build the header and filters.**
  - Background `colors.night`. The title "Shop" with a `CartButton`.
  - Category pills come from the product types present, with these labels: bracelet "Bracelets", plush "Plush", pin "Pins", keychain "Keychains", tote "Totes", bottle "Bottles" and card "Cards".
  - Leave `digital` out, since it stays web-only.
- [ ] **Step 2: Build the banners and sections.**
  - The hero banner shows the newest product by `created_at` with a "New" tag.
  - Sections run Seasonal, Classic collection, then Off season, each with one line of description in Wanderwild's own words.
  - Each card is 120 px tall:
    - The background is `banner_image ?? species.hero_image`, with an `expo-linear-gradient` scrim.
    - The title is in `font.black` 22, with "{n} colours" below it, counting swatches or else variants.
    - Off-season products get a corner ribbon.
  - A card opens `/product/{id}`.
- [ ] **Step 3: Typecheck and check on a device.** `npx tsc --noEmit` should exit 0. Then check on a device.
- [ ] **Step 4: Commit.** `git commit -am "Restyle Shop with collections and species banners"`

### Task 24: Product page

**Files:**
- Modify: `mobile/app/product/[id].tsx`
- Create: `mobile/src/components/Accordion.tsx`, `mobile/src/components/QtyStepper.tsx`

**Interfaces:**
- Consumes:
  - `useCart` and `MAX_QTY` from Task 21.
  - `getPartnerForSpecies` from Task 4.
  - `IucnScale` from Task 7.
  - `DEFAULT_FAQ` from Task 20.
- Produces:
  - `<Accordion title items />`, with props `{ title: string; items: { q: string; a: string }[] }`.
  - `<QtyStepper value onChange max />`, with props `{ value: number; onChange(n: number): void; max: number }`. At a value of 1, it shows a trash icon in place of the minus.

- [ ] **Step 1: Build the header and carousel.**
  - A dark header with back, the species name and a `CartButton`.
  - A paging image carousel with dots. The selected swatch's image comes first.
- [ ] **Step 2: Build the variant picker.**
  - The title, the selected variant's name and the swatch circles.
  - Keep the existing rule that a colour must be picked.
- [ ] **Step 3: Build the middle sections.**
  - A wavy dashed SVG divider with `Each ${typeLabel} comes with a real ${species} to track`.
  - Three steps joined by a dashed path, in Wanderwild's own words:
    - "Scan the card to meet your animal".
    - "Follow its real journey on the map".
    - "Earn relics as you follow".
  - How you're helping: the partner, plus `${money(conservation_cents)} of every purchase goes to ${partner.name}`, then `IucnScale`.
  - Accordions for "Common questions" (`product.faq`, or `DEFAULT_FAQ` when empty) and "Product information" (`description`).
- [ ] **Step 4: Build the sticky bottom bar.**
  - A `QtyStepper`, then `Total ${money(price_cents * qty)}`. The total is display-only.
  - "Add to cart" calls `useCart().add`, keeps the user on the page and updates the badge.
  - Remove the "Buy on wanderwild.com" button.
- [ ] **Step 5: Typecheck and check on a device.** `npx tsc --noEmit` should exit 0. Then check on a device.
- [ ] **Step 6: Commit.** `git commit -m "Rebuild product page with story sections and add-to-cart"`

### Task 25: Cart screen

**Files:**
- Create: `mobile/app/cart.tsx`
- Modify: `mobile/app/_layout.tsx`. Register `cart` with `presentation: 'modal'`.

**Interfaces:**
- Consumes:
  - `useCart`, `reconcileCart` and `QtyStepper` from Tasks 21 and 24.
  - `quoteCart` from Task 22.
  - `getProducts`, which already exists.

- [ ] **Step 1: Build the header and lines.**
  - A `colors.cream` header with "My Cart", "{count} items" and a close button.
  - Each line has an image, title, variant and `QtyStepper`.
- [ ] **Step 2: Fetch the quote.** Call `quoteCart` 300 ms after the last cart change.
  - When `invalid_product_ids` is not empty, apply `reconcileCart`.
  - Then show the Alert "{n} item(s) are no longer available and were removed."
- [ ] **Step 3: Add the free-shipping bar.**
  - Compute `remaining = free_shipping_from_cents − subtotal_cents`.
  - When it's above 0, show `You're ${money(remaining)} away from free shipping!` with a progress bar.
  - Otherwise show "You've unlocked free shipping!" with a one-time confetti burst: 24 reanimated particles over 1.2 s in theme colours.
- [ ] **Step 4: Add the rest of the screen.**
  - "You might also like": up to 6 active products that aren't in the cart, each with an Add button.
  - The subtotal from the quote, and a Checkout button that opens `/checkout`.
  - An empty state: "Your cart is empty" with "Browse the shop".
- [ ] **Step 5: Typecheck and check on a device.**
  - `npx tsc --noEmit` should exit 0.
  - On a device, check the threshold crossing and the confetti.
  - Ask the user to deactivate one product by SQL. Reopening the cart should show the notice, with the line removed.
- [ ] **Step 6: Commit.** `git commit -m "Add cart with free-shipping progress and upsell row"`

---

## Phase 8: Accounts and growth

These four tasks were added after review. The user chose to build email sign-in, invite-friends rewards and the store locator now, instead of holding them back.

### Task 26: Email sign-in

**Files:**
- Create: `mobile/src/email.ts`, `mobile/app/sign-in.tsx`, `supabase/migrations/0011_accounts.sql`
- Modify: `mobile/src/api.ts`, `mobile/src/auth.tsx`, `mobile/app/_layout.tsx`, `mobile/app/index.tsx`, `mobile/app/(tabs)/account.tsx`, `mobile/app/settings/profile.tsx`
- Test: `mobile/src/__tests__/email.test.ts`

**Interfaces:**
- Produces (in `email.ts`):
  - `normalizeEmail(s: string): string`, which trims and lowercases.
  - `isValidEmail(s: string): boolean`, true for a normalised `local@domain.tld`.
  - `cleanOtp(s: string): string`, which keeps digits only, up to 10.
  - `isOtpReady(s: string): boolean`, true for 6 to 10 digits.
  - `authErrorMessage(e: unknown): string`, which maps Supabase auth error codes to plain text.
- Produces (in `api.ts`):
  - `type EmailAuthMode = 'link' | 'sign-in'`
  - `class EmailTakenError extends Error`
  - `startEmailAuth(email: string, mode: EmailAuthMode): Promise<void>`. In `link` mode it calls `auth.updateUser({ email })` and throws `EmailTakenError` on the `email_exists` code. In `sign-in` mode it calls `auth.signInWithOtp({ email, options: { shouldCreateUser: false } })`.
  - `verifyEmailCode(email: string, code: string, mode: EmailAuthMode): Promise<void>`. `link` verifies with type `email_change` and `sign-in` with type `email`.
- Produces: the route `/sign-in?mode=link|sign-in`. The default is `link` for guests and `sign-in` otherwise.

- [ ] **Step 1: Write the failing test.**

```ts
import { authErrorMessage, cleanOtp, isOtpReady, isValidEmail, normalizeEmail } from '@/email';
test('normalise and validate', () => {
  expect(normalizeEmail('  Ana@Example.COM ')).toBe('ana@example.com');
  expect(isValidEmail('ana@example.com')).toBe(true);
  expect(isValidEmail('ana@example')).toBe(false);
  expect(isValidEmail('ana example.com')).toBe(false);
});
test('otp', () => {
  expect(cleanOtp('12 34-56')).toBe('123456');
  expect(cleanOtp('12345678901')).toBe('1234567890');
  expect(isOtpReady('12345')).toBe(false);
  expect(isOtpReady('123456')).toBe(true);
});
test('error text', () => {
  expect(authErrorMessage({ code: 'otp_expired' })).toBe('That code has expired or is wrong. Request a new one.');
  expect(authErrorMessage({ code: 'over_email_send_rate_limit' })).toBe('Too many emails. Wait a minute and try again.');
  expect(authErrorMessage({ code: 'user_not_found' })).toBe('No account uses that email yet.');
  expect(authErrorMessage(new Error('boom'))).toBe('boom');
  expect(authErrorMessage(null)).toBe('Something went wrong. Try again.');
});
```

- [ ] **Step 2: Run it.** `npx jest email` should FAIL because the module doesn't exist.
- [ ] **Step 3: Implement `email.ts`.** Then `npx jest email` should PASS.
- [ ] **Step 4: Write migration 0011, part 1.** A trigger `on_auth_user_email_changed`, `after update of email on auth.users`, runs a SECURITY DEFINER function that copies `new.email` to `profiles.email`. Linked guest accounts get their email this way, because `handle_new_user` runs only on insert.
- [ ] **Step 5: Add the API functions.** Add `startEmailAuth`, `verifyEmailCode` and `EmailTakenError` to `api.ts`.
- [ ] **Step 6: Keep a session after sign-out.** In `auth.tsx`, when `onAuthStateChange` reports `SIGNED_OUT`, call `signInAnonymously()` so the app always has an identity.
- [ ] **Step 7: Build the sign-in screen.**
  - **Step one:** an email field with a Continue button.
  - **Step two:** "Enter the code we sent to {email}", a numeric code field, Verify and "Send a new code".
  - **Link mode:** the title is "Save your collection". The note under it says the animals stay on this account.
  - **Taken email:** on `EmailTakenError`, show an Alert offering "Sign in instead". It warns that the animals on this guest account won't move over. Choosing it switches to `sign-in` mode and resends.
  - **Success:** go back, or replace to `/home` when there's no history.
  - Use the keyboard pattern from `checkout.tsx`.
  - Errors are shown inline through `authErrorMessage`.
- [ ] **Step 8: Add the entry points.**
  - **Profile:** a "Save your collection" card for guests opens `/sign-in`.
  - **Edit profile:** shows the email (read-only) once linked, or "Add email" for guests.
  - **Welcome:** an "I already have an account" link opens `/sign-in?mode=sign-in`.
  - Register `sign-in` in the root `Stack`.
- [ ] **Step 9: Stop for the user.**
  - Apply `0011_accounts.sql`.
  - In the dashboard under Auth > Email Templates, add `{{ .Token }}` to the "Magic Link" and "Change Email Address" templates.
  - Confirm the email provider is enabled.
  - Supabase's built-in mailer is rate-limited, so production needs custom SMTP.
- [ ] **Step 10: Typecheck, run jest and commit.** `git commit -m "Add email sign-in: link a guest account or sign in with a code"`

### Task 27: Delete account

**Files:**
- Create: `supabase/functions/delete-account/index.ts`
- Modify: `supabase/migrations/0011_accounts.sql`, `mobile/src/api.ts`, `mobile/app/settings/profile.tsx`

**Interfaces:**
- Produces:
  - SQL `prepare_account_deletion(p_uid uuid) returns void`, executable by `service_role` only.
  - Edge Function `POST /delete-account`, which takes no body and returns `{ ok: true }`.
  - `deleteAccount(): Promise<void>` in `api.ts`.

- [ ] **Step 1: Write migration 0011, part 2.** `prepare_account_deletion` does two things:
  - It nulls `claim_codes.claimed_by_adoption_id` for the user's adoptions. Codes stay `claimed`.
  - It nulls `orders.user_id`, because order records are kept for accounting.

  Both references would otherwise block the cascade from `auth.users`. Run `revoke all … from public` and then `grant execute … to service_role`.
- [ ] **Step 2: Write the Edge Function.**
  - Copy the CORS, JSON and JWT handling from `create-payment`. An unauthenticated call returns 401.
  - Call the RPC through the service client, then `auth.admin.deleteUser(uid)`.
  - Any failure returns 500 with the message.
- [ ] **Step 3: Add `deleteAccount` to the API.** It calls `supabase.functions.invoke('delete-account')`, then `supabase.auth.signOut()`, after which the auth provider creates a fresh guest.
- [ ] **Step 4: Add the delete option to Edit profile.**
  - A "Delete account" text button in `colors.terracotta`.
  - It opens a destructive confirm Alert: "This permanently deletes your account and the animals you follow. Orders are kept for our records."
  - On success, `router.replace('/')`.
- [ ] **Step 5: Stop for the user.** Re-apply 0011 if it was applied before this step, then run `npx supabase functions deploy delete-account`.
- [ ] **Step 6: Check on a device.** A test account is deleted and the app returns to the welcome screen with a fresh guest.
- [ ] **Step 7: Typecheck and commit.** `git commit -m "Add account deletion via a service-role Edge Function"`

### Task 28: Invite friends rewards

**Files:**
- Create: `supabase/migrations/0012_referrals.sql`, `supabase/functions/claim-referral-reward/index.ts`, `mobile/src/referral.ts`, `mobile/src/components/ReferralCard.tsx`, `mobile/app/invite/index.tsx`, `mobile/app/invite/[code].tsx`
- Modify: `supabase/functions/_shared/orders.ts`, `mobile/src/api.ts`, `mobile/src/types.ts`, `mobile/app/(tabs)/account.tsx`, `mobile/app/checkout.tsx`, `mobile/app/_layout.tsx`
- Test: `mobile/src/__tests__/referral.test.ts`

**Rules**
- **Goal:** 5 qualified friends unlock a free VIP Bracelet.
- **Qualifying:** a referred friend counts once they claim an animal from a purchased keepsake, meaning an adoption with `source = 'product'`. Guest accounts are free to create, so counting sign-ups would be trivial to game.
- **Redeeming a code:** only a caller with no adoptions yet can redeem one, and only once. Self-referral is rejected.
- **Reward:** one per user, delivered as a €0 order through the normal order and code-allocation path.

**Interfaces:**
- Produces (in `referral.ts`):
  - `REFERRAL_GOAL = 5`
  - `referralSlots(qualified: number, goal = REFERRAL_GOAL): boolean[]`, clamped to `[0, goal]`.
  - `parseInviteCode(input: string): string | null`. It accepts a raw code or a `wanderwild://invite/<code>` URL, uppercases it and strips anything that isn't alphanumeric. It returns null unless the result is 6 to 10 characters.
  - `inviteMessage(code: string): string`
- Produces (in `types.ts`): `ReferralStatus { code: string; invited: number; qualified: number; goal: number; reward: { claimed_at: string; order_id: string | null } | null; reward_product: { id: string; title: string; image: string | null } | null }`
- Produces (in `api.ts`):
  - `getMyReferrals(): Promise<ReferralStatus>`
  - `redeemInvite(code: string): Promise<{ referrer_name: string | null }>`
  - `claimReferralReward(email: string, shipping: ShippingAddress): Promise<{ order_id: string }>`
- Produces (SQL):
  - `profiles.referral_code text unique`
  - Tables `referrals` and `referral_rewards`
  - `products.reward_only boolean not null default false`
  - The functions `qualified_referrals(uuid)`, `get_my_referrals()` and `redeem_invite(text)`

- [ ] **Step 1: Write the failing test.**

```ts
import { inviteMessage, parseInviteCode, referralSlots } from '@/referral';
test('slots', () => {
  expect(referralSlots(2)).toEqual([true, true, false, false, false]);
  expect(referralSlots(9)).toEqual([true, true, true, true, true]);
  expect(referralSlots(-1)).toEqual([false, false, false, false, false]);
});
test('parse', () => {
  expect(parseInviteCode(' ab12-cd34 ')).toBe('AB12CD34');
  expect(parseInviteCode('wanderwild://invite/ab12cd34')).toBe('AB12CD34');
  expect(parseInviteCode('abc')).toBeNull();
  expect(parseInviteCode('')).toBeNull();
});
test('message contains the code', () => expect(inviteMessage('AB12CD34')).toContain('AB12CD34'));
```

- [ ] **Step 2: Run it.** `npx jest referral` should FAIL. Implement `referral.ts`, then it should PASS.
- [ ] **Step 3: Write migration 0012.**
  - **Referral codes:** add `referral_code`. `get_my_referrals` generates it lazily: 8 characters from `ABCDEFGHJKMNPQRSTUVWXYZ23456789`, retried until unique.
  - **`referrals` table:** `referee_id` is the primary key and references profiles with cascade. `referrer_id` is not null and references profiles with cascade. Add `check (referee_id <> referrer_id)` and an index on `referrer_id`.
  - **`referral_rewards` table:** `user_id` is the primary key and references profiles with cascade. Add `order_id` referencing orders, and `claimed_at`.
  - **RLS:** enable it on both tables. Add an owner-select policy on `referral_rewards` only.
  - **`reward_only` column:** add it. Replace `products_unlock_chk` with a version that also allows `reward_only`, which means any animal.
  - **VIP product:** seed "The VIP Bracelet" as `b0000004-0000-4000-8000-000000000004`.
    - Type `bracelet`, price 0.
    - `reward_only` true and `active` true.
    - Images copied from `b0000001`.
  - **`qualified_referrals(p_uid)`:** counts referees who have a `source = 'product'` adoption. It's SECURITY DEFINER and granted to `service_role` only.
  - **`get_my_referrals()`:** returns the `ReferralStatus` JSON for `auth.uid()`.
  - **`redeem_invite(p_code)`:** normalises the code like `claim_animal`. It raises `'invalid invite code'`, `'you can't use your own invite code'`, `'you've already used an invite code'` or `'invite codes are for new explorers'` (when the caller has adoptions). It returns `{ referrer_name }`. Grant both to `authenticated`.
- [ ] **Step 4: Make priced carts refuse the reward.** In `priceCart`, also select `reward_only` and throw `invalid product` for `reward_only` lines, so the VIP bracelet can never be bought. The shop query in `api.ts` filters `reward_only = false`.
- [ ] **Step 5: Write the Edge Function.** `claim-referral-reward` takes `{ email, shipping }`.
  - Authenticate with the JWT as `create-payment` does.
  - Require `qualified_referrals(uid) >= 5`, or return 403.
  - Insert the `referral_rewards` row first with `on conflict do nothing`. No row inserted means 409 "reward already claimed", which is the idempotency lock.
  - Build a zero-price `priced` object from the reward product: qty 1, every amount 0.
  - Call `createPendingOrder` with provider `'reward'`, then `markPaidAndAllocate`, then set `referral_rewards.order_id`.
  - If order creation throws, delete the reward row so the user can retry.
- [ ] **Step 6: Build the app side.**
  - **`ReferralCard` on Profile:**
    - "Invite 5 friends to unlock The VIP Bracelet" with the product image.
    - 5 slots from `referralSlots`.
    - A "Share invite" button using `Share.share({ message: inviteMessage(code) })`.
    - A "Have an invite code?" link that opens `/invite`.
    - At the goal with no reward, the button becomes "Claim your VIP Bracelet", which opens `/checkout?reward=1`. When claimed, it shows "VIP Bracelet on its way" and links to the order.
  - **Checkout with `reward=1`:**
    - Skips the cart and quote.
    - Shows the VIP bracelet line at "Free".
    - Submits through `claimReferralReward`, then replaces to `/order/<id>`.
  - **Invite screens:**
    - `/invite` has a code field and an Accept button, using `parseInviteCode`, then `redeemInvite`.
    - Success shows "You joined {referrer_name ?? 'a friend'}'s pack" and goes to `/home`.
    - `/invite/[code]` pre-fills the code from the deep link.
    - Register both routes.
- [ ] **Step 7: Stop for the user.** Apply `0012_referrals.sql`. Then deploy `claim-referral-reward`, and redeploy `create-payment`, because `priceCart` changed.
- [ ] **Step 8: Check on a device.**
  - Share opens the share sheet.
  - A second device or account redeems the code, and you see the invited count go up.
  - Your own code is rejected.
- [ ] **Step 9: Typecheck, run jest and commit.** `git commit -m "Add invite-friends programme with a free VIP Bracelet reward"`

### Task 29: Store locator

**Files:**
- Create: `supabase/migrations/0013_stores.sql`, `mobile/src/stores.ts`, `mobile/app/stores.tsx`, `tools/content/import-stores.mjs`
- Modify: `mobile/src/api.ts`, `mobile/src/types.ts`, `mobile/app/(tabs)/account.tsx`, `mobile/app/settings/index.tsx`, `mobile/app/_layout.tsx`
- Test: `mobile/src/__tests__/stores.test.ts`

**Interfaces:**
- Produces (in `types.ts`): `Store { id: string; name: string; address: string | null; city: string; country: string; lat: number; lng: number; url: string | null; phone: string | null }`
- Produces (in `stores.ts`):
  - `distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number`, the haversine distance with R = 6371.
  - `filterStores(stores: Store[], query: string): Store[]`. A case-insensitive and accent-insensitive match on name, city or country. An empty query returns everything.
  - `sortByDistance(stores: Store[], from: { lat: number; lng: number }): (Store & { km: number })[]`
- Produces (in `api.ts`): `getStores(): Promise<Store[]>`

- [ ] **Step 1: Write the failing test.**

```ts
import { distanceKm, filterStores, sortByDistance } from '@/stores';
const s = (name: string, city: string, lat: number, lng: number) =>
  ({ id: name, name, address: null, city, country: 'Albania', lat, lng, url: null, phone: null });
const tirana = s('Pet Corner', 'Tiranë', 41.3275, 19.8187);
const durres = s('Sea Shop', 'Durrës', 41.3231, 19.4414);
test('distance', () => expect(Math.round(distanceKm(tirana, durres))).toBe(32));
test('filter ignores case and accents', () => {
  expect(filterStores([tirana, durres], 'tirane')).toEqual([tirana]);
  expect(filterStores([tirana, durres], '')).toHaveLength(2);
});
test('sort', () => expect(sortByDistance([tirana, durres], { lat: 41.32, lng: 19.45 })[0].name).toBe('Sea Shop'));
```

- [ ] **Step 2: Run it.** `npx jest stores` should FAIL. Implement it, then it should PASS.
- [ ] **Step 3: Write migration 0013.**
  - A `stores` table with `id`, `name` (not null), `address`, `city` (not null), `country` (not null), `lat` and `lng`, `url`, `phone`, `active` (default true) and `created_at`.
  - `lat` and `lng` are double precision, not null, with range checks.
  - Add `unique (name, city)`.
  - Enable RLS with a public select policy on `active = true`.
- [ ] **Step 4: Write the import tool.** `tools/content/import-stores.mjs <file.csv>` reads the columns `name,address,city,country,lat,lng,url,phone`. It validates each row, upserts on `(name, city)` with the service key, and prints counts. No retailer data is seeded, because there are no real stores yet.
- [ ] **Step 5: Build the store locator screen.**
  - **Layout:** a dark header with "Find a store", then a search `Input`, then a Mapbox map (top 45%, `outdoors-v12`) with a pin per store, then the list.
  - **Order:** the list is sorted by distance from the map centre, refreshed on `onMapIdle`, so no location permission is needed.
  - **Tapping a row** flies the camera to that store.
  - **Each row** shows the name, the address and city, and the distance via `formatDistance`, plus a "Directions" button. The button opens `https://www.google.com/maps/search/?api=1&query=<lat>,<lng>`.
  - **Empty state:** "We're not in shops yet", with a "Shop online" button that opens the Shop tab.
  - Register `stores` in the root `Stack`.
- [ ] **Step 6: Add the entry points.**
  - The Profile card "Find a store near you".
  - A Settings "Store locator" row under Helpful links.
- [ ] **Step 7: Stop for the user.** Apply `0013_stores.sql`.
- [ ] **Step 8: Typecheck, run jest and commit.** `git commit -m "Add store locator with map, search and directions"`

---

## Phase 9: Wrap-up

### Task 30: Parity pass and docs

**Files:**
- Modify: `CLAUDE.md`, and any screen the parity pass flags.

- [ ] **Step 1: Compare every screen against `docs/reference/fahlo/`.** Go in spec order. Fix differences that are small, and list the rest for the user.
- [ ] **Step 2: Update `CLAUDE.md`.**
  - The new tab structure.
  - The `prefs` and `cart` modules.
  - That migrations 0008 to 0013 must be applied, plus the `quote-cart`, `delete-account` and `claim-referral-reward` deploys.
  - The email template `{{ .Token }}` setup.
  - The `import-stores` tool.
  - The jest command.
- [ ] **Step 3: Run the full checks.** `cd mobile && npx jest && npx tsc --noEmit` should show all suites passing and exit 0.
- [ ] **Step 4: Commit.** `git commit -am "Document Fahlo-parity structure and new backend pieces"`
