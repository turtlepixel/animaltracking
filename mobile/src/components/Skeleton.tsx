import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, type DimensionValue, type ViewStyle } from 'react-native';
import { colors, radius } from '@/theme';

/** A softly pulsing placeholder block shown while content loads. */
export function Skeleton({
  width = '100%',
  height,
  round = radius.md,
  dark,
  style,
}: {
  width?: DimensionValue;
  height: number;
  round?: number;
  dark?: boolean;
  style?: ViewStyle;
}) {
  const pulse = useRef(new Animated.Value(0.45)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.45, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return <Animated.View style={[{ width, height, borderRadius: round, opacity: pulse }, dark ? styles.dark : styles.light, style]} />;
}

/** Full-screen placeholder for a detail page: a hero block and a few text lines. */
export function DetailSkeleton({ dark }: { dark?: boolean }) {
  return (
    <View style={[styles.fill, { backgroundColor: dark ? colors.night : colors.cream }]}>
      <Skeleton height={280} round={0} dark={dark} />
      <View style={styles.body}>
        <Skeleton height={30} width="70%" dark={dark} />
        <Skeleton height={16} width="45%" dark={dark} />
        <Skeleton height={90} dark={dark} style={{ marginTop: 10 }} />
        <Skeleton height={90} dark={dark} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  body: { padding: 22, gap: 12 },
  light: { backgroundColor: colors.sandDim },
  dark: { backgroundColor: colors.night3 },
});
