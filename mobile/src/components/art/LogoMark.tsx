import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors } from '@/theme';

/**
 * The Wanderwild mark: a winding animal track that ends in a paw print, inside
 * a coral disc. Draft brand art — replace with the final logo when there is one.
 */
export function LogoMark({ size = 40, disc = colors.primary, ink = colors.onDark }: { size?: number; disc?: string; ink?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Circle cx={32} cy={32} r={32} fill={disc} />
      {/* the journey: a dashed, winding track */}
      <Path d="M12 46c8 2 12-4 10-10s2-12 10-10 10 8 8 12" fill="none" stroke={ink} strokeWidth={3} strokeLinecap="round" strokeDasharray="1 6.5" />
      {/* paw print at the end of it */}
      <Path d="M44 34c-4 0-7 4-7 7 0 2 2 3 4 2.4 1-.3 2-.7 3-.7s2 .4 3 .7c2 .6 4-.4 4-2.4 0-3-3-7-7-7z" fill={ink} />
      <Circle cx={36.5} cy={31} r={2.4} fill={ink} />
      <Circle cx={41.5} cy={27.5} r={2.5} fill={ink} />
      <Circle cx={47} cy={27.5} r={2.5} fill={ink} />
      <Circle cx={51.5} cy={31} r={2.4} fill={ink} />
      {/* origin dot */}
      <Circle cx={12} cy={46} r={3} fill={ink} />
    </Svg>
  );
}
