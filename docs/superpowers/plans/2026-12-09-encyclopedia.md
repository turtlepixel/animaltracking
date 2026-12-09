# Wanderwild Encyclopedia Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every species page teaches with swipeable fact cards, a retry-friendly quiz that earns an "expert" seal, and neighbours to discover; about ten topic pages sit inside Cards.

**Architecture:** Content (topics, fact cards, quiz questions) lives in new public-read Supabase tables, written by a dry-run-first script from JSON files in `tools/content/encyclopedia/`. Quiz passes are rows per user, written only through an RPC that checks ownership. The app reads through `mobile/src/api.ts`; quiz and layout logic live in pure tested modules; screens stay thin.

**Tech Stack:** Expo SDK 54, expo-router, TypeScript, Supabase (Postgres + RLS), jest (`mobile`), `node --test` (`tools/content`), `expo-speech` for read-aloud.

**Spec:** `docs/superpowers/specs/2026-12-09-encyclopedia-design.md` (read it first; this plan argues from it).

## Global Constraints

- Read `CLAUDE.md` before starting. Its conventions bind every task.
- Screens never call supabase: all data access goes through `mobile/src/api.ts`.
- Colours and fonts only from `mobile/src/theme.ts`; icons only from `mobile/src/components/Icon.tsx`; photos via `FadeImage`; loading via `Skeleton`; pop-ups via `Dialog.alert`. Bundled images never use `StyleSheet.absoluteFill` (use `fillArt`).
- Chunky style: darker bottom edge on pressable surfaces, radius 20–30, Fredoka (`font.display`/`font.title`) titles, Nunito body, sentence case.
- No helpers exported from route files; shared logic goes in `mobile/src/*.ts` with tests in `mobile/src/__tests__/`.
- Format every touched app file: `npx prettier --write --single-quote --print-width 150 <file>`.
- Before each app commit: `cd mobile && npx tsc --noEmit && npx jest`.
- The hosted database is live; there is no staging. Scripts are dry-run by default and write only with `--write`. **The user applies migrations and approves content before `--write`.** Never print or ask for the service key.
- Images are self-hosted in the `animal-photos` bucket and stored as full public URLs (the form `species.card_painting` holds). Never hotlink.
- Every screen degrades gracefully before migration `0017` is applied: no cards → today's sections; no quiz → no quiz button; no topics → no topic rows.
- Content rules (spec): written for about age 9; fact body at most 220 characters; 5 cards per species, 4–6 per topic; exactly 3 questions with exactly 3 choices each; every card and question has `source_name` and `source_url`; no fact without a source; nothing invented.
- Facts are open to everyone. The species quiz, its seal and the journey need ownership. Topic quizzes are open to any user, including guests.
- A wrong answer retries the same question with its `hint`; it never restarts the quiz.
- Sources never appear on cards; each page ends with a plain-text "Sources" list, no outbound links.
- Commit messages: what changed and why, wrapped ~72 chars, ending with the `Co-Authored-By` line this session's instructions give.

## Review Focus

1. **Migration not applied or the network fails:** every new API read returns an empty result instead of throwing, and the species page, set page and Cards home look as they do today. (Test in Task 5.)
2. **Content edited by hand in the database is malformed** (answer index out of range, fewer than two choices, missing hint): that question is dropped; a quiz with no usable question shows no quiz button; nothing crashes. (Test in Task 4.)
3. **The pass cannot be saved** (offline, RPC error) after the child answered everything: they are told it wasn't saved and can retry saving without redoing the quiz. (Manual check in Task 7.)
4. **`record_quiz_pass` called twice, or for a species the caller doesn't own:** the second call changes nothing; the non-owner call is refused with `not_owner`. (SQL check in Task 1.)
5. **Read-aloud keeps talking** after the child swipes to the next card, opens the quiz or leaves the page: speech stops on every one of those. (Manual check in Task 6.)

---

## File Structure

