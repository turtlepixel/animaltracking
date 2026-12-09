import { colors, habitat } from '@/theme';

export interface Tone {
  main: string;
  deep: string;
  tint: string;
  ink: string;
}

const ACCENTS: Record<string, Tone> = {
  coral: { main: colors.primary, deep: colors.primaryDark, tint: colors.primaryTint, ink: colors.primaryDark },
  gold: { main: colors.gold, deep: colors.goldDeep, tint: colors.goldTint, ink: colors.goldInk },
};

/** A topic's colour set: a habitat's, or the coral or gold accent. Unknown tones fall back to gold. */
export function toneColors(tone: string): Tone {
  if (tone in habitat) return habitat[tone as keyof typeof habitat];
  return ACCENTS[tone] ?? ACCENTS.gold;
}
