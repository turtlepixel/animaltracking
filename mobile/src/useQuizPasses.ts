import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { getMyQuizPasses } from './api';
import type { QuizPasses } from './learn';

const EMPTY: QuizPasses = { species: new Set(), topics: new Set() };

/** The quizzes you've passed, reloaded each time the screen comes into view (so a new sticker shows after the quiz closes). */
export function useQuizPasses(): { passes: QuizPasses; refresh: () => void } {
  const [passes, setPasses] = useState<QuizPasses>(EMPTY);
  const [tick, setTick] = useState(0);
  const refresh = useCallback(() => setTick((n) => n + 1), []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getMyQuizPasses().then((p) => active && setPasses(p));
      return () => {
        active = false;
      };
    }, [tick]),
  );

  return { passes, refresh };
}
