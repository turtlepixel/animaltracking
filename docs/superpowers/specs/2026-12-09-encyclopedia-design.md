# Wanderwild encyclopedia: learn, prove it, discover

Project 1 of 3. Achievements (2) and the card redesign (3, including removing
"Tracked by" from the back) get their own brainstorm after this one.

## Context
The user wants the app to double as an encyclopedia for kids, learned "in an
interactive way". Today each species has one reading page
(`mobile/app/species/[id].tsx`) reached from a card's Species notes, and the
database holds only 14 species (9 skies, 2 ocean, 2 savanna, 1 forest).

## What the user decided
- **The session:** learn about your own animal → prove it with a quiz and earn
  something → discover the next animal to collect.
- **Scope:** every collectable species plus about 10 topic pages. Not a broad
  animal encyclopedia.
- **Where:** inside Cards. No tab changes.
- **Audience:** family, written for about age 9, read-aloud on every card.
- **Locked animals:** all facts open to everyone. The quiz, the sticker and
  the real animal's journey need the keepsake.
- **Storage:** content in the database, written by a script with a dry run;
  quiz results saved to the account.

## Goals, non-goals, anti-goals
- **Goals:** a kid can retell 3 real things; learning improves their own
  card; curiosity leads to the next keepsake.
- **Non-goals:** animals that aren't collectable, video, leaderboards, chat,
  streaks or timers (the achievements project decides those).
- **Anti-goals:** facts behind a paywall; any fact without a source; a quiz
  that punishes a wrong answer; a babyish tone that puts off adults.

## Approaches considered
| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | Content and quiz results in the database | Fix content without a release, stickers survive reinstall; needs one migration |
| B | Content bundled in the app, progress on the phone | No backend, but every fix is a release and stickers are lost on reinstall |
| C | Database content, phone-only progress | Stickers still lost; achievements will need saved progress anyway |

## The design (my calls unless marked decided above)

### One animal's page: `app/species/[id].tsx`, rebuilt
```
(photo hero, back)
Species guide · Loggerhead sea turtle · [Ocean]
+-- Learn ------------------------------+
| Fact 2 of 5            (speaker)      |  swipe sideways, dots below
| "A turtle can't pull its head         |
|  into its shell."                     |
+---------------------------------------+
[ Take the turtle quiz ]     owned: 3 questions → "Turtle expert" sticker
                             not owned: "Collect a turtle to take the quiz"
Field notes                  the existing Red List scale, threats, range,
                             "How it's being protected" (kept, below)
Ocean neighbours             other species of this habitat, each opens its page
[ Follow Tortuga's journey ] owned   /   [ See the turtle keepsake ] not owned
```
- **Fact cards:** 5 per species, one idea each, a title and at most ~220
  characters, optional picture.
- **Read-aloud:** a speaker button on each card, using the phone's built-in
  voice (`expo-speech`). Nothing is recorded or sent. **This is a native
  module, so it needs one new dev build**; until then the button is hidden.
- **Quiz:** 3 questions, 3 choices each. A wrong answer shows that question's
  `hint` and the child retries **the same question** (no restart; the wrong
  choice is greyed out). A right answer shows the `explanation`, then the
  next question. Answering all 3 passes, with unlimited tries. Passing saves
  the sticker and plays a small celebration. (My call after review: a restart
  would punish mistakes, an anti-goal.)
- **Sticker:** cosmetic only. It shows as a small seal on your card front and
  on the species' tile. How stickers add up into achievements is project 2.

### Topic pages: new `app/topic/[id].tsx`
Hero picture, 4–6 fact cards (same component), a 3-question quiz open to
everyone, and "Animals in this story" linking to species pages.
Proposed topics (10):
1. The ocean  2. The savanna  3. The forest  4. The skies
5. Why animals migrate  6. How satellite tags work
7. What "endangered" means  8. Plastic in the sea
9. Losing a home (habitat loss)  10. How people protect animals

### Where you find it (inside Cards)
- **Habitat page `app/set/[id].tsx`:** a "Learn about the ocean" row of topic
  tiles on top. "Still to find" tiles open the species page (facts are open)
  instead of the locked card.
- **Cards home `app/(tabs)/cards.tsx`:** a "Big ideas" row with the general
  topics (5, 6, 7, 10).
- **Existing links** to `/species/:id` (card Species notes, About tab, Your
  impact) keep working and land on the new page.

### Data: migration `0017_encyclopedia.sql` (safe to re-run)
- `topics` (slug id, title, summary, biome nullable, hero image path, icon,
  tone, species_ids, position).
