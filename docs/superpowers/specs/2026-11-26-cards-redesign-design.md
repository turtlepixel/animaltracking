# Wanderwild redesign — card collection, Atlas, Ranger rank

## Context

The app works but feels scattered and too close to Fahlo (globe home, same tab
set). The user wants its own identity: **a collecting game that is also a
documentary**, for kids who collect and learn (where animals live, what they do,
how they migrate), gift givers (parents, relatives, couples), and adult
wildlife lovers and conservationists. 10–15% of profit will go to the
researchers/NGOs providing GPS data. Competitor check: Fahlo (globe-first) and
Aninu (photo certificates, almost no game mechanics, light education) — the
collecting + learning space is open.

Decisions made with the user:
- **Home = card collection binder.** Goal: keep people coming back and interacting.
- **One card = one real tracked animal** (14 species, 32 animals today), grouped
  into habitat sets (ocean / savanna / forest / skies). Locked silhouette slots
  for animals not yet owned.
- **Card art = both:** painted art on the front (same storybook style as the shop
  banners/habitat scenes), real photo + documentary facts on the back (flip).
- **Cards look like real trading cards** (mockup v2 approved as the direction):
  - A thick border in the habitat colour.
  - An inner metallic frame that shows rarity:
    - common: bronze `#B8A07E` with ●
    - rare: gold `#FFC857` with ◆
    - legendary: gold with ★ and an animated holo sweep
  - A name plate with a habitat emblem, then a framed landscape art window.
  - A type line under the art ("Loggerhead turtle · Ocean").
  - A text box with one real line about the animal, in italics.
  - Three stat plates: km, days, status.
  - A footer with the set symbol (compass), "Ocean · 012/32" and the rarity
    name.
  - The back has the same frame around the photo, facts, route map and "Tracked
    by …".
- **Home grid: 2 cards per row.** Mini cards show the name plate, art, km and
  days, and the number.
- **Bottom bar:** Cards · Atlas · (Scan, big centre button) · Shop · Me.
  Atlas = globe + habitats + species guide (learning, open to everyone).
- **"Impact" is replaced by Ranger rank:** habitat badges (gym-style) and ranks
  (Junior → Field → Chief Ranger) live in Me; real conservation impact (money
  to partners) gets its own honest section.
- **Build in stages**, each releasable and testable on the phone.

Anti-goals: anything that could be mistaken for a Fahlo screen; copying
Pokémon/Yu-Gi-Oh trade dress (HP boxes, energy symbols, their card backs);
invented stats — every number on a card is real data.

## Stages

1. **Cards + new navigation** (this plan, detailed below)
2. **Atlas:** globe + habitat pages + species field guide (where it lives, diet,
   migration, threats) for every species, owned or not.
3. **Ranger rank & badges in Me:** reuse `src/impact.ts` relic rules as habitat
   badges, add ranks and rewards (holo frames, map skins, shop codes); real
   impact section once a partner ledger exists.
4. **Shop shows locked cards:** each product shows the card(s) it unlocks.

Parallel asset work (user, in Higgsfield via Claude chat): the card art window
is landscape (about 16:9), so **the 7 painted shop banners double as card art**
for their species right away. The 7 species without a painting all belong to
the Skies set: Eurasian curlew, Eurasian oystercatcher, Eurasian spoonbill,
European herring gull, Lesser black-backed gull, Mediterranean gull and Western
marsh harrier. They need 16:9 paintings in the same style (Batch E in
`docs/ASSET_PROMPTS.md`).
Content gap to note: Forest has 1 species, Ocean 2, Savanna 2, Skies 9 —
more species (with verified licences) are needed for sets to feel full.

## Stage 1 — implementation

On approval, first save this design as
`docs/superpowers/specs/2026-11-26-cards-redesign-design.md` (committed).

Facts checked in the code: `animals`, `species` and partners are readable by
anyone (`0001_init.sql:309`), so **no backend change** is needed. Existing API
helpers to reuse: `getAnimal`, `getJourney`, `getPartnerForSpecies`,
`getProductForSpecies`, `getMyAnimals` (`mobile/src/api.ts`).
`animal.card_art` is a photo, not a painting, so it can't be the card art. A
locked slot can't promise *that* animal: `claim_animal` picks at random within
the species, from animals that are `is_assignable`.

