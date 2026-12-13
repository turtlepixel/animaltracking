import AsyncStorage from '@react-native-async-storage/async-storage';

// Where each of your animals was in its replay the last time you looked, kept
// on the phone only, so the app can say "38 km since your last visit".

const KEY = 'wanderwild.lastVisit.v1';

export interface Visit {
  /** Replay distance so far at that visit. */
  km: number;
  /** epoch ms */
  at: number;
}

export type Visits = Record<string, Visit>;

/** Whole km travelled since the last visit, or null on a first visit or for less than 1 km. */
export function newSince(prev: Visit | undefined, km: number): number | null {
  if (!prev) return null;
  const d = Math.round(km - prev.km);
  return d >= 1 ? d : null;
}

export async function getLastVisits(): Promise<Visits> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const v = raw ? JSON.parse(raw) : {};
    return v && typeof v === 'object' ? (v as Visits) : {};
  } catch {
    return {};
  }
}

export async function markVisited(animalId: string, km: number): Promise<void> {
  const all = await getLastVisits();
  all[animalId] = { km, at: Date.now() };
  await AsyncStorage.setItem(KEY, JSON.stringify(all)).catch(() => {});
}
