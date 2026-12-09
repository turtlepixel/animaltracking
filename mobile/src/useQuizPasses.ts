import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { getMyQuizPasses } from './api';
import type { QuizPasses } from './learn';

const EMPTY: QuizPasses = { species: new Set(), topics: new Set() };

/** The quizzes you've passed, reloaded each time the screen comes into view (so a new sticker shows after the quiz closes). */
export function useQuizPasses(): { passes: QuizPasses; loaded: boolean; refresh: () => void } {
  const [passes, setPasses] = useState<QuizPasses>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [tick, setTick] = useState(0);
  const refresh = useCallback(() => setTick((n) => n + 1), []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getMyQuizPasses().then((p) => {
        if (!active) return;
        setPasses(p);
        setLoaded(true);
      });
      return () => {
        active = false;
      };
    }, [tick]),
  );

  return { passes, loaded, refresh };
}
