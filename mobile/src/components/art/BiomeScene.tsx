import React from 'react';
import { Image, StyleSheet } from 'react-native';
import type { BiomeId } from '@/biomes';
import { SCENES } from './assets';

/** The habitat's painted scene, filling its parent like a cover photo. */
export function BiomeScene({ biome }: { biome: BiomeId }) {
  return <Image source={SCENES[biome]} style={StyleSheet.absoluteFill} resizeMode="cover" />;
}
