# Journey replay Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Your animal's real track replays from the day you collect it, at real speed, everywhere in the app, with a replay button, replay badges and phone-scheduled notifications.

**Architecture:** One pure module (`src/replay.ts`) turns a track, its milestones and the collect date into "today". A hook loads the tracks of your animals once and hands replays to every screen. Notifications are planned by a pure function and scheduled with `expo-notifications`.

**Tech Stack:** Expo SDK 54, TypeScript, jest (jest-expo), `@rnmapbox/maps`, `expo-notifications` (new, native).

**Spec:** `docs/superpowers/specs/2026-12-13-journey-replay-design.md`

## Global Constraints
- Nothing beyond today's position, path, distance or milestones reaches the screen for an animal you own. Total days may show.
- Animals you don't own keep the full recorded track.
- No database changes. Data through `api.ts`. Theme tokens, `Icon`, `Dialog`, `formatDistance`.
- No streaks, nothing that punishes missed days. At most two notifications a week, at 17:00 local.
- Before each commit: `cd mobile && npx tsc --noEmit && npx jest`.

## Review Focus
1. A track with fewer than two points, or an adoption date in the future: no crash, sensible "day 1".
2. A long silence in the track: no straight line drawn across it, "No signal" shown.
3. Spoiler milestones (Halfway, Furthest, Fastest, Last recorded) never visible before the journey completes, on any screen.
4. Notifications: an animal whose bell is off gets none; re-opening the app never doubles them; denied permission never shows an error.
5. Fast-forward never passes today.

---

### Task 1: `src/replay.ts` (pure)
**Produces:**
- `DAY_MS`, `GAP_MS = 3 * DAY_MS`
- `replayAt(points: JourneyPoint[], adoptedAt: number, now: number): Replay | null` with
  `Replay { day: number; totalDays: number; trackTime: number; position: {lat,lng}; path: JourneyPoint[]; km: number; silent: boolean; complete: boolean }`
  (null when no points; path ends at the interpolated position, or at the last point before a gap).
- `kmAt(points, adoptedAt, at): number`
- `SPOILER_MILESTONE = /^(fastest|halfway|furthest|last recorded)/i`; `visibleMilestones(milestones, replay)`: before completion, only non-spoiler ones with `t ≤ trackTime`; after, all.
- `replayDate(t, points, adoptedAt)`: `adoptedAt + (t − points[0].t)`.
- `replayBadges(points, adoptedAt, now)`: `{ id: 'week'|'km100'|'km1000'|'complete'; title; at: number | null }[]` (`at` = replay date when reached, null if not yet; km badges absent when the whole track is shorter).
- Tests: `src/__tests__/replay.test.ts`: day 1 at first point; interpolation midway; capped at the end (complete); inside a gap (silent, path stops at gap start); empty/one-point tracks; future adoption date clamps to day 1; spoiler milestones hidden then shown; badges reached on the right replay dates.

### Task 2: replays for your animals
- `impact.ts`: `computeBiomeProgress(adoptions, species, kmByAnimal?: Map<string, number>)`; km relics use `kmByAnimal.get(animalId) ?? total_km`. Test it.
- `src/useReplays.ts`: `useReplays(adoptions): { replays: Map<animalId, ReplayInfo>; loaded }`, loading `getJourney(id, 300)` once per animal (module cache), `ReplayInfo = { replay: Replay; points; milestones; adoptedAt }`.
- `useImpactProgress` uses it and passes `kmByAnimal`; returns `replays` too.

### Task 3: journey screen
- Owned (adoption present): map draws `replay.path` (no faint full line), animal at today; pins only `visibleMilestones`; "Replay trip" animates from tag day to today then stops; header strip "Day N of M · X km so far" and "Replaying her real journey, recorded in YYYY"; "No signal" note; "Since your last visit: X km" from a phone-stored last visit (`src/lastVisit.ts`, AsyncStorage, tested key logic).
- TrackingSheet chip and About tab distance/speed use so-far values when owned; Updates tab gets visible milestones only, with replay dates; replay badges listed.

### Task 4: the rest of the app
- Card front distance and card back route: so far (card page passes replay).
- Atlas: owned animals at today's replay position.
- Ranger "your journey": milestones on replay dates (visible only) plus replay badges as moments.
- Cards home: "Today" strip (animals with ≥ 1 km since last visit, or a badge reached since).

### Task 5: notifications
- `src/notifyPlan.ts` (pure, tested): `planNotifications(items, now): {id, at, title, body}[]`: upcoming replay badges for animals with the bell on, at 17:00 local of their date, max 2 per rolling 7 days, max 20 total.
- `src/notifications.ts`: permission request (once, after the first animal), cancel-and-replace scheduling, all failures silent; guarded with `requireOptionalNativeModule('ExpoPushTokenManager')`-style check so old dev builds skip it.
- Settings → Notifications copy updated.
- `expo-notifications` dependency + app.json plugin.

### Task 6: docs
CLAUDE.md: replay structure, new dev build needed for notifications.
