# Wanderwild — image & video prompts (Higgsfield)

The Higgsfield free trial only runs from **Claude chat (claude.ai) or Cowork with
the Higgsfield connector on** — not from Claude Code. So: paste each batch below
into Claude chat, download what you like, save it into **`Downloads/wanderwild/`**
with the exact filename given, then tell Claude Code "assets are in" and it
cuts them out, sizes them, checks them and wires them into the app.

Tip: ask for 2 versions of each and keep the best one. Reject anything with
warped beads, extra limbs on a charm, text, or logos.

---

## Batch A — shop bracelet photos (7 images)

Concept images until a supplier is chosen (see CLAUDE.md before-launch list).
Paste as one message:

```text
Using Higgsfield with my unlimited trial, generate 7 product concept images with GPT Image 2.6, square 1:1, 2k. Same setup for all of them so they look like one set:

Setup: studio product photo of a stretch bracelet of 8 mm round natural stone beads lying flat in a relaxed oval, seen from slightly above (about 30 degrees), one small animal charm at the front centre. Plain warm cream background (#FDF1E1), soft diffused daylight from the upper left, gentle soft shadow under the bracelet, shallow depth of field, crisp bead texture, photorealistic e-commerce look. No logos, no text, no badges, no circles or shapes in the background, no hands, no props.

1. wolf: polished grey labradorite and black onyx beads with subtle blue flash; charm is a small antique-silver howling wolf head.
2. vip: warm golden tiger-eye beads with a few matte black onyx beads; charm is a small gold sun disc with rays.
3. tortoise: warm brown picture-jasper beads; charm is a small antique-bronze tortoise seen from above with a domed patterned shell.
4. elephant: matte black lava-stone beads with two small antique-silver spacer beads; charm is a small antique-silver elephant in side view with its trunk raised.
5. humpback: deep blue sodalite beads with white veins; charm is a small antique-silver whale tail (fluke).
6. osprey: white howlite beads with grey veining; charm is a small antique-silver bird of prey with outstretched wings.
7. vulture: dark red-brown jasper beads; charm is a small antique-bronze feather.
```

Save as: `wolf-bracelet.png`, `vip-bracelet.png`, `tortoise-bracelet.png`,
`elephant-bracelet.png`, `humpback-bracelet.png`, `osprey-bracelet.png`,
`vulture-bracelet.png` (jpg/webp is fine too — Claude converts).

---

## Batch B — moving habitat scenes (4 videos)

Brings the painted habitat art (Impact → habitat pages) to life, like the
welcome screen. One message **per scene**, attaching that scene's image from
`mobile/assets/art/`:

```text
Using Higgsfield with my unlimited trial: image-to-video with Seedance 2.5 in omni_reference mode. Use the attached image as BOTH the start_image and end_image (seamless loop). 16:9, 8 seconds, 1080p, generate_audio off.

Prompt: Gently animate this flat painted storybook illustration as a calm, seamless looping background. Locked-off static camera: no zoom, no pan, no camera movement. Keep the exact art style, colours, composition and framing; nothing new appears and nothing disappears. Subtle ambient motion only: <MOTION>. Slow, peaceful, dreamy motion. No text, no people, no added animals.
```

Replace `<MOTION>` with:

| Attach | Save video as | `<MOTION>` |
|---|---|---|
| `scene-ocean.jpg` | `scene-ocean.mp4` | the water surface ripples, light rays shimmer underwater, the sea animals glide slowly, small bubbles rise, clouds drift |
| `scene-savanna.jpg` | `scene-savanna.mp4` | the tall grass sways in a warm breeze, heat haze shimmers, acacia leaves stir, the animals move slowly, clouds drift |
| `scene-forest.jpg` | `scene-forest.mp4` | leaves and branches sway gently, soft sunbeams flicker through the canopy, mist drifts, a few leaves fall slowly |
| `scene-skies.jpg` | `scene-skies.mp4` | clouds drift slowly, birds glide and circle on the wind, the sun glows softly, distant water sparkles |