| File | Responsibility |
|---|---|
| `supabase/migrations/0017_encyclopedia.sql` | Tables, RLS, `record_quiz_pass` |
| `tools/content/encyclopedia.mjs` | Validate one content file; turn it into rows |
| `tools/content/write-encyclopedia.mjs` | Dry run / `--write` loader |
| `tools/content/encyclopedia/species/<slug>.json`, `topics/<slug>.json` | The content itself |
| `mobile/src/quiz.ts` | Quiz state machine |
| `mobile/src/learn.ts` | Types, row mapping, habitat topics, neighbours, sources, quiz access |
| `mobile/src/speech.ts` | Read-aloud wrapper that is safe without the native module |
| `mobile/src/useQuizPasses.ts` | Hook: the user's passes, refreshed on focus |
| `mobile/src/components/learn/*` | `FactCards`, `QuizCard`, `TopicTile`, `ExpertSeal`, `SourcesList` |
| `mobile/app/species/[id].tsx` | Species page (rebuilt) |
| `mobile/app/topic/[id].tsx` | Topic page (new) |
| `mobile/app/quiz.tsx` | Quiz screen (new, modal) |
| `tools/photos/set-topic-art.mjs` | Upload topic paintings |

---

### Task 1: Migration 0017

**Files:**
- Create: `supabase/migrations/0017_encyclopedia.sql`

**Interfaces:**
- Produces (used by Tasks 2 and 5):
  - `topics(id text pk, title text, summary text, biome text null check in ('ocean','savanna','forest','skies'), hero_image text null, icon text, tone text, species_ids jsonb default '[]', position int)`
  - `learn_cards(id uuid pk, species_id uuid null → species, topic_id text null → topics on delete cascade, position int, title text, body text, image text null, source_name text, source_url text)` with `check ((species_id is null) <> (topic_id is null))` and unique `(species_id, position)`, `(topic_id, position)`.
  - `quiz_questions(id uuid pk, species_id, topic_id, position, question text, choices jsonb, answer_index int, hint text, explanation text, source_name text, source_url text)`, same check and uniques.
  - `quiz_passes(id uuid pk, user_id uuid → profiles on delete cascade, species_id uuid null, topic_id text null, passed_at timestamptz default now())`, same check, unique `(user_id, species_id)` and `(user_id, topic_id)`.
  - `record_quiz_pass(p_species_id uuid default null, p_topic_id text default null) returns void`.

- [ ] **Step 1: Write the migration.** Everything `if not exists` / `create or replace` / `drop policy if exists` then create, so it is safe to re-run. RLS on all four tables: the three content tables `for select using (true)` (as `species_readable` in `0001_init.sql`); `quiz_passes` owner-select only (`auth.uid() = user_id`), no insert policy. `record_quiz_pass` is `security definer`, `set search_path = public`: raises `not_authenticated` when `auth.uid()` is null; raises `bad_subject` unless exactly one argument is given; for a species raises `not_owner` unless an `adoptions` row joins `animals` with that `species_id` for the caller; inserts with `on conflict do nothing`. `grant execute ... to authenticated` (guests are authenticated anonymous users), revoke from `anon`/`public`.
- [ ] **Step 2: Add the header comment** in the style of `0016_card_paintings.sql`: what it adds, that the app works without it, safe to re-run.
- [ ] **Step 3: Hand the user the apply command and the checks** (the classifier blocks `db push`; the user runs it): `npx supabase db query --linked -f supabase/migrations/0017_encyclopedia.sql`. After they confirm, verify read-only: `npx supabase db query --linked --read-only "select count(*) from topics"` returns 0 rows without error. Review Focus 4 is checked on the phone in Task 7 (pass twice → one seal; an unowned species has no quiz button) and by reading the function body.
- [ ] **Step 4: Commit** the migration file.

### Task 2: Content format, validator and loader

**Files:**
- Create: `tools/content/encyclopedia.mjs`, `tools/content/encyclopedia.test.mjs`, `tools/content/write-encyclopedia.mjs`, `tools/content/encyclopedia/species/loggerhead-sea-turtle.json`

