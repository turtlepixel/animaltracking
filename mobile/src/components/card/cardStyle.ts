import type { CardSetId } from '@/cardCatalog';
import type { ChipTone } from '@/components/Chip';
import type { IconName } from '@/components/Icon';
import type { Rarity } from '@/rarity';
import { card, habitat } from '@/theme';

export interface SetStyle {
  label: string;
  /** Card border, habitat chip and progress fill. */
  main: string;
  /** The darker bottom edge under the border. */
  deep: string;
  /** Soft fills: locked slots, progress tracks. */
  tint: string;
  /** Dark shade that light text and small labels read on. */
  ink: string;
  icon: IconName;
  tone: ChipTone;
}

const style = (id: keyof typeof habitat, label: string, icon: IconName): SetStyle => ({
  label,
  main: habitat[id].main,
  deep: habitat[id].deep,
  tint: habitat[id].tint,
  ink: habitat[id].ink,
  icon,
  tone: id,
});

export const SET_STYLE: Record<CardSetId, SetStyle> = {
  ocean: style('ocean', 'Ocean', 'wave'),
  savanna: style('savanna', 'Savanna', 'acacia'),
  forest: style('forest', 'Forest', 'pine'),
  skies: style('skies', 'Skies', 'bird'),
  other: style('other', 'Wild', 'compass'),
};

export interface RarityStyle {
  label: string;
  /** The metallic inner frame and the corner medallion. */
  frame: string;
  shine: string;
  ink: string;
  /** Rare and legendary cards get a star next to the name. */
  starred: boolean;
}

export const RARITY_STYLE: Record<Rarity, RarityStyle> = {
  common: { label: 'Common', frame: card.frame.common, shine: card.frameShine.common, ink: card.frameInk.common, starred: false },
  rare: { label: 'Rare', frame: card.frame.rare, shine: card.frameShine.rare, ink: card.frameInk.rare, starred: true },
  legendary: { label: 'Legendary', frame: card.frame.legendary, shine: card.frameShine.legendary, ink: card.frameInk.legendary, starred: true },
};

/** The big card is 5:7, like a real trading card. */
export const CARD_RATIO = 7 / 5;
/** Grid cards are squarer so two fit side by side with room for their plate. */
export const MINI_RATIO = 1.18;
