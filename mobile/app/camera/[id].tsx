import React, { useRef, useState } from 'react';
import { Image, Linking, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { canSnapshot, clampScale, START_SCALE } from '@/cameraMode';
import { Button } from '@/components/Button';
import { CardFront } from '@/components/card/CardFront';
import { FullScreenError } from '@/components/FullScreenError';
import { Icon } from '@/components/Icon';
import { RoundButton } from '@/components/RoundButton';
import { DetailSkeleton } from '@/components/Skeleton';
import { Dialog } from '@/dialog';
import { haptic } from '@/haptics';
import { colors, font } from '@/theme';
import { useCatalog } from '@/useCatalog';

/**
 * Camera mode: put your card into your own room. Drag and pinch it into place,
 * then the shutter takes a photo, lays the card on top and opens the phone's
 * share sheet. The photo stays on the phone; the app keeps and uploads nothing.
 */
export default function CameraMode() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { catalog, loaded } = useCatalog();
  const entry = catalog.byId.get(String(id)) ?? null;
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const shot = useRef<View>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const snapshots = canSnapshot();

  // Where the card sits and how big it is, kept between gestures.
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const scale = useSharedValue(START_SCALE);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const startScale = useSharedValue(START_SCALE);
  const pan = Gesture.Pan()
    .onStart(() => {
      startX.value = x.value;
      startY.value = y.value;
    })
    .onUpdate((e) => {
      x.value = startX.value + e.translationX;
      y.value = startY.value + e.translationY;
    });
  const pinch = Gesture.Pinch()
    .onStart(() => {
      startScale.value = scale.value;
    })
    .onUpdate((e) => {
      scale.value = clampScale(startScale.value * e.scale);
    });
  const moved = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }] }));

  const close = () => (router.canGoBack() ? router.back() : router.replace('/cards'));

  if (!loaded || !permission) return <DetailSkeleton />;
  if (!entry?.owned) {
    return (
      <FullScreenError
        title="Camera mode is for your own cards"
        detail="Collect this animal to bring its card into your room."
        onOk={close}
        okLabel="Back"
      />
    );
  }

  async function takePhoto() {
    if (busy) return;
    setBusy(true);
    haptic('light');
    try {
      const pic = await camera.current?.takePictureAsync({ quality: 0.8 });
      if (pic?.uri) setPhoto(pic.uri);
      else setBusy(false);
    } catch {
      setBusy(false);
    }
  }

  // Once the photo is on screen under the card, capture both and share.
  async function sharePhoto() {
    try {
      const { captureRef } = require('react-native-view-shot') as typeof import('react-native-view-shot');
      const Sharing = require('expo-sharing') as typeof import('expo-sharing');
      const uri = await captureRef(shot, { format: 'jpg', quality: 0.9 });
      haptic('success');
      await Sharing.shareAsync(uri, { mimeType: 'image/jpeg', dialogTitle: `${entry!.animal.name} in my room` });
    } catch {
      Dialog.alert("The photo couldn't be shared", 'Please try again.');
    } finally {
      setPhoto(null);
      setBusy(false);
    }
  }

  const blocked = !permission.granted && !permission.canAskAgain;
  const cardW = Math.min(width * 0.55, 240);

  return (
    <View style={styles.fill}>
      <View ref={shot} collapsable={false} style={StyleSheet.absoluteFill}>
        {photo ? (
          <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} resizeMode="cover" onLoad={sharePhoto} />
        ) : permission.granted ? (
          <CameraView ref={camera} style={StyleSheet.absoluteFill} facing="back" />
        ) : null}
        {permission.granted ? (
          <GestureDetector gesture={Gesture.Simultaneous(pan, pinch)}>
            <Animated.View style={[styles.cardSpot, moved]}>
              <CardFront entry={entry} width={cardW} size="full" />
            </Animated.View>
          </GestureDetector>
        ) : null}
      </View>

      <View style={[styles.top, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
        <RoundButton icon="close" accessibilityLabel="Close camera mode" onPress={close} />
      </View>

      {!permission.granted ? (
        <View style={styles.ask}>
          <View style={styles.askIcon}>
            <Icon name="camera" size={30} color={colors.primary} />
          </View>
          <Text style={styles.askText}>
            {blocked
              ? 'Camera access is off for Wanderling.'
              : `Bring ${entry.animal.name}'s card into your room. Wanderling needs your camera for this.`}
          </Text>
          <Button
            label={blocked ? 'Open settings' : 'Allow camera'}
            onPress={() => (blocked ? Linking.openSettings().catch(() => {}) : requestPermission())}
            style={{ alignSelf: 'stretch' }}
          />
        </View>
      ) : (
        <View style={[styles.bottom, { paddingBottom: insets.bottom + 22 }]} pointerEvents="box-none">
          <Text style={styles.hint}>Drag the card to move it, pinch to make it bigger or smaller</Text>
          {snapshots ? (
            <RoundButton icon="camera" accessibilityLabel="Take a photo to share" onPress={takePhoto} size={72} />
          ) : (
            <Text style={styles.hintSmall}>Take a screenshot to keep it</Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.night },
  cardSpot: { position: 'absolute', alignSelf: 'center', top: '22%' },
  top: { position: 'absolute', left: 18, right: 18, flexDirection: 'row' },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', gap: 14 },
  hint: {
    fontFamily: font.bold,
    fontSize: 15,
    color: colors.onDark,
    textAlign: 'center',
    paddingHorizontal: 24,
    textShadowColor: colors.textShadow,
    textShadowRadius: 6,
  },
  hintSmall: { fontFamily: font.semibold, fontSize: 14, color: colors.onDark, textShadowColor: colors.textShadow, textShadowRadius: 6 },
  ask: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, paddingHorizontal: 32 },
  askIcon: { width: 64, height: 64, borderRadius: 20, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  askText: { fontFamily: font.semibold, fontSize: 17, lineHeight: 25, color: colors.onDark, textAlign: 'center' },
});
