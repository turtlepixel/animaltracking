import React from 'react';
import type { BiomeId } from '@/biomes';
import { SCENE_LOOPS } from './assets';
import { LoopingArt } from './LoopingArt';

/** The habitat's painted scene, gently animated, filling its parent like a cover photo. */
export function BiomeScene({ biome }: { biome: BiomeId }) {
  const { poster, video } = SCENE_LOOPS[biome];
  return <LoopingArt poster={poster} video={video} />;
}
