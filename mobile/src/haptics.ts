// Haptic feedback that never crashes: expo-haptics is native, so on a dev build
// made before it was added the require fails and every call is a no-op.
type Kind = 'light' | 'medium' | 'heavy' | 'success' | 'celebrate';

let H: typeof import('expo-haptics') | null = null;
try {
  H = require('expo-haptics');
} catch {
  H = null;
}

export function haptic(kind: Kind): void {
  if (!H) return;
  const h = H;
  try {
    switch (kind) {
      case 'light':
        h.impactAsync(h.ImpactFeedbackStyle.Light).catch(() => {});
        break;
      case 'medium':
        h.impactAsync(h.ImpactFeedbackStyle.Medium).catch(() => {});
        break;
      case 'heavy':
        h.impactAsync(h.ImpactFeedbackStyle.Heavy).catch(() => {});
        break;
      case 'success':
        h.notificationAsync(h.NotificationFeedbackType.Success).catch(() => {});
        break;
      case 'celebrate':
        // A double buzz for rare and legendary animals.
        h.notificationAsync(h.NotificationFeedbackType.Success).catch(() => {});
        setTimeout(() => h.impactAsync(h.ImpactFeedbackStyle.Heavy).catch(() => {}), 180);
        break;
    }
  } catch {
    // native module missing at call time
  }
}
