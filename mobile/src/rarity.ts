import { colors } from './theme';

export type Rarity = 'common' | 'rare' | 'legendary';

export interface RarityTier {
  label: string;
  bg: string;
  fg: string;
  ring: string;
  // Gradient variant (start,end) for cards; falls back to bg when null.
  gradient: [string, string] | null;
}

export const rarityTiers: Record<Rarity, RarityTier> = {
  common: {
    label: 'COMMON',
    bg: '#97A18B',
    fg: colors.ink,
    ring: 'rgba(151,161,139,0.9)',
    gradient: null,
  },
  rare: {
    label: 'RARE',
    bg: colors.goldDeep,
    fg: '#2E2107',
    ring: 'rgba(216,169,78,0.9)',
    gradient: ['#D8A94E', '#B27A26'],
  },
  legendary: {
    label: 'LEGENDARY',
    bg: '#2E8095',
    fg: '#FFFFFF',
    ring: 'rgba(46,128,149,0.9)',
    gradient: ['#2E8095', '#C2913A'],
  },
};

export const tierOf = (r?: Rarity | null): RarityTier => rarityTiers[r ?? 'common'];
