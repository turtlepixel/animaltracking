# Your animal travels day by day (journey replay)

Project 2, part 1 of 4. The user's project 2 is "achievements that are
interactive and playful, to keep families coming back". It splits into four
builds, designed one at a time: **1. journey replay (this)**, 2. "Where
next?" guessing game, 3. stat-battle cards (alongside the card redesign),
4. life-size animal through the camera (AR, last). Achievements are woven
into each build, not designed as a separate system.

## Why
Today nearly every reward comes from buying keepsakes: rank and habitat
relics count animals collected and the kilometres those animals travelled.
The tracks come from finished, published studies loaded once, so an
animal's kilometres never change after you collect it. Apart from one
species fact a week, there is nothing new to see between purchases. The user
wants a reason for a child (about 9, with family) to open the app on an
ordinary day.

## What the user decided
- **Real speed, from the tag day.** When you collect an animal, its real
  track starts replaying from the first tracked point, one day of track per
  real day. A year after you collect Tortuga, she is where she was a year
  after tagging.
- **A fast-forward button** that replays the trip **so far** as a quick
  animation on the map and **stops at today**. It never shows the future:
  the future is the answer to the "Where next?" game (build 2).
- **Notifications from the phone itself**, scheduled locally from the known
  replay. Nothing is sent from a server; no push address is stored.
- **Built in the app (approach A below).**

## Goals, non-goals, anti-goals
- **Goals:** something new on most days; a child can say where their animal
  is "today" and how far it has come; the distance badges grow as you
  follow; the honesty of the data is kept.
- **Non-goals:** live satellite data; the guessing game, stat battles and AR
  (builds 2–4); server push; streaks.
- **Anti-goals:**
  - pretending the replay is live (every "today" view says it is the
    real journey replayed);
  - showing any part of the track beyond today anywhere in the app;
  - inventing positions inside a long silence (no straight line across a
    gap: see CLAUDE.md "Track quality");
  - punishing a child for not opening the app (no streaks or "you missed a
    day");
  - more than two notifications a week.

## Approaches considered
| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | The app computes the replay from the collect date, the track and the saved milestones | Matches how relics and weekly facts already work; no migration; one tested pure module. Cards home fetches one short track per owned animal: fine for a family's handful, slower at ~30 |
| B | A database function returns "today" for all your animals in one call | Fast at any size, but needs a migration and splits the replay rules between SQL and the app |
| C | A script precomputes each animal's daily positions into a table | Fastest reads, but a lot of stored data and a re-run whenever a track changes |

Move to B only if Cards home is measurably slow for large collections.

## The design

### The replay clock (one pure module, my call: `src/replay.ts`)
- `trackTime = firstPointTime + (now − adoptedAt)`, capped at the last
  point. `adoptedAt` is the adoption's `adopted_at` (one per user and
  animal, so each family has its own clock).
- **Position today:** interpolate between the two points around
  `trackTime`.
- **No signal:** if `trackTime` falls inside a gap longer than a threshold
  between points (my call: 3 days), show the last known point with "No
  signal" and a short line on why tags go quiet. Never draw the gap as a
  line.
- **Path so far:** the points up to `trackTime`.
- **Distance so far:** the track distance up to `trackTime`
  (`km` of the latest milestone reached, or summed along the points).
- **Day N of the journey:** days since `adoptedAt` + 1.
- **Journey complete:** `trackTime` reached the last point.
- **Milestones reached:** a milestone (`journey_milestones`, which carries
  `day` since tagging and `km`) counts once `day ≤` the replay day; its
  date in the app becomes `adoptedAt + day` (the replay date, not the
  recorded date).

### Where it shows
- **Journey screen (`app/journey/[id].tsx`):** opens on today. The map
  draws the path so far and the animal at today's position. A header line:
  "Day 47 of her journey · 2,310 km so far". A line under the map: "Since
  your last visit: 38 km" (last visit stored on the phone). A "Replay trip"
  button animates the path from the tag day to today (a few seconds), then
  stops. A small note: "Replaying her real journey, recorded in 2019."
- **Updates tab (same screen):** milestones appear on their replay date,
  only once reached. Weekly facts unchanged.
- **Cards home:** a "Today" strip above the habitat rows, one line per
  owned animal with something new since the last visit ("Tortuga swam
  38 km since yesterday"). Hidden when nothing is new or you own none.
- **Card back Route row and card front distance:** path so far and
  distance so far, not the whole track.
- **Atlas globe:** each of your animals at today's replayed position.
- **Ranger "your journey":** milestones on their replay dates.

### Achievements in this build
- Distance relics (`impact.ts` km rules) count **distance so far**, so they
  grow while you follow. This can only change what a pre-launch tester sees
  (no real users yet).
- New moments in Ranger "your journey" and as relics in the habitat page's
  relic list (my call on exact placement):
  - First week together (day 8 reached);
  - 100 km together, 1,000 km together (per animal);
  - Journey complete (per animal).
- Rank thresholds stay as they are.

### Notifications (phone only)
- `expo-notifications` (native: one new dev build, which read-aloud needs
  anyway).
- After your animals load, schedule local notifications for the replay's
  own upcoming milestones (first week, 100 km, 1,000 km, journey complete). Re-schedule
  on each app open (cancel and replace this app's own scheduled ones).
- At most two a week across all animals; delivered at 17:00 local time.
- Ask for permission after the first animal is collected, with
  parent-facing wording; a switch in Settings → preferences turns them off.
- No server, no push token, nothing stored off the phone.

## Constraints
- CLAUDE.md conventions (theme tokens, Icon, FadeImage, Dialog, data
  through `api.ts`, units through `formatDistance`).
- No change to the database; pure logic in `src/` with jest tests.
- The future of a track never reaches the screen, including in props passed
  to child components.

## Decisions after the builder check (my calls; the user delegated them)
1. **Recorded milestones that give the future away stay hidden until the
   journey is complete.** For ingested animals the milestones are "Tagged",
   "Fastest stretch", "Halfway point", "Furthest from home" and "Last
   recorded position" (`tools/photos/gen-milestones.mjs`), and their places
   are coordinates. During the replay only "Tagged" shows. At "Journey
   complete" all of them appear as a recap. So: no "near Crete" line (the
   "since your last visit" line gives distance only) and no "crossed into a
   new country" moment. The replay makes its **own** milestones from
   distance and days, and those are what notifications announce.
2. **The new per-animal badges are keepsakes, like caretaker relics:** they
   do not count toward a habitat's level or unlock skins. The six habitat
   relics and rank thresholds are unchanged; only the km relics now count
   distance so far.
3. **Notifications follow the existing bell** (`adoptions.notify`, on the
   journey screen and Settings → Notifications). That screen's "later
   update" note becomes true. No new setting; nothing new stored off the
   phone.
4. **"The future" means where the animal goes and how far:** paths,
   positions, distances, average speeds and milestone stops beyond today.
   The total length of the journey in days is not a spoiler ("Day 47 of
   288"), so stories and day counts stay. For an animal you don't own (no
   adoption), screens keep showing the full recorded track as today.

## Left to the builder
The animation of "Replay trip", the exact wording of lines, the Today
strip's look, the gap threshold if 3 days proves wrong on real tracks, and
where on the habitat page the new relics sit.

## Verification
- jest for `replay.ts`: before the first point, mid-track interpolation,
  inside a gap, at the end, milestone reach dates, distance so far.
- On a phone with a test animal collected today and one backdated (dev
  reset + reveal): day 1 at the tag point; fast-forward stops at today;
  no future path anywhere; a scheduled notification appears at 17:00.
