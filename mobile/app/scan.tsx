import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { extractCode } from '@/api';
import { Icon } from '@/components/Icon';
import { colors, font } from '@/theme';

const FINDER = 240;

export default function Scan() {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const locked = useRef(false);
  const [error, setError] = useState<string | null>(null);

  function handleCode(raw: string) {
    if (locked.current) return;
    const code = extractCode(raw);
    if (!code) {
      setError('Could not read that code.');
      return;
    }
    locked.current = true;
    router.replace({ pathname: '/reveal', params: { code } });
  }

  const granted = permission?.granted;

  return (
    <View style={[styles.fill, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 20 }]}>
      <Pressable onPress={() => router.back()} style={styles.close} accessibilityLabel="Close">
        <Icon name="close" size={18} color={colors.onDark} />
      </Pressable>

      <View style={styles.center}>
        <Text style={styles.h1}>Scan your animal!</Text>
        <Text style={styles.sub}>Find the card that came with your keepsake and scan its QR code.</Text>

        <View style={styles.finder}>
          <View style={styles.camClip}>
            {granted ? (
              <CameraView
                style={StyleSheet.absoluteFill}
                barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                onBarcodeScanned={({ data }) => handleCode(data)}
              />
            ) : (
              <View style={styles.noCam}>
                <Button label="Enable camera" variant="sand" onPress={requestPermission} />
              </View>
            )}
          </View>
          <View style={[styles.corner, styles.tl]} />
          <View style={[styles.corner, styles.tr]} />
          <View style={[styles.corner, styles.bl]} />
          <View style={[styles.corner, styles.br]} />
        </View>
        {error ? <Text style={styles.err}>{error}</Text> : null}
      </View>

      <View style={styles.footer}>
        <Text style={styles.link} onPress={() => router.replace('/claim')}>
          Don't have one? <Text style={styles.linkStrong}>Enter code manually</Text>
        </Text>
        <Text style={styles.link} onPress={() => router.replace('/shop')}>
          <Text style={styles.linkStrong}>Shop the Wanderwild store</Text>
        </Text>
        {__DEV__ ? (
          // Testing shortcut — REMOVE BEFORE LAUNCH with the rest of the dev tools.
          // Tries every test code in turn (like Profile → Reveal), not one fixed
          // code that stays used up once any account has claimed it.
          <Text style={styles.sim} onPress={() => router.replace('/reveal?dev=1')}>
            Simulate a scan
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.night, paddingHorizontal: 24 },
  close: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,246,234,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { color: colors.onDark, fontSize: 16, fontFamily: font.extrabold },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  h1: { fontFamily: font.display, fontSize: 28, color: colors.onDark, textAlign: 'center' },
  sub: { fontFamily: font.semibold, fontSize: 15, lineHeight: 22, color: colors.onDarkSoft, textAlign: 'center', maxWidth: 300 },
  finder: { width: FINDER, height: FINDER, marginTop: 18 },
  camClip: { ...StyleSheet.absoluteFillObject, margin: 6, borderRadius: 18, overflow: 'hidden', backgroundColor: colors.night2 },
  noCam: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  corner: { position: 'absolute', width: 44, height: 44, borderColor: colors.gold },
  tl: { top: 0, left: 0, borderTopWidth: 5, borderLeftWidth: 5, borderTopLeftRadius: 18 },
  tr: { top: 0, right: 0, borderTopWidth: 5, borderRightWidth: 5, borderTopRightRadius: 18 },
  bl: { bottom: 0, left: 0, borderBottomWidth: 5, borderLeftWidth: 5, borderBottomLeftRadius: 18 },
  br: { bottom: 0, right: 0, borderBottomWidth: 5, borderRightWidth: 5, borderBottomRightRadius: 18 },
  err: { color: colors.terracotta, fontFamily: font.bold, fontSize: 13 },
  footer: { gap: 14, alignItems: 'center' },
  link: { fontFamily: font.semibold, fontSize: 14.5, color: colors.onDarkSoft, textAlign: 'center', paddingVertical: 4 },
  linkStrong: { fontFamily: font.black, color: colors.gold },
  sim: { fontFamily: font.bold, fontSize: 12.5, color: colors.onDarkFaint, paddingVertical: 4 },
});
