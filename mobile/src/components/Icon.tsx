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
  | 'help'
  | 'user'
  | 'mail'
  | 'ruler'
  | 'eye'
  | 'info'
  | 'pin'
  | 'gift'
  | 'star'
  | 'bug'
  | 'doc'
  | 'shield'
  | 'logout'
  | 'cards'
  | 'globe'
  | 'bag'
  | 'gem'
  | 'compass'
  | 'wave'
  | 'sun'
  | 'tree'
  | 'feather'
  | 'dot'
  | 'acacia'
  | 'pine'
  | 'bird'
  | 'starFill'
  | 'book'
  | 'route'
  | 'satellite'
  | 'calendar'
  | 'bulb'
  | 'signal'
  | 'crown'
  | 'leaf'
  | 'check'
  | 'search'
  | 'speaker'
  | 'camera'
  | 'more';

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
      {name === 'more' ? (
        <>
          <Circle cx={5.5} cy={12} r={1.8} fill={color} />
          <Circle cx={12} cy={12} r={1.8} fill={color} />
          <Circle cx={18.5} cy={12} r={1.8} fill={color} />
        </>
      ) : null}
      {name === 'camera' ? (
        <>
          <Path d="M4 8a2 2 0 012-2h2l1.5-2h5L16 6h2a2 2 0 012 2v9a2 2 0 01-2 2H6a2 2 0 01-2-2z" {...stroke} />
          <Circle cx={12} cy={12.5} r={3.5} {...stroke} />
        </>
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
      {name === 'share' ? (
        <Path d="M12 3v12M7.5 7.5L12 3l4.5 4.5M6 11H5a1 1 0 00-1 1v8a1 1 0 001 1h14a1 1 0 001-1v-8a1 1 0 00-1-1h-1" {...stroke} />
      ) : null}
      {name === 'bell' ? <Path d="M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4" {...stroke} fill={color} /> : null}
      {name === 'bellOff' ? <Path d="M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4M4 4l16 16" {...stroke} /> : null}
      {name === 'settings' ? (
        <>
          <Circle cx={12} cy={12} r={3} {...stroke} />
          <Path d="M10.2 5.1L10.4 2.5L13.6 2.5L13.8 5.1L15.6 5.9L17.5 4.2L19.8 6.5L18.1 8.4L18.9 10.2L21.5 10.4L21.5 13.6L18.9 13.8L18.1 15.6L19.8 17.5L17.5 19.8L15.6 18.1L13.8 18.9L13.6 21.5L10.4 21.5L10.2 18.9L8.4 18.1L6.5 19.8L4.2 17.5L5.9 15.6L5.1 13.8L2.5 13.6L2.5 10.4L5.1 10.2L5.9 8.4L4.2 6.5L6.5 4.2L8.4 5.9z" {...stroke} />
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
      {name === 'user' ? (
        <>
          <Circle cx={12} cy={8} r={4} {...stroke} />
          <Path d="M4 21a8 8 0 0116 0" {...stroke} />
        </>
      ) : null}
      {name === 'mail' ? (
        <>
          <Rect x={3} y={5} width={18} height={14} rx={2.5} {...stroke} />
          <Path d="M4 7l8 6 8-6" {...stroke} />
        </>
      ) : null}
      {name === 'ruler' ? <Path d="M3 16.5L16.5 3 21 7.5 7.5 21zM7 12.5l2 2M10 9.5l2 2M13 6.5l2 2" {...stroke} /> : null}
      {name === 'eye' ? (
        <>
          <Path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" {...stroke} />
          <Circle cx={12} cy={12} r={3} {...stroke} />
        </>
      ) : null}
      {name === 'info' ? (
        <>
          <Circle cx={12} cy={12} r={9} {...stroke} />
          <Path d="M12 11v6" {...stroke} />
          <Circle cx={12} cy={7.5} r={1.2} fill={color} />
        </>
      ) : null}
      {name === 'pin' ? (
        <>
          <Path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21z" {...stroke} />
          <Circle cx={12} cy={9.5} r={2.5} {...stroke} />
        </>
      ) : null}
      {name === 'gift' ? (
        <>
          <Rect x={3.5} y={8} width={17} height={4} rx={1} {...stroke} />
          <Path d="M5 12v8h14v-8M12 8v12M12 8c-1-3-5-4-5-1.5S12 8 12 8zM12 8c1-3 5-4 5-1.5S12 8 12 8z" {...stroke} />
        </>
      ) : null}
      {name === 'star' ? <Path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z" {...stroke} /> : null}
      {name === 'bug' ? (
        <>
          <Rect x={7} y={8} width={10} height={12} rx={5} {...stroke} />
          <Path d="M9 8a3 3 0 016 0M12 12v8M3 13h4M17 13h4M4 7l3 2.5M20 7l-3 2.5M4 19l3-2M20 19l-3-2" {...stroke} />
        </>
      ) : null}
      {name === 'doc' ? <Path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6" {...stroke} /> : null}
      {name === 'shield' ? <Path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6zM8.5 12l2.5 2.5 4.5-5" {...stroke} /> : null}
      {name === 'logout' ? <Path d="M14 4H6a2 2 0 00-2 2v12a2 2 0 002 2h8M10 12h11M17 8l4 4-4 4" {...stroke} /> : null}
      {name === 'cards' ? (
        <>
          <Rect x={8} y={3} width={12} height={16} rx={2} {...stroke} />
          <Path d="M5.5 6.5L4 7a1.6 1.6 0 00-1 2l3.4 10.4a1.6 1.6 0 002 1l2.6-.9" {...stroke} />
        </>
      ) : null}
      {name === 'globe' ? (
        <>
          <Circle cx={12} cy={12} r={9} {...stroke} />
          <Path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z" {...stroke} />
        </>
      ) : null}
      {name === 'bag' ? <Path d="M5 8h14l-1.3 12H6.3zM9 10V7a3 3 0 016 0v3" {...stroke} /> : null}
      {name === 'gem' ? <Path d="M7 4h10l4 5-9 11L3 9zM3 9h18M10 4l-2 5 4 11 4-11-2-5" {...stroke} /> : null}
      {name === 'compass' ? (
        <>
          <Circle cx={12} cy={12} r={9} {...stroke} />
          <Path d="M15.5 8.5l-2 5-5 2 2-5z" {...stroke} fill={color} />
        </>
      ) : null}
      {name === 'wave' ? <Path d="M2 9c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0M2 15c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0" {...stroke} /> : null}
      {name === 'sun' ? (
        <>
          <Circle cx={12} cy={12} r={4} {...stroke} />
          <Path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" {...stroke} />
        </>
      ) : null}
      {name === 'tree' ? <Path d="M12 2.5l6 8h-3.5l4.5 6H5l4.5-6H6zM12 16.5v5" {...stroke} /> : null}
      {name === 'dot' ? <Circle cx={12} cy={12} r={5} {...stroke} fill={color} /> : null}
      {name === 'feather' ? <Path d="M20 4c-6 0-12 4-13 11l-3 6M7 15h7c3-2 5-6 6-11M9.5 11h6" {...stroke} /> : null}
      {name === 'acacia' ? (
        <Path
          d="M3.5 9.5c2-2.5 5.5-3.5 8.5-3.5s6.5 1 8.5 3.5c-2.6.9-5.5 1.2-8.5 1.2S6.1 10.4 3.5 9.5zM12 10.7V20M12 15l-3.5-4.3M12 14l3.5-3.3M8 20h8"
          {...stroke}
        />
      ) : null}
      {name === 'pine' ? <Path d="M12 2.5l5 6.5h-3l4 5.5h-3.5L19 19H5l4.5-4.5H6L10 9H7zM12 19v2.5" {...stroke} /> : null}
      {name === 'bird' ? (
        <Path
          d="M2.5 8.5c3 0 5.5 1.5 7 4 .9-3.5 3.6-6.5 7.5-7.5-.6 1.6-.8 3-.5 4.5 1.6.2 3 .9 4.5 2-2.4.4-4.4 1.6-6 3.5-1.6 2-4 3-6.5 2.5L9.5 13c-1.8-1.6-4-3.2-7-4.5z"
          {...stroke}
        />
      ) : null}
      {name === 'starFill' ? (
        <Path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z" {...stroke} fill={color} />
      ) : null}
      {name === 'book' ? (
        <Path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5c-3.5-.5-6.5 0-8.5 1.5zM12 6.5v13" {...stroke} />
      ) : null}
      {name === 'route' ? (
        <>
          <Path
            d="M6 20s-3.5-3.1-3.5-5.8a3.5 3.5 0 017 0C9.5 16.9 6 20 6 20zM18 11s-3.5-3.1-3.5-5.8a3.5 3.5 0 017 0C21.5 7.9 18 11 18 11z"
            {...stroke}
          />
          <Path d="M9.5 19.5c3 0 4.5-1 4.5-3s-2-3-2-5 1.5-2.5 2.5-3" {...stroke} strokeDasharray="1.5 2.5" />
        </>
      ) : null}
      {name === 'satellite' ? (
        <Path
          d="M9 4.5l3.5 3.5-4.5 4.5L4.5 9zM14.5 10l3.5 3.5-4.5 4.5-3.5-3.5zM9.5 11.5l3 3M17 3.5a4 4 0 013.5 3.5M15.5 6.5a1.6 1.6 0 012 2M7 15.5l-2 2M5 21h4"
          {...stroke}
        />
      ) : null}
      {name === 'calendar' ? (
        <>
          <Rect x={3.5} y={5} width={17} height={15.5} rx={3} {...stroke} />
          <Path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2" {...stroke} />
        </>
      ) : null}
      {name === 'bulb' ? (
        <Path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.6 10.8c.7.6 1.1 1.4 1.1 2.2h5c0-.8.4-1.6 1.1-2.2A6 6 0 0012 3z" {...stroke} />
      ) : null}
      {name === 'signal' ? (
        <>
          <Circle cx={12} cy={12} r={2} fill={color} />
          <Path d="M8.5 15.5a5 5 0 010-7M15.5 8.5a5 5 0 010 7M5.6 18.4a9 9 0 010-12.8M18.4 5.6a9 9 0 010 12.8" {...stroke} />
        </>
      ) : null}
      {name === 'search' ? (
        <>
          <Circle cx={10.5} cy={10.5} r={6.5} {...stroke} />
          <Path d="M15.5 15.5L21 21" {...stroke} />
        </>
      ) : null}
      {name === 'speaker' ? (
        <>
          <Path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" {...stroke} fill={color} />
          <Path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11" {...stroke} />
        </>
      ) : null}
      {name === 'check' ? <Path d="M5 12.5l4.5 4.5L19 7.5" {...stroke} strokeWidth={3.5} /> : null}
      {name === 'leaf' ? <Path d="M5 19c0-8 5-14 15-15 0 10-6 15-14 15zM5 19c3-4 6-7 10-9" {...stroke} /> : null}
      {name === 'crown' ? <Path d="M3.5 8l4 3.5L12 5l4.5 6.5 4-3.5-1.8 10H5.3zM5.5 21h13" {...stroke} /> : null}
    </Svg>
  );
}
