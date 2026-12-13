import { NativeModules, TurboModuleRegistry } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';

// Camera mode: your card in your own room. The photo is taken with the
// camera, the card laid on top and the result shared from the phone's own
// share sheet. Nothing is uploaded or kept by the app.

export const START_SCALE = 1;
const MIN = 0.4;
const MAX = 2.5;

export function clampScale(s: number): number {
  'worklet';
  if (!Number.isFinite(s)) return START_SCALE;
  return Math.min(MAX, Math.max(MIN, s));
}

/** Snapshots need two native modules added with camera mode; older dev builds just hide the shutter. */
export function canSnapshot(): boolean {
  // view-shot registers as a TurboModule under the new architecture, a classic module otherwise.
  let viewShot: unknown = NativeModules.RNViewShot;
  try {
    viewShot = viewShot ?? TurboModuleRegistry.get('RNViewShot');
  } catch {
    // not registered
  }
  return !!viewShot && !!requireOptionalNativeModule('ExpoSharing');
}
