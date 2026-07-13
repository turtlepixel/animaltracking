import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { extractCode } from '@/api';
import { colors, font } from '@/theme';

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
    <View style={styles.fill}>
      {granted ? (
        <CameraView
          style={StyleSheet.absoluteFill}
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={({ data }) => handleCode(data)}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.noCam]}>
          <Text style={styles.noCamText}>( live camera view )</Text>
        </View>
      )}

      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Pressable onPress={() => router.back()} style={styles.circleBtn}>
          <Text style={styles.circleBtnText}>✕</Text>
        </Pressable>
        <View style={styles.pill}>
          <Text style={styles.pillText}>Scan your code</Text>
        </View>
        <View style={styles.circleBtn} />
      </View>

      <View style={styles.center}>
        <View style={styles.frame}>
          <View style={[styles.corner, styles.tl]} />
          <View style={[styles.corner, styles.tr]} />
          <View style={[styles.corner, styles.bl]} />
          <View style={[styles.corner, styles.br]} />
        </View>
        <Text style={styles.hint}>Point at the QR code on your bracelet tag, card or label</Text>
        {error && <Text style={styles.err}>{error}</Text>}
      </View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}>
        {!granted && (
          <Button label="Enable camera" variant="sand" onPress={requestPermission} />
        )}
        <Button
          label="Enter code manually"
          variant="outline"
          onPress={() => router.replace('/claim')}
        />
        {/* Dev helper so the flow is testable without a printed code. */}
        <Text style={styles.sim} onPress={() => handleCode('WNDR8K4T')}>
          Simulate a scan
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.night },
  noCam: {
    backgroundColor: '#131F15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  noCamText: { fontFamily: 'monospace', fontSize: 11, color: '#4E6152' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: 'rgba(247,242,231,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleBtnText: { color: colors.onDark, fontSize: 16, fontFamily: font.extrabold },
  pill: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: 'rgba(247,242,231,0.14)',
  },
  pillText: { color: colors.onDark, fontFamily: font.extrabold, fontSize: 14 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 22 },
  frame: { width: 250, height: 250 },
  corner: { position: 'absolute', width: 44, height: 44, borderColor: colors.sand },
  tl: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 14 },
  tr: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 14 },
  bl: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 14 },
  br: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 14 },
  hint: {
    textAlign: 'center',
    color: '#C9D3BE',
    fontFamily: font.bold,
    fontSize: 14.5,
    maxWidth: 260,
    lineHeight: 22,
  },
  err: { color: colors.terracotta, fontFamily: font.bold, fontSize: 13 },
  footer: { paddingHorizontal: 28, gap: 10 },
  sim: {
    textAlign: 'center',
    color: '#7B8B77',
    fontFamily: font.bold,
    fontSize: 12.5,
    paddingVertical: 6,
  },
});
