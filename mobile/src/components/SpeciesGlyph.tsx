import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { GLYPHS, type GlyphKey } from '@/speciesGlyph';

/** A species silhouette. `bg` is the colour behind it, used to carve details. */
export function SpeciesGlyph({ glyph, size, color, bg }: { glyph: GlyphKey; size: number; color: string; bg: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {GLYPHS[glyph].map((p, i) =>
        'w' in p && p.w ? (
          <Path key={i} d={p.d} fill="none" stroke={'cut' in p && p.cut ? bg : color} strokeWidth={p.w} strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <Path key={i} d={p.d} fill={color} />
        ),
      )}
    </Svg>
  );
}
