import AsyncStorage from '@react-native-async-storage/async-storage';

// The welcome screen is for first launch only. After any welcome action (or a
// first reveal) the app opens straight to the card collection.

export const ONBOARDED_KEY = 'wanderwild.onboarded.v1';

/** Installs from before this flag existed count as onboarded once they own animals. */
export function startRoute(s: { onboarded: boolean; hasAnimals: boolean }): 'welcome' | 'cards' {
  return s.onboarded || s.hasAnimals ? 'cards' : 'welcome';
}

export async function readOnboarded(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(ONBOARDED_KEY)) === '1';
  } catch {
    return false;
  }
}

export async function markOnboarded(): Promise<void> {
  await AsyncStorage.setItem(ONBOARDED_KEY, '1').catch(() => {});
}

/** After sign-out or account deletion a fresh guest sees the welcome again. */
export async function clearOnboarded(): Promise<void> {
  await AsyncStorage.removeItem(ONBOARDED_KEY).catch(() => {});
}