**Interfaces:**
- Content file shape (species): `{ "species": "<common_name exactly as in the species table>", "cards": [{ "title", "body", "source_name", "source_url" }], "quiz": [{ "question", "choices": [3 strings], "answer_index", "hint", "explanation", "source_name", "source_url" }] }`.
- Topic file: `{ "topic": { "id", "title", "summary", "biome": null | biome id, "icon", "tone", "species": [common names], "position" }, "cards": [...], "quiz": [...] }`.
- Produces: `validateContent(file: object): string[]` (empty = valid) and `LIMITS = { bodyMax: 220, speciesCards: 5, topicCardsMin: 4, topicCardsMax: 6, questions: 3, choices: 3 }`.

- [ ] **Step 1: Write the failing tests** in `encyclopedia.test.mjs` (`node:test`, `node:assert/strict`), one valid fixture mutated per case:

```js
test('a complete species file is valid', () => assert.deepEqual(validateContent(valid()), []));
test('a species needs exactly 5 cards', () => assert.match(validateContent(without(valid(), 'cards', 1)).join(), /5 cards/));
test('a body over 220 characters is rejected', ...);          // /220/
test('a card without source_url is rejected', ...);           // /source_url/
test('a source_url that is not https is rejected', ...);      // /https/
test('a quiz needs exactly 3 questions', ...);                // /3 questions/
test('a question needs exactly 3 choices', ...);              // /3 choices/
test('answer_index must point at a choice', ...);             // answer_index: 3 → /answer_index/
test('a question needs a hint and an explanation', ...);      // /hint/, /explanation/
test('two identical choices are rejected', ...);              // /duplicate/
test('a topic accepts 4 to 6 cards and rejects 3 and 7', ...);
test('a topic biome must be a habitat id or null', ...);      // biome: 'desert' → /biome/
test('a file that is neither species nor topic is rejected', ...);
```

