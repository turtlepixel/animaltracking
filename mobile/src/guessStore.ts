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

async function save(d: GuessData) {
  await AsyncStorage.setItem(KEY, JSON.stringify(d)).catch(() => {});
}

export async function savePrediction(p: Prediction): Promise<void> {
  const d = await getGuessData();
  d.predictions[p.animalId] = p;
  await save(d);
}

/** Close an animal's prediction and record its stars; does nothing if it is already closed. */
export async function settlePrediction(animalId: string, stars: number): Promise<void> {
  const d = await getGuessData();
  if (!d.predictions[animalId]) return;
  delete d.predictions[animalId];
  d.results.push({ stars, at: Date.now() });
  await save(d);
}

export async function addResult(stars: number): Promise<void> {
  const d = await getGuessData();
  d.results.push({ stars, at: Date.now() });
  await save(d);
}
