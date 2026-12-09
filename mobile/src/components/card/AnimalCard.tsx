import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import type { CardEntry } from '@/cardCatalog';
import type { JourneyPoint } from '@/types';
import { CardBack, type BackSection } from './CardBack';
import { CardFront, type CardSize, type MiniDetail } from './CardFront';
import { LockedCard } from './LockedCard';
import { CARD_RATIO } from './cardStyle';

interface Props {
  entry: CardEntry;
  size: CardSize;
  width: number;
  /** Mini only: travel stats (home) or the species name (set page) under the name. */
  detail?: MiniDetail;
  /** Full size only: show the back. Controlled by the parent. */
  flipped?: boolean;
  /** Full size only: the track drawn in the back's Route row. */
  route?: JourneyPoint[];
  /** Full size only: a row on the back was tapped. */
  onOpen?: (section: BackSection) => void;
  onRoute?: () => void;
  onPress?: () => void;
  /** You passed this species' quiz: the front shows the expert sticker. */
  expert?: boolean;
}

/**
 * One collectible card. Locked entries draw as an empty slot; owned ones show
 * the front, and at full size flip in 3D to the back. The faces swap at 90°
 * by opacity, as in the reveal, because Android ignores backfaceVisibility.
 */
export function AnimalCard({ entry, size, width, detail, flipped = false, route, onOpen, onRoute, onPress, expert = false }: Props) {
  const flip = useRef(new Animated.Value(flipped ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(flip, { toValue: flipped ? 1 : 0, duration: 520, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start();
  }, [flipped, flip]);

  const body = !entry.owned ? (
    <LockedCard entry={entry} width={width} />
  ) : size === 'mini' ? (
    <CardFront entry={entry} width={width} size="mini" detail={detail} expert={expert} />
  ) : (
    <View style={{ width, height: width * CARD_RATIO }}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            opacity: flip.interpolate({ inputRange: [0, 0.5, 0.501, 1], outputRange: [1, 1, 0, 0] }),
            transform: [{ perspective: 1000 }, { rotateY: flip.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }],
          },
        ]}
      >
        <CardFront entry={entry} width={width} size="full" expert={expert} />
      </Animated.View>
      <Animated.View
        pointerEvents={flipped ? 'box-none' : 'none'}
        style={[
          StyleSheet.absoluteFill,
          {
            opacity: flip.interpolate({ inputRange: [0, 0.5, 0.501, 1], outputRange: [0, 0, 1, 1] }),
            transform: [{ perspective: 1000 }, { rotateY: flip.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '360deg'] }) }],
          },
        ]}
      >
        <CardBack entry={entry} width={width} route={route} onOpen={onOpen} onRoute={onRoute} />
      </Animated.View>
    </View>
  );

  if (!onPress) return body;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => pressed && { transform: [{ scale: 0.98 }] }}
      accessibilityRole="button"
      accessibilityLabel={entry.owned ? `${entry.animal.name}, ${entry.animal.species?.common_name ?? ''}` : 'Locked card'}
    >
      {body}
    </Pressable>
  );
}
