import type { CardSetId } from '@/cardCatalog';
import type { IconName } from '@/components/Icon';
import type { Rarity } from '@/rarity';
import { biome, biomeDeep, card } from '@/theme';

export interface SetStyle {
  label: string;
  /** Outer card border. */
  border: string;
  /** Habitat emblem circle on the name plate. */
  emblem: string;
  icon: IconName;
}

export const SET_STYLE: Record<CardSetId, SetStyle> = {
  ocean: { label: 'Ocean', border: biomeDeep.ocean, emblem: biome.ocean, icon: 'wave' },
  savanna: { label: 'Savanna', border: biomeDeep.savanna, emblem: biome.savanna, icon: 'sun' },
  forest: { label: 'Forest', border: biomeDeep.forest, emblem: biome.forest, icon: 'tree' },
  skies: { label: 'Skies', border: biomeDeep.skies, emblem: biome.skies, icon: 'feather' },
  other: { label: 'Wild', border: card.otherBorder, emblem: card.otherBorder, icon: 'compass' },
};

export interface RarityStyle {
  label: string;
  frame: string;
  ink: string;
  icon: IconName;
}

export const RARITY_STYLE: Record<Rarity, RarityStyle> = {
  common: { label: 'Common', frame: card.frame.common, ink: card.frameInk.common, icon: 'dot' },
  rare: { label: 'Rare', frame: card.frame.rare, ink: card.frameInk.rare, icon: 'gem' },
  legendary: { label: 'Legendary', frame: card.frame.legendary, ink: card.frameInk.legendary, icon: 'star' },
};

/** Cards are 5:7, like a real trading card. */
export const CARD_RATIO = 7 / 5;