---

## Batch D — shop banners, one per animal (7 images)

The wide artwork behind each animal's card in the Shop tab (and the big "New"
banner at the top). Today those cards use the species photo, which crops badly
in a short wide card and doesn't match the painted look of the rest of the app.
Painted banners also need no photo credit.

Paste as **one** message, attaching the four habitat paintings
`scene-ocean.jpg`, `scene-savanna.jpg`, `scene-forest.jpg`, `scene-skies.jpg`
from `mobile/assets/art/` as the style reference:

```text
Using Higgsfield with my unlimited trial, generate 7 wide illustrations with GPT Image 2.6, 16:9, 2k, using the 4 attached paintings as the style reference for all of them, so the set looks like one family with those paintings.

Style (all 7): flat layered storybook painting exactly like the attached images: soft paper grain, smooth layered bands of colour, gentle light rays, warm palette (cream, sand, coral, gold) with deep navy for silhouettes and shadows. No outlines, no photorealism, no text, no logos, no frames, no people.

Composition (all 7, important): the animal is the clear hero, large, fully visible, placed just right of centre, facing left. Keep the whole animal inside the middle half of the image height (the picture is cropped into a thin wide strip). The left third is calm, simple background with no detail, for a title to sit on. Nothing important near the top or bottom edges.

1. turtle: a loggerhead sea turtle swimming underwater, sun rays from the surface, a few small fish, soft teal and blue water fading into the warm surface light.
2. wolf: a grey wolf standing on a snowy ridge in a pine forest at dawn, soft pink and gold sky, navy pine silhouettes.
3. tortoise: a Galápagos giant tortoise walking on a volcanic island with cactus trees and low scrub, golden evening light, the sea in the distance.
4. elephant: an African elephant walking across the savanna at sunset, acacia trees, warm coral and gold bands of sky.
5. humpback: a humpback whale breaching out of the ocean, big splash, wide sunset sky, a few seabirds.
6. osprey: an osprey in flight with wings spread over a calm lake, a fish in its talons, morning mist and soft hills.
7. vulture: a turkey vulture soaring with wings spread above red canyon cliffs, warm afternoon sky with long clouds.
```

Save as: `turtle-banner`, `wolf-banner`, `tortoise-banner`, `elephant-banner`,
`humpback-banner`, `osprey-banner`, `vulture-banner` (png, jpg or webp) into
`Downloads/wanderwild/`. Claude Code then sizes and compresses them, checks the
crop in both card shapes, and loads them with
`tools/photos/set-banners.mjs` (needs `supabase/.env`).

Reject any where the animal has extra legs, a warped face, or is cut off by
the edge, or where text appears.

---

## Batch E — card paintings for the Skies birds (7 images)

The front of every trading card has a landscape art window. The seven animals
with a shop banner (Batch D) already use it there. These seven bird species
have no painting yet, so their cards show the habitat scene with a silhouette
until these arrive.

Paste as **one** message, attaching the seven Batch D banners
(`tools/photos/assets/banners/*.jpg`) as the style reference:

```text
Using Higgsfield with my unlimited trial, generate 7 wide illustrations with GPT Image 2.6, 16:9, 2k, matching the style of the 7 attached paintings exactly, so they look like one set.

Style (all 7): flat layered storybook painting: soft paper grain, smooth layered bands of colour, gentle light rays, warm palette (cream, sand, coral, gold) with deep navy for silhouettes and shadows. No outlines, no photorealism, no text, no logos, no frames, no people.

Composition (all 7, important): the bird is the clear hero, large and fully visible, centred, with a little space around it on every side (these are cropped into a card window, so nothing important may touch the edges). Its real colours and markings must be accurate so a birdwatcher would recognise the species.

1. Eurasian curlew: wading at the edge of a misty mudflat at dawn, its long down-curved bill clearly visible.
2. Eurasian oystercatcher: standing on a rocky shore, black and white with a bright orange bill and pink legs, waves behind.
3. Eurasian spoonbill: wading in a shallow lagoon, all white with its flat spoon-shaped bill, reeds behind.
4. European herring gull: gliding over a harbour with fishing boats, grey back, white body, yellow bill with a red spot.
5. Lesser black-backed gull: in flight over the open sea, dark slate-grey back and wings, yellow legs.
6. Mediterranean gull: on a sunny coast, white wings and a jet-black hood, red bill.
7. Western marsh harrier: hunting low over a golden reed bed, wings raised in a shallow V.
```

