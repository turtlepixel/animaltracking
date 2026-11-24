import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Image, StyleSheet, View } from 'react-native';
import { WELCOME_LOOP, WELCOME_POSTER } from './assets';

// expo-video is native: on a dev build made before it was added the require
// fails, and the welcome screen simply keeps the still painting.
let V: typeof import('expo-video') | null = null;
try {
  V = require('expo-video');
} catch {
  V = null;
}

/**
 * The welcome screen's painted scene, gently animated: the still painting shows
 * at once, and the looping video (made from that same painting) fades in over
 * it once its first frame is drawn, so the screen never flashes blank. With
 * "reduce motion" on, or without the native video module, it stays still.
 */
export function WelcomeBackdrop() {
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
      <Image source={WELCOME_POSTER} style={StyleSheet.absoluteFill} resizeMode="cover" />
      {V && reduceMotion === false ? <LoopVideo video={V} /> : null}
    </View>
  );
}

function LoopVideo({ video }: { video: typeof import('expo-video') }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const player = video.useVideoPlayer(WELCOME_LOOP, (p) => {
    p.loop = true;
    p.muted = true;
    // Never pause the music someone is already listening to.
    p.audioMixingMode = 'mixWithOthers';
    p.play();
  });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity }]}>
      <video.VideoView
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
