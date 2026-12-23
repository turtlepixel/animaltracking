import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Linking, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { RoundButton } from '@/components/RoundButton';
import { extractCode } from '@/api';
import { Icon } from '@/components/Icon';
import { colors, font } from '@/theme';

const FINDER = 264;
const INSET = 10;

/** Scan the QR card that came with a keepsake; it leads straight to the reveal. */
export default function Scan() {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const locked = useRef(false);
  const [error, setError] = useState<string | null>(null);

  function handleCode(raw: string) {
    if (locked.current) return;
    const code = extractCode(raw);
    if (!code) {
      setError("That QR code isn't a Wanderwild card.");
      return;
    }
    locked.current = true;
    router.replace({ pathname: '/reveal', params: { code } });
  }

  const granted = permission?.granted;
  // Once someone has said no, the system won't ask again: send them to Settings.
  const blocked = permission != null && !permission.granted && !permission.canAskAgain;

  return (
    <View style={[styles.fill, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 20 }]}>
      <RoundButton icon="close" accessibilityLabel="Close" onPress={() => router.back()} style={{ alignSelf: 'flex-start' }} />

      <View style={styles.center}>
        <Text style={styles.h1}>Scan your keepsake</Text>
        <Text style={styles.sub}>Find the card that came with it and point your camera at its QR code.</Text>

        <View style={styles.frame}>
          <View style={styles.camClip}>
            {granted ? (
              <>
                <CameraView style={StyleSheet.absoluteFill} barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={({ data }) => handleCode(data)} />
                <ScanLine />
              </>
            ) : (
              <View style={styles.noCam}>
                <View style={styles.noCamIcon}>
                  <Icon name="scan" size={30} color={colors.primary} />
                </View>
                <Text style={styles.noCamText}>{blocked ? 'Camera access is off for Wanderwild.' : 'Wanderwild needs your camera to scan the card.'}</Text>
                <Button
                  size="sm"
                  label={blocked ? 'Open settings' : 'Allow camera'}
                  onPress={() => (blocked ? Linking.openSettings().catch(() => {}) : requestPermission())}
                />
              </View>
            )}
          </View>
          <View style={[styles.corner, styles.tl]} />
          <View style={[styles.corner, styles.tr]} />
          <View style={[styles.corner, styles.bl]} />
          <View style={[styles.corner, styles.br]} />
        </View>

        {error ? <Chip tone="danger" icon="info" label={error} /> : granted ? <Text style={styles.hint}>Hold the code inside the frame</Text> : null}
      </View>

      <View style={styles.footer}>
        <Button label="Type the code instead" variant="secondary" onPress={() => router.replace('/claim')} />
        <Text style={styles.link} onPress={() => router.replace('/shop')} accessibilityRole="link">
          No keepsake yet? <Text style={styles.linkStrong}>Visit the shop</Text>
        </Text>
        {__DEV__ ? (
          // Testing shortcut — REMOVE BEFORE LAUNCH with the rest of the dev tools.
          // Tries every test code in turn (like Ranger → Reveal), not one fixed
          // code that stays used up once any account has claimed it.
          <Text style={styles.sim} onPress={() => router.replace('/reveal?dev=1')}>
            Simulate a scan
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/** A coral line sweeping down and up the viewfinder, so it's clear it's looking. Still when reduce motion is on. */
function ScanLine() {
  const y = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (!active) return;
        if (reduce) return y.setValue(0.5);
        loop = Animated.loop(
          Animated.sequence([
            Animated.timing(y, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
            Animated.timing(y, { toValue: 0, duration: 1600, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          ]),
        );
        loop.start();
      });
    return () => {
      active = false;
      loop?.stop();
    };
  }, [y]);
  const travel = FINDER - INSET * 2 - 40;
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.scanLine, { transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [20, 20 + travel] }) }] }]}
    />
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.night, paddingHorizontal: 18 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  h1: { fontFamily: font.display, fontSize: 32, color: colors.onDark, textAlign: 'center' },
  sub: { fontFamily: font.semibold, fontSize: 16, lineHeight: 23, color: colors.onDarkSoft, textAlign: 'center', maxWidth: 310 },
  // A cream frame like the trading cards, with coral corners on top.
  frame: { width: FINDER, height: FINDER, marginTop: 16, marginBottom: 4, borderRadius: 30, backgroundColor: colors.cream, padding: INSET },
  camClip: { flex: 1, borderRadius: 22, overflow: 'hidden', backgroundColor: colors.night2 },
  noCam: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 18, gap: 12 },
  noCamIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' },
  noCamText: { fontFamily: font.bold, fontSize: 14.5, lineHeight: 20, color: colors.onDark, textAlign: 'center' },
  scanLine: { position: 'absolute', left: 16, right: 16, top: 0, height: 4, borderRadius: 2, backgroundColor: colors.primary, opacity: 0.9 },
  corner: { position: 'absolute', width: 48, height: 48, borderColor: colors.primary },
  tl: { top: -4, left: -4, borderTopWidth: 6, borderLeftWidth: 6, borderTopLeftRadius: 30 },
  tr: { top: -4, right: -4, borderTopWidth: 6, borderRightWidth: 6, borderTopRightRadius: 30 },
  bl: { bottom: -4, left: -4, borderBottomWidth: 6, borderLeftWidth: 6, borderBottomLeftRadius: 30 },
  br: { bottom: -4, right: -4, borderBottomWidth: 6, borderRightWidth: 6, borderBottomRightRadius: 30 },
  hint: { fontFamily: font.title, fontSize: 15, color: colors.onDarkSoft },
  footer: { gap: 4 },
  link: { fontFamily: font.semibold, fontSize: 15, color: colors.onDarkSoft, textAlign: 'center', paddingVertical: 13 },
  linkStrong: { fontFamily: font.display, color: colors.gold },
  sim: { fontFamily: font.bold, fontSize: 13, color: colors.onDarkFaint, textAlign: 'center', paddingVertical: 4 },
});
