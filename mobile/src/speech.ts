// Read-aloud that never crashes: expo-speech is native, so on a dev build made
// before it was added the module is missing, canSpeak() is false and the
// speaker button stays hidden. Nothing is recorded or sent anywhere.
import { requireOptionalNativeModule } from 'expo-modules-core';

type SpeechModule = typeof import('expo-speech');

let mod: SpeechModule | null | undefined;

function speech(): SpeechModule | null {
  if (mod !== undefined) return mod;
  try {
    mod = requireOptionalNativeModule('ExpoSpeech') ? (require('expo-speech') as SpeechModule) : null;
  } catch {
    mod = null;
  }
  return mod;
}

export function canSpeak(): boolean {
  return speech() !== null;
}

/** Reads the text aloud, stopping anything already being read. `onDone` runs when it finishes or is stopped. */
export function speak(text: string, onDone?: () => void): void {
  const s = speech();
  if (!s) return;
  try {
    s.stop();
    s.speak(text, { rate: 0.95, onDone, onStopped: onDone, onError: onDone });
  } catch {
    onDone?.();
  }
}

export function stopSpeaking(): void {
  try {
    speech()?.stop();
  } catch {
    // nothing to stop
  }
}
