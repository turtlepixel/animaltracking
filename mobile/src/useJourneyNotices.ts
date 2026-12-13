import { useEffect } from 'react';
import { Dialog } from './dialog';
import { alreadyAsked, canNotify, markAsked, requestPermission, schedule } from './notifications';
import { planNotifications } from './notifyPlan';
import type { ReplayInfo } from './useReplays';

/**
 * Keeps the phone's journey notices in step with your animals: asks once
 * (after your first animal, in words a grown-up can judge) and re-plans the
 * schedule whenever your animals or their bells change.
 */
export function useJourneyNotices(replays: Map<string, ReplayInfo>, names: Map<string, string>) {
  const key = [...replays.values()].map((r) => `${r.animalId}:${r.notify ? 1 : 0}`).join(',');

  useEffect(() => {
    if (!key || !canNotify()) return;
    let cancelled = false;
    const plan = () =>
      planNotifications(
        [...replays.values()].map((r) => ({
          animalId: r.animalId,
          name: names.get(r.animalId) ?? 'Your animal',
          notify: r.notify,
          adoptedAt: r.adoptedAt,
          points: r.journey.points,
        })),
        Date.now(),
      );

    alreadyAsked().then((asked) => {
      if (cancelled) return;
      if (asked) {
        schedule(plan());
        return;
      }
      Dialog.alert(
        'Journey alerts?',
        'We can let you know when your animal reaches a milestone on its journey: at most two a week, at 5 pm. A grown-up can switch them off any time in Settings.',
        [
          { text: 'Not now', style: 'cancel', onPress: () => void markAsked() },
          {
            text: 'Yes please',
            onPress: () =>
              void requestPermission().then((ok) => {
                if (ok) return schedule(plan());
              }),
          },
        ],
      );
    });
    return () => {
      cancelled = true;
    };
    // `key` captures the animals and their bells; names only change wording.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