### 1. Pure modules and tests (`mobile/src/`, tests in `__tests__/`)
- **`cardCatalog.ts`**
  - `buildCatalog(animals, adoptions, paintings)` returns sets, per-id entries,
    and owned/total counts. `paintings` is a `Map<speciesId, url>` built from
    the products' `banner_image` by `unlock_species_id` (use `getProducts()`).
    Each entry carries `art: string | null`, which is
    `species.card_painting ?? paintings.get(species_id) ?? null`.
  - `cardLine(animal)` returns the text-box line: the first sentence of
    `animal.story`, else `species.fun_facts[0]`, else null. Tested.
  - `formatCardNo(no, total)` gives "No 012 / 32".
  - `liveStatus(animal)` returns active or quiet (`status === 'active'`).
  - **Order:** `BIOMES` order, then species name, then rarity, then name,
    then id. Numbers run 1..N in that order.
  - **Which animals:** every assignable animal, plus any owned ones (even if
    the catalog fetch misses them).
  - A species with no biome goes into an "other" set, shown only if it has
    cards.
- **`routeSketch.ts`**
  - `routeSketchPath(points, w, h)` builds an SVG path for the mini map on
    the card back.
  - Longitudes are unwrapped where a route crosses the 180° line, so there's
    no stray line across the map. Fewer than 2 points returns `null`.
- **`onboarding.ts`**
  - `startRoute({onboarded, hasAnimals})` returns welcome or cards.
  - Also `read/mark/clearOnboarded`, stored in AsyncStorage under
    `wanderwild.onboarded.v1`.

### 2. Data
- **`api.ts`:** add `getCatalogAnimals()`, i.e.
  `from('animals').select('*, species:species(*)')`.
- **`types.ts`:** add `is_assignable?: boolean` to `Animal` and
  `card_painting?: string | null` to `Species`. Migration 0016 adds the column,
  and the `*` selects pick it up when it's applied.

### 3. Card components (`mobile/src/components/card/`)
- **`AnimalCard`**
  - Props: `{ entry, size: 'mini'|'full', width?, flipped?, onPress?, back? }`.
    Height is width × 7/5.
  - The 3D flip copies reveal's `perspective` + `rotateY` technique, with
    opacity swapping at the halfway point (Android's backface support is
    unreliable).
- **`cardStyle.ts`** holds the card tokens.
  - Per habitat: border colour, emblem colour, emblem icon.
  - Per rarity: frame colour and symbol.
  - Add them to `theme.ts` as `card` tokens rather than hardcoding them in
    components.
- **`CardFront`**
  - Layout (full size), top to bottom:
    - border (habitat), then the metallic frame (rarity);
    - the name plate: emblem, name in `font.display`, rarity symbol;
    - the art window, with a 2px border in the habitat colour;
    - the type line: species and habitat;
    - the italic text box, using `cardLine`;
    - three stat plates: `formatDistance` km, days, Active/Quiet;
    - the footer: compass set symbol, `formatCardNo`, rarity name.
  - Mini size: the name plate, art, km and days plates, and the number.
  - Sizes come from `width` (height is width × 7/5), so fonts and padding
    scale.
- **`CardBack`**
  - Uses the same border and frame as the front.
  - Photo: `FadeImage` with `animal.hero_image ?? species.hero_image`.
  - Facts: scientific name, habitat, diet, IUCN label, first fun fact.
  - `RouteSketch`: an SVG mini route map.
  - "Tracked by": the data source attribution. "Funding": the partner.
- **`CardArt`:** `entry.art` (cover crop). Otherwise the habitat painting
  `SCENES[biome]`, dimmed, with the `SpeciesGlyph` silhouette on top.
- **`HoloSweep`:** a looping diagonal shine on owned legendary cards. One
  shared animated value drives it across the whole grid.
- **`LockedCard`:** a dashed outline with a faint habitat silhouette, "???" for
  the name, and the number. On the detail screen it also shows the species
  name and a lock icon.
- **Icons:** add `cards`, `globe` and `gem` to `Icon.tsx`. Remove the
  hand-drawn icons in the tab layout, which break the icons-only-from-
  `Icon.tsx` rule.

### 4. Navigation and screens

| Action | File |
|---|---|
| Rewrite | `app/(tabs)/_layout.tsx`: tabs `cards, atlas, shop, me` (start on `cards`), plus a raised Scan circle in the middle of the custom tab bar that opens `/scan` (haptic tick). Raise `layout.tabBarSpace` to about 108. |
| Create | `app/(tabs)/cards.tsx`, the binder (see below) |
| Rename | `(tabs)/home.tsx` → `(tabs)/atlas.tsx`; remove its header Scan and My-animals buttons. The globe is otherwise unchanged until Stage 2. |
| Rename | `(tabs)/account.tsx` → `(tabs)/me.tsx`; remove header Scan; "My animals" row → "Ranger progress" → `/impact` |
| Move | `(tabs)/impact.tsx` → `app/impact.tsx` as a normal screen with a back button, kept until Stage 3 |
| Create | `app/card/[id].tsx`, the card detail (see below) |
| Replace | `app/my-animals.tsx` → redirect to `/cards` |
| Modify | `app/_layout.tsx`: register `card/[id]` and `impact` |

