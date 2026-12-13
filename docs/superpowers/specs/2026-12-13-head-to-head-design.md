# Head to head: a stat battle with real tag records (and the card back tidy-up)

Project 2, build 3 of 4, done together with the card back change from project 3.
The user picked "stat-battle cards" and delegated the decisions; all calls
below are mine.

## Card back
- "Tracked by" goes. In its place: **Battle stats** (icon crown), a drawer
  with the card's three stats and a "Play Head to head" button.
- Credit for the data is not lost: the study, its licence and the delay
  note stay on the tracking screen's About tab (`AboutTab.tsx`), which
  every card reaches through its Route row. The partner block stays on
  "Your impact".

## The game
- One player against the app. Your deck is your own cards (up to 5
  rounds); the app's are wild animals you don't own yet, so every game
  shows you new animals.
- Each round shows your card; you choose a stat; the wild card turns over;
  the higher number wins the round. On even rounds the wild card chooses
  (at random) so you also play the stats you didn't pick.
- Most rounds won wins the game. Draws are fine ("Too close to call!").

## Stats: real, from the tags, no spoilers
Only numbers measured from the tracks, never invented species figures:
1. **Distance so far**: km along the track.
2. **Furthest from start**: straight-line km from where it was tagged.
3. **Best day**: the most km in one day (days next to a silence are skipped,
   so a tag gap can't fake a record).

Your card plays at its replay day N (it gets stronger as you follow it,
nothing past today is shown). To be fair, the wild card plays at the same
day N of its own journey: "both animals after N days". A card on day 1 has
everything at 0; it draws, and the text says it has only just started.
Numbers are compared after rounding to whole km, as shown.

## Not now
No collection-wide leaderboard, no trading, no two-phone play; wins are not
stored yet (an achievement for them can come with account-saved progress).

## Build notes
Pure logic in `src/battle.ts` (stats, comparison, dealing) with jest tests;
screen `app/battle.tsx` (modal); entry from Cards home (next to Where next?)
and from the Battle stats drawer.