- [ ] **Step 2: Run** `cd tools/content && node --test encyclopedia.test.mjs`. Expected: FAIL, `validateContent` not found.
- [ ] **Step 3: Implement `validateContent` and `LIMITS`** in `encyclopedia.mjs`. Every message names the card or question number.
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Write `write-encyclopedia.mjs`** on the pattern of `write-stories.mjs` (`serviceClient` from `env.mjs`, `--write` flag). It loads every JSON under `encyclopedia/`, exits non-zero listing every validation error, resolves species common names to ids (exits naming any that don't match), prints each subject with its cards and questions (the correct choice marked) and sources, and with `--write` replaces that subject's rows (delete then insert `learn_cards` and `quiz_questions` for the subject; upsert `topics`). It never touches `quiz_passes`. It ends with a count line and `Dry run — nothing written (pass --write).` when dry.
- [ ] **Step 6: Write the turtle file** as the worked example, researched and sourced (see Task 3 for the bar), and run the dry run to see it print.
- [ ] **Step 7: Commit.**

### Task 3: The content, 14 species and 10 topics

**Files:**
- Create: `tools/content/encyclopedia/species/*.json` (14, one per row of the `species` table; get names with a read-only query), `tools/content/encyclopedia/topics/*.json` (10), `tools/content/encyclopedia-content.test.mjs`

**Interfaces:**
- Consumes: the file shapes and `validateContent` from Task 2.
- Topics, with id, biome and position: `the-ocean` (ocean, 1), `plastic-in-the-sea` (ocean, 2), `the-savanna` (savanna, 1), `the-forest` (forest, 1), `losing-a-home` (forest, 2), `the-skies` (skies, 1), `why-animals-migrate` (null, 1), `how-satellite-tags-work` (null, 2), `what-endangered-means` (null, 3), `how-people-protect-animals` (null, 4). `icon` is an existing `IconName`; `tone` is `ocean | savanna | forest | skies | coral | gold`.

- [ ] **Step 1: Write the content test** `encyclopedia-content.test.mjs`: every file under `encyclopedia/` passes `validateContent`; there are exactly 14 species files and the 10 topic ids above; no two cards in one file share a title; every topic lists at least one species.
- [ ] **Step 2: Research and write the species files.** The bar: each fact is checked against the page at its `source_url` (IUCN Red List, a natural-history museum, a national wildlife agency, the tracking study, or an equally primary reference; not a content farm, not Wikipedia as the only source). One idea per card, short sentences, the wonder first. Quiz questions are answerable from that species' cards; the `hint` nudges without giving the answer; the `explanation` restates the fact. Three of the species (Lola, Kai, Luna's) are real species even though those seed animals are fabricated, so species facts are still valid. Where the existing `species.fun_facts` and `threats` are accurate, reuse them in kid-level words.
- [ ] **Step 3: Research and write the topic files** to the same bar. `how-satellite-tags-work` draws on `PROJECT_SPEC.md` §3 and the Movebank studies the app actually uses. `how-people-protect-animals` stays general and names no money figure (`PARTNER_PLEDGE` rule).
- [ ] **Step 4: Run** `cd tools/content && node --test`. Expected: PASS.
- [ ] **Step 5: Run the dry run and hand its output to the user to read.** Save it inside the repo as `tools/content/encyclopedia/REVIEW.md` (generated; commit it) so they can open it. **Stop here until the user approves the content.** Only then, and only after Task 1 is applied, run `node write-encyclopedia.mjs --write`.
- [ ] **Step 6: Commit** (content before the write; a second small commit if the user's review changes files).

### Task 4: Pure logic, `quiz.ts` and `learn.ts`

**Files:**
- Create: `mobile/src/quiz.ts`, `mobile/src/learn.ts`, `mobile/src/__tests__/quiz.test.ts`, `mobile/src/__tests__/learn.test.ts`

**Interfaces (produced, used by Tasks 5–9):**

```ts
// quiz.ts
export interface QuizQuestion { id: string; question: string; choices: string[]; answerIndex: number; hint: string; explanation: string; sourceName: string }
export interface QuizState { index: number; wrong: number[]; status: 'asking' | 'explaining' | 'passed' }
export function usableQuestions(questions: QuizQuestion[]): QuizQuestion[];
export function startQuiz(): QuizState;
export function answer(state: QuizState, questions: QuizQuestion[], choice: number): QuizState;
export function next(state: QuizState, questions: QuizQuestion[]): QuizState;

// learn.ts
export type Subject = { speciesId: string } | { topicId: string };
export interface LearnCard { id: string; title: string; body: string; image: string | null; sourceName: string }
export interface Topic { id: string; title: string; summary: string; biome: BiomeId | null; heroImage: string | null; icon: string; tone: string; speciesIds: string[]; position: number }
export interface QuizPasses { species: Set<string>; topics: Set<string> }
export function toLearnCard(row: Record<string, unknown>): LearnCard;
export function toQuizQuestion(row: Record<string, unknown>): QuizQuestion;
export function toTopic(row: Record<string, unknown>): Topic;
export function topicsForHabitat(topics: Topic[], biome: BiomeId): Topic[];
export function bigIdeas(topics: Topic[]): Topic[];
export function neighbours(all: Species[], current: Species): Species[];
export function sourceNames(cards: LearnCard[], questions: QuizQuestion[]): string[];
export type QuizAccess = 'none' | 'locked' | 'open' | 'passed';
export function quizAccess(o: { hasQuiz: boolean; owned: boolean; passed: boolean; needsOwnership: boolean }): QuizAccess;
```

- [ ] **Step 1: Write the failing quiz tests**, with a three-question fixture `qs` whose answers are 1, 0, 2:

```ts
test('a wrong answer stays on the question and remembers the choice', () => {
  const s = answer(startQuiz(), qs, 0);
  expect(s).toEqual({ index: 0, wrong: [0], status: 'asking' });
});
test('the same wrong choice twice is counted once', ...);            // wrong stays [0]
test('a right answer moves to explaining', ...);                      // status 'explaining', index 0
test('answering while explaining changes nothing', ...);
test('next moves on and clears the wrong choices', ...);              // { index: 1, wrong: [], status: 'asking' }
test('next after the last explanation passes', ...);                  // status 'passed'
test('next while still asking changes nothing', ...);
test('a choice outside the list changes nothing', ...);               // answer(s, qs, 7) and -1
test('usableQuestions drops a bad answer index, fewer than 2 choices, or a blank hint', ...);
test('an empty quiz never passes', () => expect(next(startQuiz(), []).status).toBe('asking'));
```

- [ ] **Step 2: Write the failing learn tests:**

```ts
test('toQuizQuestion maps snake_case and tolerates a missing choices array', ...);  // choices: [] 
test('toTopic defaults species_ids to [] and biome to null', ...);
test('topicsForHabitat returns that habitat only, by position', ...);
test('bigIdeas are the topics with no habitat, by position', ...);
test('neighbours share the habitat, exclude the species itself, sorted by name', ...);
test('a species with no habitat has no neighbours', ...);
test('sourceNames are distinct, first seen first, blanks dropped', ...);
test('quizAccess: no quiz → none; unowned species → locked; owned → open; passed → passed', ...);
test('quizAccess: a topic quiz is open without ownership', ...);     // needsOwnership: false
```

- [ ] **Step 3: Run** `cd mobile && npx jest src/__tests__/quiz.test.ts src/__tests__/learn.test.ts`. Expected: FAIL, modules not found.
- [ ] **Step 4: Implement both modules.** Pure, no React, no supabase imports.
- [ ] **Step 5: Run the tests, then `npx tsc --noEmit`.** Expected: PASS.
- [ ] **Step 6: Commit.**

### Task 5: API

**Files:**
- Modify: `mobile/src/api.ts`
- Create: `mobile/src/__tests__/api.learn.test.ts`, `mobile/src/useQuizPasses.ts`

**Interfaces:**
- Consumes: Task 4 types and mappers; Task 1 tables and RPC.
- Produces:

```ts
export async function getLearnCards(subject: Subject): Promise<LearnCard[]>;   // by position; [] on any error
export async function getQuiz(subject: Subject): Promise<QuizQuestion[]>;      // usableQuestions applied; [] on any error
export async function getTopics(): Promise<Topic[]>;                            // by position; [] on any error
export async function getTopic(id: string): Promise<Topic | null>;             // null on any error
export async function getMyQuizPasses(): Promise<QuizPasses>;                   // empty sets on any error
export async function recordQuizPass(subject: Subject): Promise<void>;          // rpc record_quiz_pass; throws on error
// useQuizPasses.ts
export function useQuizPasses(): { passes: QuizPasses; refresh: () => void };   // loads on focus (useFocusEffect)
```

- [ ] **Step 1: Write the failing tests** in `api.learn.test.ts`, mocking `@/supabase` with a chainable builder as `api.partner.test.ts` does:

```ts
test('getLearnCards returns [] when the table is missing', ...);      // builder resolves { data: null, error: { message: 'relation "learn_cards" does not exist' } }
test('getLearnCards filters by species_id for a species subject and topic_id for a topic', ...);
test('getQuiz drops a question with a bad answer_index', ...);
test('getTopics returns [] on error and getTopic returns null', ...);
test('getMyQuizPasses splits rows into species and topic sets', ...);
test('recordQuizPass sends p_species_id or p_topic_id, never both, and throws on error', ...);
```

- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement** the six functions next to `getAllSpecies`, and the hook.
- [ ] **Step 4: Run** `npx tsc --noEmit && npx jest`. Expected: PASS.
- [ ] **Step 5: Commit.**

### Task 6: Learn components and read-aloud

**Files:**
- Create: `mobile/src/speech.ts`, `mobile/src/components/learn/FactCards.tsx`, `QuizCard.tsx`, `TopicTile.tsx`, `ExpertSeal.tsx`, `SourcesList.tsx`
- Modify: `mobile/src/components/Icon.tsx` (add `speaker`), `mobile/package.json` (via `npx expo install expo-speech`)

**Interfaces:**
- Produces:

```ts
// speech.ts
export function canSpeak(): boolean;          // requireOptionalNativeModule('ExpoSpeech') != null
export function speak(text: string): void;    // stops anything already speaking first; no-op when !canSpeak()
export function stopSpeaking(): void;
// components/learn
FactCards({ cards: LearnCard[]; fallbackImage: string | null; tone: { main: string; deep: string; tint: string; ink: string } })
QuizCard({ question: QuizQuestion; number: number; total: number; state: QuizState; onAnswer(choice: number): void; onNext(): void })
TopicTile({ topic: Topic; passed: boolean; width: number; onPress(): void })
ExpertSeal({ size?: number })
SourcesList({ names: string[] })
```

- [ ] **Step 1: Install `expo-speech`** with `npx expo install expo-speech` in `mobile`. In `speech.ts`, `require('expo-speech')` lazily and only when `canSpeak()` is true, so a dev build made before this change neither crashes nor shows the button.
- [ ] **Step 2: Build `FactCards`:** a horizontal paging `ScrollView` of equal-height cards (height set from the tallest, so the page doesn't jump), "Fact 2 of 5" label, dots, the card's `image ?? fallbackImage` through `FadeImage`, Fredoka title, Nunito body at a comfortable size (17+). A speaker `RoundButton` (rendered only when `canSpeak()`) reads the title then the body; it shows as `active` while speaking. Speech stops when the page changes and on unmount.
- [ ] **Step 3: Build `QuizCard`:** the question, three chunky choice buttons. A choice in `state.wrong` is greyed and disabled; while `asking` with a wrong choice, the `hint` shows in a gold tint card; while `explaining`, the right choice turns green, the `explanation` shows and a `Button` reads "Next" (or "Finish" on the last). Haptics from `src/haptics.ts` on right and wrong.
- [ ] **Step 4: Build `TopicTile`** (hero image, or a `tone`-coloured tile with the topic's icon when `heroImage` is null; title; `ExpertSeal` in the corner when passed), **`ExpertSeal`** (gold disc, `starFill`, darker edge) and **`SourcesList`** (small muted "Sources" heading and names, plain text; renders nothing for an empty list).
- [ ] **Step 5: Run** `npx tsc --noEmit && npx jest`. Expected: PASS.
- [ ] **Step 6: Commit,** noting in the message that read-aloud needs a new dev build.

### Task 7: Quiz screen and the species page

**Files:**
- Create: `mobile/app/quiz.tsx`
- Modify: `mobile/app/species/[id].tsx`, `mobile/app/_layout.tsx` (register `quiz` as a modal, and `topic/[id]`)

**Interfaces:**
- Consumes: Tasks 4–6; `useCatalog()` from `src/useCatalog.ts` for ownership (a `CardEntry` with `owned` whose `animal.species_id` is this species; its `animal.id` is the journey target); `getAllSpecies`, `getProductForSpecies`.
- Produces: route `/quiz?species=<id>` or `/quiz?topic=<id>`.

- [ ] **Step 1: Build `app/quiz.tsx`.** Loads `getQuiz(subject)`; runs `startQuiz`/`answer`/`next`; a progress bar of 3; `stopSpeaking()` on mount. On `passed`: call `recordQuizPass`; while saving show the button loading; on success show the celebration (the seal scaling in, "You're a {name} expert") and "Done" → `router.back()`; **on failure show "We couldn't save your sticker" with "Try again" that retries only the save** (Review Focus 3). No quiz or load failure → `FullScreenError` with a back action. A `not_owner` error shows "Collect this animal to earn its sticker" and closes.
- [ ] **Step 2: Rebuild the species page** in the spec's order: hero and title block (unchanged) → `FactCards` (when there are cards; `fallbackImage` = `card_painting ?? hero_image`) → quiz block by `quizAccess` (`open`: "Take the {name} quiz"; `passed`: seal plus "Take it again"; `locked`: a tan note "Collect a {name} to take the quiz" ; `none`: nothing) → "Field notes" heading over today's sections (Lives in / Eats, Red List scale, range, threats, protection; drop the old "Did you know?" block only when fact cards exist) → "{Habitat} neighbours" row from `neighbours()` (round photos with names, each `router.push('/species/<id>')`) → `SourcesList` → the bottom button: owned → "Follow {animal name}'s journey" (`/journey/<animal id>`), else today's keepsake button.
- [ ] **Step 3: Run** `npx tsc --noEmit && npx jest`, format both files.
- [ ] **Step 4: Manual checks to hand the user** (after Task 3's write): an unowned species shows 5 facts and the locked note; an owned one passes the quiz; a wrong answer shows the hint and greys the choice; airplane mode at the last answer shows the save retry and "Try again" works once back online; passing twice leaves one seal.
- [ ] **Step 5: Commit.**

### Task 8: Topic page

**Files:**
- Create: `mobile/app/topic/[id].tsx`

**Interfaces:**
- Consumes: `getTopic`, `getLearnCards({ topicId })`, `getQuiz({ topicId })`, `useQuizPasses`, `getAllSpecies`, `BiomeScene`.

- [ ] **Step 1: Build the page:** hero = `heroImage` via `FadeImage`, else `BiomeScene` when the topic has a `biome`, else a `tone`-coloured band with the large icon; back `RoundButton`; body sliding over the hero with kicker "Big idea" (or the habitat name), title, summary; `FactCards`; quiz button (`quizAccess` with `needsOwnership: false`); "Animals in this story" row of the topic's species → `/species/<id>`; `SourcesList`. Unknown id or load failure → `FullScreenError`.
- [ ] **Step 2: Run** `npx tsc --noEmit && npx jest`, format.
- [ ] **Step 3: Commit.**

### Task 9: Entry points and seals

**Files:**
- Modify: `mobile/app/set/[id].tsx`, `mobile/app/(tabs)/cards.tsx`, `mobile/src/components/SpeciesTile.tsx`, `mobile/src/components/card/AnimalCard.tsx` and `CardFront.tsx`, `mobile/src/components/card/BackDrawers.tsx` (button label only)

**Interfaces:**
- Consumes: `getTopics`, `topicsForHabitat`, `bigIdeas`, `useQuizPasses`, `TopicTile`, `ExpertSeal`.
- Produces: `expert?: boolean` prop on `AnimalCard` (passed to `CardFront`) and on `SpeciesTile`.

- [ ] **Step 1: Set page:** above "Collected", a "Learn about the {habitat}" heading and a horizontal row of that habitat's `TopicTile`s (hidden when none). "Still to find" tiles now open `/species/<speciesId>`; "Collected" cards still open `/card/<id>`. Pass `expert` from `passes.species`.
- [ ] **Step 2: Cards home:** a "Big ideas" row of `bigIdeas(topics)` between the habitat rows and "Collected" (hidden when none). Pass `expert` to the collected cards.
- [ ] **Step 3: Seals:** `ExpertSeal` in a corner of the card front (both sizes; it must not cover the name plate or rarity) and of `SpeciesTile`.
- [ ] **Step 4:** The Species notes drawer button reads "Learn about the {name}".
- [ ] **Step 5: Run** `npx tsc --noEmit && npx jest`, format touched files.
- [ ] **Step 6: Commit.**

### Task 10: Topic art and docs

**Files:**
- Modify: `docs/ASSET_PROMPTS.md`, `CLAUDE.md`
- Create: `tools/photos/set-topic-art.mjs`

- [ ] **Step 1: Add "Batch F — topic paintings (6 images)"** to `docs/ASSET_PROMPTS.md` in the format and painted style of Batch D/E: one prompt each for `why-animals-migrate`, `how-satellite-tags-work`, `what-endangered-means`, `plastic-in-the-sea`, `losing-a-home`, `how-people-protect-animals`; landscape, no text in the image, file names `<topic-id>.jpg`.
- [ ] **Step 2: Write `set-topic-art.mjs`** on the pattern of `set-card-paintings.mjs`: `node set-topic-art.mjs <folder> [--write]`, dry run by default, uploads to `animal-photos` under `topics/`, sets `topics.hero_image` to the public URL, reports topics with no file.
- [ ] **Step 3: Update `CLAUDE.md`:** app structure (species page = facts, quiz, neighbours; `app/topic/[id].tsx`; `app/quiz.tsx`; topic rows on the set page and Cards home); backend list gains `0017`; a line that read-aloud (`expo-speech`) needs a dev build made after it was added; the content commands (`node write-encyclopedia.mjs`, then `--write`); before launch: a children's-privacy check (COPPA, GDPR parental consent) of sign-in, shop and invites.
- [ ] **Step 4: Commit.**

---

## Order and user steps

Tasks 1–2 first; Task 3 (content) can proceed alongside 4–9. The user has three steps: apply `0017` (Task 1), approve the content dry run (Task 3), and later generate Batch F art and make a new dev build for read-aloud. Nothing else waits on them: the app works without each.