Save as: `curlew-card`, `oystercatcher-card`, `spoonbill-card`,
`herring-gull-card`, `lesser-black-backed-gull-card`, `mediterranean-gull-card`
and `marsh-harrier-card` (png, jpg or webp). Claude Code then sizes them and
loads them with `tools/photos/set-card-paintings.mjs`. That needs migration
`0016_card_paintings.sql` applied first:
`npx supabase db query --linked -f supabase/migrations/0016_card_paintings.sql`.

---

## Batch F — topic paintings for the encyclopedia (6 images)

The encyclopedia's "Big ideas" and two habitat topics have no picture yet, so
their tiles show a coloured block with an icon until these arrive. The four
plain habitat topics (the ocean, savanna, forest, skies) already use the
habitat scenes, so they need nothing.

Paste as **one** message, attaching the seven Batch D banners
(`tools/photos/assets/banners/*.jpg`) as the style reference:

```text
Using Higgsfield with my unlimited trial, generate 6 wide illustrations with GPT Image 2.6, 16:9, 2k, matching the style of the 7 attached paintings exactly, so they look like one set.

Style (all 6): flat layered storybook painting: soft paper grain, smooth layered bands of colour, gentle light rays, warm palette (cream, sand, coral, gold) with deep navy for silhouettes and shadows. No outlines, no photorealism, no text, no letters or numbers, no logos, no frames. Friendly and hopeful for a family audience, never scary or sad.

Composition (all 6, important): one clear idea in the centre with space around it on every side (these are cropped into tiles and page headers, so nothing important may touch the edges).

1. Why animals migrate: a long dotted path arcing across a map-like landscape from cold northern hills to a warm southern coast, with a flock of birds and a whale following it.
2. How satellite tags work: a sea turtle swimming near the surface with a small tag on its shell, a satellite high in a starry sky above, a faint signal arc between them.
3. What endangered means: a gentle staircase of seven rounded steps from green to red, with a small sea turtle and an elephant standing together on a middle step.
4. Plastic in the sea: an underwater scene with a loggerhead turtle swimming past a drifting plastic bag that looks like a jellyfish, real jellyfish further away, sunlight from above.
5. Losing a home: a forest edge where half the trees have been cut to stumps and the other half stands tall, a wolf looking back from the standing forest.
6. How people protect animals: two rangers (seen from behind, small, no faces) planting young trees by a wetland where spoonbills wade, a rising sun.
```

Save as: `why-animals-migrate`, `how-satellite-tags-work`,
`what-endangered-means`, `plastic-in-the-sea`, `losing-a-home` and
`how-people-protect-animals` (jpg). Claude Code then sizes them and loads them
with `tools/photos/set-topic-art.mjs`, which needs migration
`0017_encyclopedia.sql` and the encyclopedia content loaded first.

---

## Batch C — promo video (later)

An app-store / social promo needs real screen recordings of the finished app
(globe, reveal, tracking), so do it after the next dev build. Claude Code will
write that brief then.

---

## Already done

- Welcome screen loop — `mobile/assets/art/welcome-loop.mp4`
- Turtle bracelet — `tools/photos/assets/products/turtle-bracelet.png`
