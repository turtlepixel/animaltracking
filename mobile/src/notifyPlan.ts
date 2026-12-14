import { DAY_MS, replayBadges, type ReplayBadgeId } from './replay';
import type { JourneyPoint } from './types';

// Which journey notices the phone should schedule: the replay's upcoming
// badges, for animals whose bell is on, at 5 pm local time, never more than
// two in any seven days. Everything is known in advance, so nothing has to
// come from a server.

export interface NotifyAnimal {
  animalId: string;
  name: string;
  notify: boolean;
  adoptedAt: number;
  points: JourneyPoint[];
}

export interface PlannedNotice {
  /** `<animalId>:<badge>` */
  id: string;
  at: number;
  title: string;
  body: string;
  /** Where tapping it goes. */
  url: string;
}

const HOUR = 17;
const PER_WEEK = 2;
const MAX = 20;

const TEXT: Record<ReplayBadgeId, (name: string) => { title: string; body: string }> = {
  week: (n) => ({ title: `One week with ${n}!`, body: `See how far ${n} has come since you met.` }),
  km100: (n) => ({ title: `${n} has travelled 100 km!`, body: 'Open the map to see the path so far.' }),
  km1000: (n) => ({ title: `${n} has travelled 1,000 km!`, body: `That's a real journey. See where ${n} is today.` }),
  complete: (n) => ({ title: `${n}'s journey is complete!`, body: 'Every stop of the real record is on the map now.' }),
};

/** 5 pm local on the day of `t` (the next day if `t` is already past 5 pm). */
function fivePm(t: number): number {
  const d = new Date(t);
  d.setHours(HOUR, 0, 0, 0);
  // Step the calendar day, not 24 hours, so a clock change can't shift it to 4 or 6 pm.
  if (d.getTime() < t) d.setDate(d.getDate() + 1);
  return d.getTime();
}

/** `shown`: times of notices already shown, so the two-a-week limit holds across re-plans. */
export function planNotifications(animals: NotifyAnimal[], now: number, shown: number[] = []): PlannedNotice[] {
  const candidates: PlannedNotice[] = [];
  for (const a of animals) {
    if (!a.notify) continue;
    for (const b of replayBadges(a.points, a.adoptedAt, now)) {
      if (b.at != null) continue;
      const at = fivePm(b.due);
      if (at <= now) continue;
      candidates.push({ id: `${a.animalId}:${b.id}`, at, url: `/journey/${a.animalId}`, ...TEXT[b.id](a.name) });
    }
  }
  candidates.sort((x, y) => x.at - y.at);

  const kept: PlannedNotice[] = [];
  for (const c of candidates) {
    if (kept.length >= MAX) break;
    const recent = [...shown, ...kept.map((k) => k.at)].filter((t) => Math.abs(c.at - t) < 7 * DAY_MS).length;
    if (recent < PER_WEEK) kept.push(c);
  }
  return kept;
}
