import type { ImageSourcePropType, ImageStyle } from 'react-native';
import type { BiomeId } from '@/biomes';

/**
 * Fills the parent with a bundled picture. Use this, not StyleSheet.absoluteFill:
 * React Native gives a require()d image its file's own pixel size, and
 * absoluteFill sets no width or height to override it, so only the picture's
 * top-left corner would show.
 */
export const fillArt: ImageStyle = { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' };

// Painted artwork bundled with the app (assets/art). Habitat scenes, relic
// badges (earned + greyed "locked" versions), and the reveal and welcome art.
export const SCENES: Record<BiomeId, ImageSourcePropType> = {
  ocean: require('../../../assets/art/scene-ocean.jpg'),
  savanna: require('../../../assets/art/scene-savanna.jpg'),
  forest: require('../../../assets/art/scene-forest.jpg'),
  skies: require('../../../assets/art/scene-skies.jpg'),
};

// The same scenes, gently animated (made in Higgsfield from the stills above and
// re-cut to loop seamlessly). Each poster is its loop's own first frame.
export const SCENE_LOOPS: Record<BiomeId, { poster: ImageSourcePropType; video: number }> = {
  ocean: { poster: require('../../../assets/art/scene-ocean-poster.jpg'), video: require('../../../assets/art/scene-ocean-loop.mp4') },
  savanna: { poster: require('../../../assets/art/scene-savanna-poster.jpg'), video: require('../../../assets/art/scene-savanna-loop.mp4') },
  forest: { poster: require('../../../assets/art/scene-forest-poster.jpg'), video: require('../../../assets/art/scene-forest-loop.mp4') },
  skies: { poster: require('../../../assets/art/scene-skies-poster.jpg'), video: require('../../../assets/art/scene-skies-loop.mp4') },
};

export const BADGES: Record<BiomeId, { earned: ImageSourcePropType; locked: ImageSourcePropType }> = {
  ocean: { earned: require('../../../assets/art/badge-ocean.png'), locked: require('../../../assets/art/badge-ocean-locked.png') },
  savanna: { earned: require('../../../assets/art/badge-savanna.png'), locked: require('../../../assets/art/badge-savanna-locked.png') },
  forest: { earned: require('../../../assets/art/badge-forest.png'), locked: require('../../../assets/art/badge-forest-locked.png') },
  skies: { earned: require('../../../assets/art/badge-skies.png'), locked: require('../../../assets/art/badge-skies-locked.png') },
};

export const REVEAL_RING: ImageSourcePropType = require('../../../assets/art/reveal-medallion.png');
export const CARD_BACK: ImageSourcePropType = require('../../../assets/art/reveal-card-back.jpg');
// The welcome loop was animated from welcome-hero.jpg (kept as its source art);
// the poster is the loop's own first frame, so the fade from still to video
// doesn't shift.
export const WELCOME_POSTER: ImageSourcePropType = require('../../../assets/art/welcome-poster.jpg');
export const WELCOME_LOOP: number = require('../../../assets/art/welcome-loop.mp4');
