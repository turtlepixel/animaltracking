# Fahlo parity: design

**Date:** 2026-10-27
**Source:** a 5-minute screen recording of the Fahlo Android app, received 27 Oct 2026.
Reference frames are saved in `docs/reference/fahlo/`, which is gitignored and never committed.
Each `sheet_NN.png` holds 16 frames, two seconds apart. Sheet N covers seconds (N−1)×32 to N×32.
The `detail_*.jpg` files are close-ups of the key screens.

**Goal:** make Wanderwild work and look like Fahlo screen for screen, as a base to personalise later.

---

## Ground rules

1. **Copy the structure, not the brand.** Match Fahlo's navigation, layouts, flows and features.
   Keep Wanderwild's own name, logo, colours, fonts, illustrations and wording. Do not reuse
   Fahlo's logo, artwork, text, partner logos or the "Fahlo-er" name. A direct competitor can
   claim copying of those; it cannot claim a tab bar or a bottom sheet.
2. **Colours stay as theme tokens.** Fahlo's coral accent maps to Wanderwild's `primary`.
   Its navy surfaces map to `night`/`oceanDeep`, and its cream sheets map to `cream`/`card`.
   A full palette swap later is a one-file change in `mobile/src/theme.ts`.
3. **Keep Wanderwild extras that don't block parity.** Rarity becomes the tier badge on the
   reveal card, which is what Fahlo's "CORE" badge is. Journey replay and the 3D toggle stay as
   small map controls.
4. **Real animals, real facts.** These are real tracked individuals. Stories, updates and stats
   come only from recorded data, species facts and licensed media. Nothing is invented.
5. **Licensing still applies.** CC-BY tracking data must show its attribution. The new About
   tab is where it goes.

---

## Navigation

| | |
|---|---|
| **Fahlo** | A floating rounded tab bar with Shop, Animals, Impact and Profile. The active tab is coral. Scan is an icon at the top left of the Animals and Profile headers. Animals is the home screen. |
| **Wanderwild today** | A flat bar with Home, Binder, a Scan button in the middle, Shop and Me. |
| **Target** | A floating pill bar with Shop, Animals, Impact and Profile, opening on Animals. Scan moves to a header icon. The binder becomes the "My animals" list, opened from the list icon on the Animals header. |

---

## Screens

### 1. Animals tab (globe), video 1:08 to 2:06

**Fahlo**
- Full-screen dark globe. The header has the logo in the centre, a scan icon on the left and a list icon on the right.
- Two buttons float on the right edge: layers, which opens Map settings, and share.
- Each tracked animal shows as a round photo avatar with a name pill and a species glyph.
- At the bottom sits a carousel of round species icons for every species, with the selected one in the centre and its group name above, such as "Sharks".
- Selecting a species you don't track shows a pill reading "Track your first Wolf", which leads to the shop.
- Tapping an animal shows a "Tap to Track" label, then opens the tracking screen.

**Wanderwild today:** a globe with the title "Animals", a plus button, a layers button, and a row of chips for your adopted animals. There's an empty-state button reading "Track your first animal".

**Target**
- Fahlo's header and right-edge buttons.
- Avatar-and-name markers.
- A species carousel over all 14 species with the group label above. A species you track flies the camera to your animal. A species you don't track shows the "Track your first {species}" pill, which opens that species' product.
- A "Tap to track" label on the first tap and the tracking screen on the second.

### 2. Map settings sheet, video 1:56 to 2:02

**Fahlo:** a blue sheet with these sections:
- "Hide inactive animals on globe" toggle.
- Measuring units, Metric or Imperial.
- "My Map Skins": Satellite, Classic and Fahlo thumbnails.
- "Premium" skins (Savanna, Forest, Ocean, Tundra), each with a lock and an "Impact" label. They unlock through Impact levels.

**Wanderwild today:** a "Globe view" sheet with Satellite, Terrain and Flat segments and an auto-spin toggle.

**Target**
- The same sections as Fahlo.
- Free skins: Satellite, Classic (Mapbox outdoors) and Wanderwild (the current dark style).
- One premium skin per biome, unlocked when that biome reaches level 2.
- Premium skins use standard Mapbox styles until custom Mapbox Studio styles exist.
- Auto-spin stays as a fourth row.

