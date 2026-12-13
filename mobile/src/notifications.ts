import AsyncStorage from '@react-native-async-storage/async-storage';
import { requireOptionalNativeModule } from 'expo-modules-core';
import type { PlannedNotice } from './notifyPlan';

// Journey notices scheduled by the phone itself (see notifyPlan.ts). Nothing
// is sent from a server and no push address is stored. expo-notifications is
// native: dev builds made before it was added skip all of this quietly.

type NotificationsModule = typeof import('expo-notifications');

let mod: NotificationsModule | null | undefined;
function notifications(): NotificationsModule | null {
  if (mod !== undefined) return mod;
  try {
    mod = requireOptionalNativeModule('ExpoNotificationScheduler') ? (require('expo-notifications') as NotificationsModule) : null;
  } catch {
    mod = null;
  }
  return mod;
}

export function canNotify(): boolean {
  return notifications() != null;
}

const ASKED = 'wanderwild.notifyAsked.v1';

/** True once we've asked (yes or no), so the question comes up only once. */
export async function alreadyAsked(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(ASKED)) === '1';
  } catch {
    return true;
  }
}

/** Ask the system for permission (after our own question). Never throws. */
export async function requestPermission(): Promise<boolean> {
  await AsyncStorage.setItem(ASKED, '1').catch(() => {});
  const n = notifications();
  if (!n) return false;
  try {
    const { granted } = await n.requestPermissionsAsync();
    return granted;
  } catch {
    return false;
  }
}

export async function markAsked(): Promise<void> {
  await AsyncStorage.setItem(ASKED, '1').catch(() => {});
}

/** Replace this app's scheduled notices with `plan`. Does nothing without permission. Never throws. */
export async function schedule(plan: PlannedNotice[]): Promise<void> {
  const n = notifications();
  if (!n) return;
  try {
    const { granted } = await n.getPermissionsAsync();
    if (!granted) return;
    await n.cancelAllScheduledNotificationsAsync();
    for (const p of plan) {
      await n.scheduleNotificationAsync({
        identifier: p.id,
        content: { title: p.title, body: p.body, data: { url: p.url } },
        trigger: { type: n.SchedulableTriggerInputTypes.DATE, date: new Date(p.at) },
      });
    }
  } catch {
    // A failed schedule only means no heads-up this time.
  }
}

/** Open the right screen when a notice is tapped. Returns an unsubscribe function. */
export function onNoticeTapped(open: (url: string) => void): () => void {
  const n = notifications();
  if (!n) return () => {};
  const go = (r: { notification: { request: { content: { data?: Record<string, unknown> } } } } | null) => {
    const url = r?.notification.request.content.data?.url;
    if (typeof url === 'string' && url.startsWith('/')) open(url);
  };
  try {
    n.setNotificationHandler({
      handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
    });
    n.getLastNotificationResponseAsync()
      .then(go)
      .catch(() => {});
    const sub = n.addNotificationResponseReceivedListener(go);
    return () => sub.remove();
  } catch {
    return () => {};
  }
}
