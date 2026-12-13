import type { Prediction } from './guess';
import { newSince, type Visits } from './lastVisit';
import { replayBadges } from './replay';
import { formatDistance, type Units } from './units';
import type { ReplayInfo } from './useReplays';

export interface TodayLine {
  animalId: string;
  text: string;
  /** Where tapping it goes. */
  href: string;
}

/**
 * Cards home's "Today" strip: one line per animal with news since your last
 * visit to its journey (a badge reached, else the distance travelled), or an
 * invitation for one you've never opened. At most three lines.
 */
export function todayLines(
  infos: ReplayInfo[],
  visits: Visits,
  names: Map<string, string>,
  units: Units,
  predictions: Record<string, Prediction> = {},
): TodayLine[] {
  const out: { line: TodayLine; at: number }[] = [];
  for (const info of infos) {
    const name = names.get(info.animalId) ?? 'Your animal';
    const visit = visits[info.animalId];
    const { replay } = info;
    const journey = `/journey/${info.animalId}`;
    const guess = predictions[info.animalId];
    if (guess && guess.dueT <= replay.trackTime) {
      out.push({ line: { animalId: info.animalId, text: `Your guess for ${name} is ready!`, href: `/predict/${info.animalId}` }, at: Infinity });
      continue;
    }
    if (!visit) {
      out.push({
        line: { animalId: info.animalId, text: `Day ${replay.day} of ${name}’s journey: see where ${name} is today`, href: journey },
        at: 0,
      });
      continue;
    }
    const now = info.adoptedAt + (replay.trackTime - info.journey.points[0].t);
    const badge = replayBadges(info.journey.points, info.adoptedAt, now)
      .filter((b) => b.at != null && b.at > visit.at)
      .pop();
    if (badge) {
      out.push({ line: { animalId: info.animalId, text: `${name}: ${badge.title}!`, href: journey }, at: badge.at! });
      continue;
    }
    const km = newSince(visit, replay.km);
    if (km)
      out.push({
        line: { animalId: info.animalId, text: `${name} travelled ${formatDistance(km, units)} since your last visit`, href: journey },
        at: replay.trackTime,
      });
  }
  return out
    .sort((a, b) => b.at - a.at)
    .slice(0, 3)
    .map((x) => x.line);
}
