# "Where next?": guess where a real animal goes

Project 2, build 2 of 4 (after the journey replay). The user chose this game
and delegated the design decisions ("you decide, I'll check later"); every
call below is mine unless marked.

## Why
A playful, repeatable thing to do besides reading and quizzes, built on the
one thing only Wanderwild has: real animal journeys. It teaches that
migration has direction and purpose, and it gives a reason to come back.

## Two ways to play
1. **Predict your own animal (on its journey screen).** "Where will Tortuga
   be in a week?" The child taps the map to drop a pin. The guess is saved
   with its due date (7 days later in the replay). Nothing about the future
   is shown. When the replay reaches that day, the journey screen and the
   Cards home Today strip say "Your guess is ready", and the result shows:
   the real week drawn in, the pin, the distance off and stars. One open
   prediction per animal at a time; none during the last week of a journey.
2. **Quick play (from Cards home).** Three instant rounds with animals you
   don't own. Each round picks a random moment on a recorded track, shows
   the two weeks before it, and asks where the animal is a week later. Tap,
   lock in, reveal at once. Animals you own are never used (their future is
   the replay's). Each reveal names the animal and its species, linking to
   its encyclopedia page.

## Scoring (fair for slow and fast animals)
- `moved` = distance from the start of the week to where it really was.
- `off` = distance from the pin to where it really was.
- `ratio = off / max(moved, 20 km)`. 3 stars ≤ 0.25, 2 ≤ 0.6, 1 ≤ 1.2,
  else 0 ("Good try! Real animals are full of surprises.").
- Distances are great-circle (haversine), shown through `formatDistance`.

## Achievements (phone only for now)
- Stars add up. Badges: "First guess", "Bullseye" (a 3-star guess), "Sharp
  eye" (25 stars), "Master tracker" (100 stars).
- Shown on a small "Where next?" card on Cards home with the star total,
  and as moments in Ranger "your journey".
- Saved on the phone (AsyncStorage). Moving them to the account is a later
  step once achievements need to survive a reinstall; no migration now.

## Rules
- Never show an owned animal's future: predictions reveal only once the
  replay has reached the due day.
- No timers, no penalties, no streaks. A wrong guess is never scolded.
- A round needs at least 21 days of track with no silence over 3 days in
  the shown fortnight or the guessed week; tracks without one are skipped.

## Build notes
- Pure logic in `src/guess.ts` (distance, scoring, picking a round,
  prediction state) and `src/guessStore.ts` (AsyncStorage), with jest tests.
- `app/play.tsx` (Quick play, modal) and `app/predict/[id].tsx` (make a
  prediction). Mapbox `MapView` `onPress` gives the tapped coordinate.
- Tracks come through `getJourney` (already in `api.ts`); the list of
  animals through `getCatalogAnimals`.
