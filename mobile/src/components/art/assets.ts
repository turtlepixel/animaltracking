import type { ImageSourcePropType } from 'react-native';
import type { BiomeId } from '@/biomes';

// Painted artwork bundled with the app (assets/art). Habitat scenes, relic
// badges (earned + greyed "locked" versions), and the reveal and welcome art.
export const SCENES: Record<BiomeId, ImageSourcePropType> = {
  ocean: require('../../../assets/art/scene-ocean.jpg'),
  savanna: require('../../../assets/art/scene-savanna.jpg'),
  forest: require('../../../assets/art/scene-forest.jpg'),
  skies: require('../../../assets/art/scene-skies.jpg'),
};

export const BADGES: Record<BiomeId, { earned: ImageSourcePropType; locked: ImageSourcePropType }> = {
  ocean: { earned: require('../../../assets/art/badge-ocean.png'), locked: require('../../../assets/art/badge-ocean-locked.png') },
  savanna: { earned: require('../../../assets/art/badge-savanna.png'), locked: require('../../../assets/art/badge-savanna-locked.png') },
  forest: { earned: require('../../../assets/art/badge-forest.png'), locked: require('../../../assets/art/badge-forest-locked.png') },
  skies: { earned: require('../../../assets/art/badge-skies.png'), locked: require('../../../assets/art/badge-skies-locked.png') },
};

export const REVEAL_RING: ImageSourcePropType = require('../../../assets/art/reveal-medallion.png');
export const CARD_BACK: ImageSourcePropType = require('../../../assets/art/reveal-card-back.jpg');
export const WELCOME_HERO: ImageSourcePropType = require('../../../assets/art/welcome-hero.jpg');
