import React from 'react';
import { useWindowDimensions, View } from 'react-native';
import { WELCOME_LOOP, WELCOME_POSTER } from './assets';
import { LoopingArt } from './LoopingArt';

/**
 * The welcome screen's painted scene, gently animated. The panel below covers
 * more of it on short phones, so it hangs from the turtle (62% down the 9:16
 * painting), which always sits just above the panel.
 */
export function WelcomeBackdrop() {
  const { width } = useWindowDimensions();
  const height = (width * 16) / 9;
  return (
    <View style={{ position: 'absolute', left: 0, width, height, bottom: 88 - height * 0.38 }}>
      <LoopingArt poster={WELCOME_POSTER} video={WELCOME_LOOP} />
    </View>
  );
}