### 3. Tracking screen, video 0:14 to 1:04 (the heart of the app)

**Fahlo**
- **Header:** "Tracking Nyx" with a back button and a bell.
- **Map:** the illustrated map shows the track as a coral line with dots. The animal's photo avatar sits at its latest point with a date pill such as "Jun 7". The start is labelled "Mar 2 · Origin".
- **Bottom sheet, collapsed:**
  - A photo avatar in a decorative ring, the name and a share button.
  - "You're Fahlo-er #9,323 of 9,323", which gives your rank among everyone following this animal.
  - Two tabs, Updates and About.
- **Bottom sheet, expanded to full height:** shows the active tab's content.
- **About tab, from top to bottom:**
  - Hero photo with a wave edge, then the name.
  - Four stats with icons: km since last location, total km, average km/h since last location, and average km/h since release.
  - "About Nyx" in a coral band, with a "Biggest Threat" card (icon and label).
  - "Nyx's Story" (a paragraph) and a "Track Another Animal" button.
  - Conservation status on the IUCN scale: EX, EW, CR, EN, VU, NT, LC, DD and NE, with the current one enlarged and labelled.
  - "How You're Helping": the partner's logo and description, and a "Visit Partner's Website" button.
  - "Things To Know", which explains how tags transmit and why gaps happen, plus a data disclaimer.
  - "Report A Problem" and "Unfollow Animal".
- **Updates tab:** a vertical dashed timeline with a dated node per entry, newest first.
  - The first entry is "The day you first met Nyx".
  - Other entries have a title, body text and a tilted photo card, sometimes with a video and a photo credit.
- **When a tracker stops:** a sheet says the tracker stopped sending signals and offers "Redeem your new animal".

**Wanderwild today:**
- Satellite 3D terrain, a 3D toggle, and a stat card at the top with photo, km, days and last seen.
- A bottom panel with a replay slider, a speed control and a milestone list.
- Tappable pins for start, milestones and last position.
- Species facts live on separate animal and species screens.

**Target**
- Fahlo's layout, built on a draggable bottom sheet.
- The header card shows "You're follower #N of M".
- The About and Updates tabs follow Fahlo's section order. The current animal profile folds into About, and its route redirects. The species guide stays, linked from a row in About.
- The track is drawn in the accent colour, with the avatar and date pill at the last point and an "Origin" label at the start.
- Replay and 3D become two small round map buttons. Milestone pins stay.
- **Updates** combine three sources:
  - "The day you first met {name}", from the adoption date.
  - Journey milestones, with optional photos.
  - Species fun facts released weekly from the adoption date, so the feed grows over time.
- The bell saves a notify preference for each animal. Push delivery is out of scope.
- The About tab shows the tracking-data attribution, which CC-BY requires.

### 4. Reveal, video 0:00 to 0:14

**Fahlo:**
1. A cream screen with a decorative medallion and a face-down card showing the logo. "Tap to reveal" sits below it.
2. Tapping flips the card to show the animal photo with a tier badge ("CORE").
3. Then "You're now tracking 🦈 Nyx" appears.
4. The app moves to the globe with a "Tap to Track" label on the animal, then opens the tracking screen.

**Wanderwild today:**
1. A "Your animal is out there…" loading state.
2. A "YOU ADOPTED" card.
3. Buttons for journey, collection and share.

**Target:** Fahlo's flow, with the rarity as the tier badge. The claim call starts while the card is still face down, so the flip waits on nothing.

### 5. Scan, video 4:04 to 4:14

**Fahlo:**
- A dark screen with a close button and the title "Scan your animal!".
- Instructions above a square viewfinder with corner marks.
- "Don't have one? Enter manual code" and "Shop the Fahlo store" at the bottom.

**Wanderwild today:** similar content in a different layout.

**Target:** Fahlo's layout.

### 6. Error screens, video 1:36 to 1:44

**Fahlo:** a full coral screen with a binoculars icon, a heading, the detail text and an OK button.

**Target:** the same pattern in Wanderwild's accent colour. It's used for failed claims and other blocking errors.

### 7. Impact tab, video 2:48 to 3:42

