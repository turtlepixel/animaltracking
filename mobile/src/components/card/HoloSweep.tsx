import React from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { card } from '@/theme';

// One clock drives every holo card on screen, so a grid of legendaries costs
// a single animation. It starts on first use and runs on the native driver.
const clock = new Animated.Value(0);
let started = false;
function startClock() {
  if (started) return;
  started = true;
  AccessibilityInfo.isReduceMotionEnabled()
    .catch(() => false)
    .then((reduce) => {
      if (reduce) return clock.setValue(0.5);
      Animated.loop(
        Animated.sequence([
          Animated.timing(clock, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.delay(1400),
          Animated.timing(clock, { toValue: 0, duration: 0, useNativeDriver: true }),
        ]),
      ).start();
    });
}

/** A diagonal band of light sweeping across a legendary card's frame. */
export function HoloSweep({ width }: { width: number }) {
  startClock();
  const band = width * 0.55;
  const translateX = clock.interpolate({ inputRange: [0, 1], outputRange: [-band * 1.6, width + band * 0.6] });
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[styles.band, { width: band, transform: [{ translateX }, { rotate: '18deg' }] }]}>
        <LinearGradient
          colors={['rgba(255,255,255,0)', card.holo, 'rgba(255,255,255,0)']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  band: { position: 'absolute', top: '-30%', bottom: '-30%' },
});
