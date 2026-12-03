import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import { fillArt } from './assets';

// expo-video is native: on a dev build made before it was added the require
// fails, and the art simply stays still.
let V: typeof import('expo-video') | null = null;
try {
  V = require('expo-video');
} catch {
  V = null;
}

interface Props {
  /** The loop's own first frame, shown at once and kept for reduce-motion. */
  poster: ImageSourcePropType;
  /** A silent, seamlessly looping clip (a bundled asset). */
  video: number;
}

/**
 * Painted artwork that gently moves, filling its parent like a cover photo.
 * The poster shows immediately; the looping video fades in over it once its
 * first frame is drawn, so nothing ever flashes blank or shifts. With
 * "reduce motion" on, or without the native video module, it stays still.
 */
export function LoopingArt({ poster, video }: Props) {
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((on) => active && setReduceMotion(on))
      .catch(() => active && setReduceMotion(false));
    return () => {
      active = false;
    };
  }, []);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Image source={poster} style={fillArt} resizeMode="cover" />
      {V && reduceMotion === false ? <LoopVideo lib={V} source={video} /> : null}
    </View>
  );
}

function LoopVideo({ lib, source }: { lib: typeof import('expo-video'); source: number }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const player = lib.useVideoPlayer(source, (p) => {
    p.loop = true;
    p.muted = true;
    // Never pause the music someone is already listening to.
    p.audioMixingMode = 'mixWithOthers';
    p.play();
  });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity }]}>
      <lib.VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
        allowsPictureInPicture={false}
        onFirstFrameRender={() => Animated.timing(opacity, { toValue: 1, duration: 600, useNativeDriver: true }).start()}
      />
    </Animated.View>
  );
}