**Fahlo**
- **Overview:**
  - "Your Impact" title.
  - A circular mandala ring split into four biomes (Tundra, Savanna, Ocean and Forest) around an "Impact" button. Each segment fills with that biome's progress.
  - "Biome Progress" cards, one per biome. Each shows "Lvl 1 → Lvl 2", "Species 0 of 6", "Relics 0 of 6", a progress bar and a chest icon.
- **Biome page:** a themed header (Savanna orange, Ocean blue) and a Progress / Achievements switch.
  - **Progress:** a winding path of level nodes from 1 to 6. Tapping a node shows a reward card, such as "Level 2 Reward: A New Tracking Adventure", which is locked.
  - **Achievements, Animals row:** round species icons with "N Collected".
  - **Achievements, Relics grid:** two chains of three, Beginner → Explorer → Master and Tracker I → II → III, each showing "x of y".
  - **Achievements, partners:** a "Non Profit Partners" logo wall.
- **Relic card:**
  - Large round art, the title ("Shark Caretaker") and the rule ("Collect 1 Shark").
  - Either "Collected September 25, 2026" with a "Share Relic" button, or "0 Collected" with a "Shop" button.

**Wanderwild today:** nothing like it. The Me tab shows three impact numbers.

**Target:** all of the above, built on four Wanderwild biomes taken from the current roster of 14 species:

| Biome | Species |
|---|---|
| Ocean | Loggerhead sea turtle, Humpback whale |
| Savanna | African elephant, Galápagos giant tortoise |
| Forest | Gray wolf |
| Skies | Osprey, Turkey vulture, and the 7 gulls and waders |

Relic rules, per biome:

| Relic | Earned when |
|---|---|
| Beginner | 1 animal from this biome |
| Explorer | 3 animals from this biome |
| Master | 5 animals from this biome |
| Tracker I | Your animals in this biome have travelled 1,000 km |
| Tracker II | Your animals in this biome have travelled 10,000 km |
| Tracker III | Your animals in this biome have travelled 50,000 km |
| {Species} Caretaker | 1 animal of that species. These sit in the Animals row and don't count toward the 6. |

- **Level:** 1 plus the number of the six relics earned, capped at 6.
- **Rewards:** level 2 unlocks that biome's premium map skin. Higher levels show "More rewards coming soon".
- **Art:** biome headers and relic art start as theme colours with SVG glyphs. Illustrations come later.

### 8. Profile and settings, video 3:44 to 4:04

**Fahlo**
- **Header:** a dark header with the username, "Joined July 2026" and "2 Tracking", a scan icon and a gear.
- **Cards:** "Invite 5 friends to unlock The VIP Bracelet", a referral card with progress slots, and "Find a store near you", a store locator.
- **Settings, Account:** Edit Profile (name, email, phone, delete account), Tracking Settings (hide inactive animals), Notifications (one toggle per animal and one for product drops), Measuring Units and About Us.
- **Settings, Helpful Links:** Store Locator, Club, Contact Us, Rate Us, Brand Ambassador, Report A Bug, Terms, Privacy and Log Out.

**Wanderwild today:**
- An "Explorer" header and impact numbers.
- Links for My animals, My orders, Notifications, Shipping address and Help.
- A dev-only testing section.

**Target**
- Fahlo's header, with the display name, falling back to "Explorer".
- Fahlo's settings structure. Edit Profile has the name field only for now, because email sign-in doesn't exist yet.
- Per-animal notification toggles.
- "Units" and "Hide inactive" share the same stored preferences as Map settings.
- Links for Contact, Rate, Report a bug, Terms and Privacy. My orders stays.
- Log out only for linked accounts, as today.
- The dev testing section stays in dev builds.
- The referral card, the store-locator card, email sign-in and account deletion are all built (see "Decisions made" below).

### 9. Shop, video 2:08 to 2:40 and 4:16 to 4:30

**Fahlo**
- **Header:** a navy screen with "Shop" and a cart icon with a count badge.
- **Category pills:** Bracelets, Halloween Glow and Plush.
- **Hero banner:** "New: Wolf Tracking Plush".
- **Sections:** Seasonal, Classic Collection and Off Season, each with a short description.
- **Species banner cards:** a full-width photo with the species name, "N Colors", the product image laid over it, a collection tag ("S3: ILLUSIONS"), and an "Off Season" ribbon where it applies.

