import React from 'react';
import Svg, { Circle, ClipPath, Defs, G, Path, Rect } from 'react-native-svg';
import { colors } from '@/theme';

// The Wanderwild mark: sun, land or sky, and water inside a round emblem.
// Two refined directions from the logo concepts; LOGO_VARIANT picks the one in use.
//   sunrise — a rising sun with rays between two peaks, over waves (concept 5)
//   peak    — a sun behind mountains, reflected in water (concept 4)
export type LogoVariant = 'sunrise' | 'peak';
export const LOGO_VARIANT: LogoVariant = 'sunrise';

const RAYS = [-72, -48, -24, 0, 24, 48, 72];

export function LogoMark({ size = 40, variant = LOGO_VARIANT }: { size?: number; variant?: LogoVariant }) {
  const id = `logo-clip-${variant}`;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <ClipPath id={id}>
          <Circle cx={50} cy={50} r={46} />
        </ClipPath>
      </Defs>
      <G clipPath={`url(#${id})`}>
        <Rect x={0} y={0} width={100} height={58} fill={colors.cream} />
        {variant === 'sunrise' ? (
          <>
            {RAYS.map((deg) => (
              <Path key={deg} d="M46 20 L54 20 L52 33 L48 33 Z" fill={colors.primary} transform={`rotate(${deg} 50 58)`} />
            ))}
            <Path d="M31 58 a19 19 0 0 1 38 0 z" fill={colors.gold} />
            <Path d="M39 58 a11 11 0 0 1 22 0 z" fill={colors.primary} />
            {/* snow-capped peaks either side of the sun */}
            <Path d="M-2 58 L20 34 L28 43 L36 36 L48 58 Z" fill={colors.night3} />
            <Path d="M20 34 L25 39.5 L21.5 38.5 L19 41 L16.5 38 Z" fill={colors.onDark} />
            <Path d="M54 58 L66 40 L74 47 L82 32 L102 58 Z" fill={colors.night3} />
            <Path d="M82 32 L87 39 L83.5 38 L81 40.5 L78.5 37.5 Z" fill={colors.onDark} />
            <Rect x={0} y={58} width={100} height={42} fill={colors.night2} />
            <Path d="M-4 69 q8 -6 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0" fill="none" stroke={colors.onDark} strokeWidth={5} strokeLinecap="round" />
            <Path d="M-4 83 q8 -6 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0" fill="none" stroke={colors.gold} strokeWidth={5} strokeLinecap="round" />
          </>
        ) : (
          <>
            <Circle cx={36} cy={36} r={15} fill={colors.primary} />
            <Path d="M2 58 L27 33 L35 41 L50 21 L64 39 L71 32 L98 58 Z" fill={colors.night2} />
            <Path d="M50 21 L55.5 28.3 L51.5 27.2 L48.5 30.5 L45.6 26.9 Z" fill={colors.onDark} />
            <Rect x={0} y={58} width={100} height={42} fill={colors.gold} />
            <Path d="M2 58 L27 79 L35 72 L50 90 L64 74 L71 80 L98 58 Z" fill={colors.night2} opacity={0.85} />
            <Path d="M-2 66 h104 M-2 76 h104 M-2 86 h104" stroke={colors.gold} strokeWidth={3.2} />
          </>
        )}
      </G>
      <Circle cx={50} cy={50} r={46} fill="none" stroke={colors.night2} strokeWidth={4} />
    </Svg>
  );
}
