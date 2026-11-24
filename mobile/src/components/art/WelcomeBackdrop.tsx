import React from 'react';
import { WELCOME_LOOP, WELCOME_POSTER } from './assets';
import { LoopingArt } from './LoopingArt';

/** The welcome screen's painted scene, gently animated. */
export function WelcomeBackdrop() {
  return <LoopingArt poster={WELCOME_POSTER} video={WELCOME_LOOP} />;
}
