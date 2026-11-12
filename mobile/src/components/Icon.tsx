import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '@/theme';

// One icon family for the whole app: 24-unit grid, 2-unit round strokes.
// Add new icons here rather than drawing one-off SVGs (or text glyphs) in screens.
export type IconName =
  | 'back'
  | 'close'
  | 'chevron'
  | 'play'
  | 'pause'
  | 'scan'
  | 'list'
  | 'layers'
  | 'share'
  | 'bell'
  | 'bellOff'
  | 'settings'
  | 'lock'
  | 'trash'
  | 'cart'
  | 'plus'
  | 'minus'
  | 'help';

export function Icon({ name, size = 22, color = colors.ink }: { name: IconName; size?: number; color?: string }) {
  const stroke = { fill: 'none', stroke: color, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'back' ? <Path d="M15 5l-7 7 7 7" {...stroke} /> : null}
      {name === 'chevron' ? <Path d="M9 5l7 7-7 7" {...stroke} /> : null}
      {name === 'close' ? <Path d="M6 6l12 12M18 6L6 18" {...stroke} /> : null}
      {name === 'plus' ? <Path d="M12 5v14M5 12h14" {...stroke} /> : null}
      {name === 'minus' ? <Path d="M5 12h14" {...stroke} /> : null}
      {name === 'play' ? <Path d="M8 5.5v13l10.5-6.5z" {...stroke} fill={color} /> : null}
      {name === 'pause' ? <Path d="M8 5v14M16 5v14" {...stroke} strokeWidth={3} /> : null}
      {name === 'scan' ? (
        <Path d="M4 9V6a2 2 0 012-2h3M15 4h3a2 2 0 012 2v3M20 15v3a2 2 0 01-2 2h-3M9 20H6a2 2 0 01-2-2v-3M7.5 12h9" {...stroke} />
      ) : null}
      {name === 'list' ? (
        <>
          <Path d="M9 6h11M9 12h11M9 18h11" {...stroke} />
          <Circle cx={4.5} cy={6} r={1.3} fill={color} />
          <Circle cx={4.5} cy={12} r={1.3} fill={color} />
          <Circle cx={4.5} cy={18} r={1.3} fill={color} />
        </>
      ) : null}
      {name === 'layers' ? <Path d="M12 3l9 5-9 5-9-5zM3 12.5l9 5 9-5M3 17l9 5 9-5" {...stroke} /> : null}
      {name === 'share' ? <Path d="M12 3v12M7.5 7.5L12 3l4.5 4.5M6 11H5a1 1 0 00-1 1v8a1 1 0 001 1h14a1 1 0 001-1v-8a1 1 0 00-1-1h-1" {...stroke} /> : null}
      {name === 'bell' ? <Path d="M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4" {...stroke} fill={color} /> : null}
      {name === 'bellOff' ? <Path d="M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4M4 4l16 16" {...stroke} /> : null}
      {name === 'settings' ? (
        <>
          <Circle cx={12} cy={12} r={3} {...stroke} />
          <Path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" {...stroke} />
        </>
      ) : null}
      {name === 'lock' ? (
        <>
          <Rect x={5} y={11} width={14} height={10} rx={2.5} {...stroke} fill={color} />
          <Path d="M8 11V8a4 4 0 018 0v3" {...stroke} />
        </>
      ) : null}
      {name === 'trash' ? <Path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" {...stroke} /> : null}
      {name === 'cart' ? (
        <>
          <Path d="M2 3h3l2.6 12h11.2L21 7H6.2" {...stroke} />
          <Circle cx={9.5} cy={19.5} r={1.6} fill={color} />
          <Circle cx={17.5} cy={19.5} r={1.6} fill={color} />
        </>
      ) : null}
      {name === 'help' ? (
        <>
          <Path d="M9 9.5a3 3 0 115 2.2c-1 .8-2 1.3-2 2.8" {...stroke} />
          <Circle cx={12} cy={18} r={1.2} fill={color} />
        </>
      ) : null}
    </Svg>
  );
}