**Wanderwild today:** a cream list of product cards and a digital adoption card.

**Target**
- Fahlo's layout, using new product fields: collection, tagline, banner image and colour swatches.
- Category pills come from product type.
- The digital adoption stays web-only, per the spec's App Store rule.

### 10. Product page, video 2:26 to 2:46 and 4:24 to 4:42

**Fahlo**
- **Top:** an image carousel with dots, the product name ("The Journey Bracelet"), the variant name ("Sky Stone") and colour swatches.
- **Divider:** a wavy dashed line with "Each Bracelet Comes With a Real Sea Turtle To Track".
- **Steps:** illustrated steps joined by a dashed path, such as "Follow their journey on an interactive tracking map" and "Learn your turtle's name, size and get their picture".
- **How You're Helping:** the partner logo, the donation statement and the conservation status scale.
- **Accordions:** "Common Questions" and "Product Information".
- **Sticky bottom bar:** a quantity stepper, the total and "Add to cart".

**Wanderwild today:** an image, colour and quantity pickers, a total and a buy button.

**Target:** Fahlo's layout. "Add to cart" replaces direct buying.

### 11. Cart and checkout, video 4:26 to 5:04

**Fahlo**
- **Cart:**
  - "My Cart · N Items", with a quantity stepper and trash icon on each line.
  - A "You might also like" carousel with Add buttons.
  - A free-shipping bar reading "You're £15.05 away from free shipping!", which bursts into confetti once unlocked.
  - The subtotal and a Checkout button.
- **Checkout:** a hosted web checkout with express pay, Contact, Delivery and Payment sections, and a "Pick 2 more, get 1 free" upsell.

**Wanderwild today:**
- No cart. The product goes straight to checkout.
- Checkout shows a hard-coded €5 shipping line.
- The server charges a flat shipping fee.

**Target**
- A persisted cart.
- A server quote for subtotal, shipping and the free-shipping threshold, so the client never prices anything.
- Free shipping from €40, which is an assumption to confirm.
- The existing checkout and payment flow, fed from the cart.
- No upsell promotion in this pass.

---

## New data

| Table | Change | Used by |
|---|---|---|
| `animals` | `story text` | About, under "Story" |
| `journey_milestones` | `image_url text`, `credit text` | Updates |
| `conservation_partners` | `logo_url text` | About, Impact, Product |
| `adoptions` | `notify boolean default true`, which clients may update | Bell, Notifications settings |
| `species` | `biome text`, one of `ocean`, `savanna`, `forest` or `skies` | Impact, carousel label |
| `products` | `collection text`, `tagline text`, `banner_image text`, `swatches jsonb`, `faq jsonb` | Shop, Product |
| RPC `get_follower_rank(animal)` | Returns `{rank, total}` | Tracking header |
| RPC `unfollow_animal(adoption)` | Deletes your adoption and detaches the claim code | About |
| Edge Function `quote-cart` | Returns a priced cart, read-only | Cart, Checkout |

---

## Decisions made (2026-10-27)

The user chose to build these now:
1. **Referral programme.** Five friends who each claim an animal from a purchased keepsake unlock a free VIP Bracelet. It's delivered as a €0 order.
2. **Store locator.** A map, search and directions over a `stores` table. It ships empty until real retailers exist.
3. **Email sign-in.** A code by email. It links a guest account or signs in to an existing one. Account deletion comes with it.

## Still open

1. **Replacement animal when a tracker stops.** Most Wanderwild tracks are deliberately historical, so "inactive" would cover nearly every animal. This needs a rule first.
2. **Partner logos.** Each one needs that partner's permission. The `logo_url` column renders a logo as soon as one is set.
3. **Illustration art.** This covers biome headers, relic art, the reveal card back and the medallion.
4. **Free-shipping threshold.** €40 is assumed.
5. **Phone number in Edit profile.** This needs an SMS provider.

## Out of scope for this pass

- Push notification delivery.
- Video in Updates, since there's no licensed footage yet.
- Custom Mapbox Studio skins.
- Upsell promotions.
- Seasonal collections tied to dates.
- A brand ambassador page or club.
