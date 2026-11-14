import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { colors } from '@/theme';

const PALETTE = [colors.gold, colors.primary, colors.terracotta, colors.ocean, colors.goldDeep];

/** A one-shot burst of particles from the centre of its parent. */
export function Confetti({ count = 24, spread = 1, duration = 1200 }: { count?: number; spread?: number; duration?: number }) {
  const progress = useRef(new Animated.Value(0)).current;
  const particles = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const dist = (60 + Math.random() * 70) * spread;
        return {
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist - 30,
          color: PALETTE[i % PALETTE.length],
          size: 6 + Math.random() * 5,
          spin: `${Math.round(Math.random() * 540 - 270)}deg`,
        };
      }),
    [count, spread],
  );

  useEffect(() => {
    Animated.timing(progress, { toValue: 1, duration, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [progress, duration]);

  return (
    <View style={styles.wrap} pointerEvents="none">
      {particles.map((p, i) => (
        <Animated.View
          key={i}
          style={[
            styles.bit,
            {
              width: p.size,
              height: p.size * 0.6,
              backgroundColor: p.color,
              opacity: progress.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }),
              transform: [
                { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, p.dx] }) },
                // A little gravity: rise, then fall past the start point.
                { translateY: progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, p.dy, p.dy + 50] }) },
                { rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', p.spin] }) },
              ],
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  bit: { position: 'absolute', borderRadius: 2 },
});