- `learn_cards` (species_id or topic_id, position, title, body, image path,
  source_name, source_url).
- `quiz_questions` (species_id or topic_id, position, question, choices,
  answer index, hint, explanation, source_name, source_url).
- `quiz_passes` (user, species_id or topic_id, passed_at; unique per user and
  subject). Readable by its owner only. Written through an RPC
  `record_quiz_pass` that checks you own that species; topic quizzes need only
  a signed-in or guest user.
- Content tables are public-read like `species`. Answers ship to the app:
  stickers are cosmetic, so there is nothing to protect. If achievements later
  attach a real reward to quizzes, answer checking moves to the server.
- Images are self-hosted in Storage, never hotlinked (existing rule).

### Pictures (decided by the user after review)
- **Species fact cards:** reuse the species' existing photo or card painting.
  No new art; a card without its own picture shows the species picture.
- **The four habitat topics:** the bundled painted scenes (`BiomeScene`).
- **The six general topics:** new paintings the user generates outside Claude
  Code. Six prompts are added to `docs/ASSET_PROMPTS.md` in the existing
  painted style, with an upload script modelled on
  `tools/photos/set-card-paintings.mjs`. **The feature ships before the art
  arrives:** a topic without a hero shows a coloured tile with its icon
  (`topics.icon`, an `Icon.tsx` name, and `topics.tone`, a habitat or accent
  colour key).

### Content: written by me, checked by the user
- Source files in `tools/content/encyclopedia/` (one JSON per species and
  topic), loaded by `write-encyclopedia.mjs`: dry run by default, `--write`
  saves to the live database (same pattern as `write-stories.mjs`).
- **Every fact card and question carries a source: `source_name` and
  `source_url`** (IUCN, the tracking study, a named reference), so each fact
  can be checked in the dry run. A validation test fails on a missing source
  name or URL, the wrong number of cards or choices, an answer index out of
  range, a missing hint or explanation, or a body over the length limit.
- **Sources on screen** (my call after review): nothing on the cards
  themselves. Each species and topic page ends with a small "Sources" list of
  the distinct source names, as plain text with no outbound links.
- I draft all 14 species and 10 topics; the user reads the dry run before
  anything is written.

### App code
- `mobile/src/api.ts`: `getLearnCards`, `getTopics`, `getTopic`,
  `getQuiz`, `getMyQuizPasses`, `recordQuizPass`. Screens never call supabase.
- Pure modules with jest tests: `src/quiz.ts` (answer, retry, pass) and
  `src/learn.ts` (card order, habitat neighbours, which topics a habitat
  shows).
- New components in `mobile/src/components/learn/`: `FactCards` (pager with
  dots and the speaker), `Quiz`, `TopicTile`, `ExpertSeal`. Reuse `Button`,
  `Chip`, `IucnScale`, `ProgressBar`, `FadeImage`, `Skeleton`, `RoundButton`,
  `SpeciesTile`, theme tokens, icons from `Icon.tsx`.
- Everything degrades gracefully before the migration lands: no cards means
  the page shows today's sections; no quiz means no quiz button.

### Privacy
The encyclopedia collects nothing new: a quiz pass is one row against the
existing user id. Because the app is now aimed at families with children, a
children's-privacy check (COPPA, GDPR parental consent) of sign-in, shop and
invites is added to CLAUDE.md's before-launch list. It does not block this
work.

## Left to the builder
Exact animation of the celebration, the pager implementation, card art
placement, and the wording of buttons within the tone above.

## After approval
1. Save this design to
   `docs/superpowers/specs/2026-12-09-encyclopedia-design.md` and commit it.
2. A reviewer reads it as a builder would; I may come back once with
   questions.
3. Write the implementation plan (writing-plans skill), then build.
4. Then brainstorm project 2 (achievements) and project 3 (card redesign).

## Verification
- `cd mobile && npx tsc --noEmit && npx jest` (new tests for `quiz.ts` and
  `learn.ts`); `cd tools/content && node --test` (content validation).
- `node write-encyclopedia.mjs` dry run prints every card and question for
  review before `--write`.
- On the phone, after the user applies `0017`:
  1. A habitat page shows its topic tiles; a "Still to find" animal opens its
     page with all 5 facts and no quiz.
  2. An owned animal's quiz can be passed, a wrong answer explains and
     retries, and the seal appears on the card.
  3. A topic page's quiz works for a guest.
  4. Neighbours and the keepsake button lead on to the next animal.
  5. The speaker reads a card aloud (after the new dev build).
