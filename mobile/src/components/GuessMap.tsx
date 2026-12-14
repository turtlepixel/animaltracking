import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Mapbox, { Camera, LineLayer, MapView, MarkerView, ShapeSource, StyleImport } from '@rnmapbox/maps';
import { FadeImage } from '@/components/FadeImage';
import { Icon } from '@/components/Icon';
import type { LatLng } from '@/guess';
import { effectiveSkin, journeyBasemap, MAP_SKINS } from '@/mapSkins';
import { usePrefs } from '@/prefs';
import { colors } from '@/theme';
import type { JourneyPoint } from '@/types';

Mapbox.setAccessToken(process.env.EXPO_PUBLIC_MAPBOX_TOKEN ?? null);

interface Props {
  /** The path the player may see. */
  shown: JourneyPoint[];
  /** The animal's photo for its marker at the end of `shown`. */
  avatar: string | null;
  guess: LatLng | null;
  /** Tapping the map drops (or moves) the pin; omit once the guess is locked. */
  onGuess?: (p: LatLng) => void;
  /** After the reveal: the real week and where it ended. */
  reveal?: { week: JourneyPoint[]; actual: LatLng } | null;
  height: number;
}

const line = (coords: [number, number][]) => ({
  type: 'Feature' as const,
  properties: {},
  geometry: { type: 'LineString' as const, coordinates: coords.length >= 2 ? coords : [] },
});

/** The "Where next?" map: the path so far, your pin, and after the reveal the real week. Free map skins only. */
export function GuessMap({ shown, avatar, guess, onGuess, reveal, height }: Props) {
  const camera = useRef<Camera>(null);
  const [ready, setReady] = useState(false);
  const { mapSkin } = usePrefs();
  const skin = MAP_SKINS[effectiveSkin(mapSkin, [])];
  const last = shown[shown.length - 1] ?? null;

  const shownLine = useMemo(() => line(shown.map((p) => [p.lng, p.lat])), [shown]);
  const weekLine = useMemo(() => line((reveal?.week ?? []).map((p) => [p.lng, p.lat])), [reveal]);

  // Frame the path (and, after the reveal, the real week and the pin) with room to guess around it.
  // Refit only when what's framed changes: dropping a pin must not undo the child's zoom.
  const framedGuess = reveal ? guess : null;
  useEffect(() => {
    if (!ready || shown.length === 0) return;
    const pts: LatLng[] = [...shown, ...(reveal ? [...reveal.week, reveal.actual] : []), ...(framedGuess ? [framedGuess] : [])];
    const lngs = pts.map((p) => p.lng);
    const lats = pts.map((p) => p.lat);
    const pad = reveal ? 0.3 : 1.2;
    const spanLng = Math.max(Math.max(...lngs) - Math.min(...lngs), 0.5);
    const spanLat = Math.max(Math.max(...lats) - Math.min(...lats), 0.5);
    camera.current?.fitBounds(
      [Math.max(...lngs) + spanLng * pad, Math.max(...lats) + spanLat * pad],
      [Math.min(...lngs) - spanLng * pad, Math.min(...lats) - spanLat * pad],
      [30, 30, 30, 30],
      600,
    );
  }, [ready, shown, reveal, framedGuess]);

  return (
    <View style={[styles.wrap, { height }]}>
      <MapView
        style={StyleSheet.absoluteFill}
        styleURL={skin.styleURL}
        scaleBarEnabled={false}
        compassEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
        onDidFinishLoadingMap={() => setReady(true)}
        onPress={(f) => {
          const [lng, lat] = f.geometry.coordinates;
          onGuess?.({ lat, lng });
        }}
      >
        <Camera ref={camera} />
        <StyleImport id="basemap" existing config={journeyBasemap(skin)} />
        <ShapeSource id="guess-shown" shape={shownLine}>
          <LineLayer id="guess-shown-casing" style={{ lineColor: colors.onDark, lineWidth: 6, lineCap: 'round', lineJoin: 'round' }} />
          <LineLayer id="guess-shown-line" style={{ lineColor: colors.primary, lineWidth: 3.5, lineCap: 'round', lineJoin: 'round' }} />
        </ShapeSource>
        <ShapeSource id="guess-week" shape={weekLine}>
          <LineLayer id="guess-week-line" style={{ lineColor: colors.gold, lineWidth: 4, lineDasharray: [1.2, 1.4], lineCap: 'round' }} />
        </ShapeSource>

        {last ? (
          <MarkerView coordinate={[last.lng, last.lat]} anchor={{ x: 0.5, y: 0.5 }} allowOverlap>
            <View style={styles.avatarRing}>
              {avatar ? (
                <FadeImage source={{ uri: avatar }} style={styles.avatar} resizeMode="cover" />
              ) : (
                <View style={[styles.avatar, { backgroundColor: colors.sandDim }]} />
              )}
            </View>
          </MarkerView>
        ) : null}
        {guess ? (
          <MarkerView coordinate={[guess.lng, guess.lat]} anchor={{ x: 0.5, y: 1 }} allowOverlap>
            <View style={styles.pin}>
              <Icon name="pin" size={30} color={colors.primary} />
            </View>
          </MarkerView>
        ) : null}
        {reveal ? (
          <MarkerView coordinate={[reveal.actual.lng, reveal.actual.lat]} anchor={{ x: 0.5, y: 0.5 }} allowOverlap>
            <View style={styles.actual}>
              <Icon name="starFill" size={16} color={colors.goldInk} />
            </View>
          </MarkerView>
        ) : null}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: 24, overflow: 'hidden', backgroundColor: colors.ocean },
  avatarRing: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 38, height: 38, borderRadius: 19 },
  pin: { alignItems: 'center' },
  actual: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.gold,
    borderWidth: 3,
    borderColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
