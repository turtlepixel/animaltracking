import AsyncStorage from '@react-native-async-storage/async-storage';
import type { GuessResult, Prediction } from './guess';

// "Where next?" progress, kept on the phone for now: open predictions (one per
// animal) and the stars of every finished guess.

const KEY = 'wanderwild.guess.v1';

export interface GuessData {
  predictions: Record<string, Prediction>;
  results: GuessResult[];
}

export async function getGuessData(): Promise<GuessData> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const d = raw ? JSON.parse(raw) : null;
    return { predictions: d?.predictions ?? {}, results: Array.isArray(d?.results) ? d.results : [] };
  } catch {
    return { predictions: {}, results: [] };
  }
}

// Writes run one at a time, so two quick taps can't both read the old state.
let queue: Promise<unknown> = Promise.resolve();
function serial<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
}

async function save(d: GuessData) {
  await AsyncStorage.setItem(KEY, JSON.stringify(d)).catch(() => {});
}

export function savePrediction(p: Prediction): Promise<void> {
  return serial(async () => {
    const d = await getGuessData();
    d.predictions[p.animalId] = p;
    await save(d);
  });
}

/** Close an animal's prediction and record its stars; does nothing if it is already closed. */
export function settlePrediction(animalId: string, stars: number): Promise<void> {
  return serial(async () => {
    const d = await getGuessData();
    if (!d.predictions[animalId]) return;
    delete d.predictions[animalId];
    d.results.push({ stars, at: Date.now() });
    await save(d);
  });
}

export function addResult(stars: number): Promise<void> {
  return serial(async () => {
    const d = await getGuessData();
    d.results.push({ stars, at: Date.now() });
    await save(d);
  });
}