**Cards screen (`cards.tsx`)**
- Each time it's opened, it loads the catalog, your animals and the products
  (for the paintings).
- Header shows "X of N collected" with a progress bar.
- One section per habitat set: label, owned/total and a bar, then a **2-column**
  grid of mini cards. Width is `(screen − padding − gap) / 2`.
- `Skeleton` cards while loading.
- With an empty collection: every slot locked, plus a "Scan your first code"
  button.

**Card detail (`card/[id].tsx`)**
- **Owned:** a big card you tap to flip. The route for the back loads on the
  first flip (`getJourney(id, 120)`). Actions: "Follow the journey" (opens
  `/journey/[id]`) and Share.
- **Locked:** no flip. A button says "Get a ‹species› keepsake – you might
  meet ‹name›" and opens the product page (`/shop` if there's none).
- `?fresh=1` plays a one-time entrance animation.

### 5. Reveal handoff and first-run welcome (fixes the back-button bug)
- **Reveal (`app/reveal.tsx`):**
  - The button becomes "Add to your collection".
  - On press it resets the app's history to exactly
    `[tabs at Cards, card/[id]?fresh=1]`, using
    `navigation.dispatch(CommonActions.reset(...))`. So Back always lands on
    Cards, never on the welcome screen.
  - It also marks the welcome screen as seen.
- **Welcome (`app/index.tsx`):** shown on first run only.
  - It checks the "seen" flag. Existing installs that already have animals
    count as seen.
  - Otherwise it redirects to `/cards`.
  - Every welcome button marks it seen; "Skip" goes to `/cards`.
- **Sign-out and delete account** clear the flag, so a new guest sees the
  welcome again (my call).

### 6. Fix old links by hand
Expo-router's typed routes are off, so the type-checker won't catch stale
links. Change these to the new routes:
- `index.tsx:35`
- `sign-in.tsx:107`
- `AboutTab.tsx:55`
- `InviteForm.tsx:49,57`
- `order/[id].tsx:137`
- `reveal.tsx:233`

Then grep `'/home'|tabs\)/home|my-animals` until nothing is left. Finally,
update the "App structure" line in `CLAUDE.md`.

### 7. Card painting prompts
Add **Batch E** to `docs/ASSET_PROMPTS.md`: 16:9 paintings, in the
shop-banner style, for the 7 Skies species that don't have one yet. The animal
must be centred and fully visible, because the card's art window crops less
than the banner did.

Add migration `supabase/migrations/0016_card_paintings.sql`. It's one line
(`alter table species add column if not exists card_painting text;`), safe to
re-run, and **you apply it**.

Add `tools/photos/set-card-paintings.mjs`, with the same shape as
`set-banners.mjs`: dry run by default, content-hashed names, uploads under
`cards/`, and it sets `species.card_painting`. It's only needed once the
Batch E paintings arrive; Stage 1 works without the migration, because the art
falls back to the banners and then the habitat scene.

### Known limits (for later stages)
- **Card numbers shift** when animals are added or retired. Stage 2 adds a
  stable `animals.card_no` column through a migration you apply.
- **The three made-up seed animals** (Lola, Kai, Luna) will appear as card
  slots until they're replaced.

## Verification
- `cd mobile && npx tsc --noEmit && npx jest` (new tests: catalog, route
  sketch, onboarding).
- On the Android dev build (reload only):
  1. **Fresh install:** welcome appears once. Skip → Cards. Relaunch → straight
     to Cards.
  2. **Scan from welcome:** reveal → "Add to your collection" → card detail →
     Back → Cards → Back exits the app.
  3. **Centre Scan button:** opens and closes as a modal, and the same handoff
     works.
  4. **Cards screen:** 2 per row, and the cards read as trading cards (border,
     frame, name plate, plates, footer).
     - The seven species with a banner show their painting; the rest show the
       habitat scene and silhouette.
     - Set counts are right, locked silhouettes show, and the legendary holo
       runs.
     - The last row isn't hidden behind the bar.
  5. **Card detail:** the flip is smooth; the back shows photo, facts, a route
     with no line across the map, and the partner. A locked card opens the
     product page.
  6. **Other screens:** the Atlas globe works; Me → Ranger progress → Back;
     order "Done", unfollow and email sign-in all land on Cards; the welcome
     shows again after sign-out.
  7. **Units:** imperial units change the distance stat.
- Commit per step, with what-and-why messages.
