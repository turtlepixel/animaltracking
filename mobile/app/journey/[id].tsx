import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Slider from '@react-native-community/slider';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Mapbox, { Camera, LineLayer, MapView, MarkerView, ShapeSource } from '@rnmapbox/maps';
import { getAnimal, getJourney } from '@/api';
import { colors, font } from '@/theme';
import type { Animal, Journey } from '@/types';

// Ensure the token is set even if the journey screen is opened directly.
Mapbox.setAccessToken(process.env.EXPO_PUBLIC_MAPBOX_TOKEN ?? null);

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export default function JourneyMap() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [journey, setJourney] = useState<Journey | null>(null);
  const [animal, setAnimal] = useState<Animal | null>(null);
  const [progress, setProgress] = useState(1); // 0..1 along the track
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [mapReady, setMapReady] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const camera = useRef<Camera>(null);

  useEffect(() => {
    getJourney(String(id)).then(setJourney).catch(() => {});
    getAnimal(String(id)).then(setAnimal).catch(() => {});
  }, [id]);

  const pts = journey?.points ?? [];
  const n = pts.length;

  // Interpolate the current position (and cumulative km) at `progress`.
  const cursor = n > 0 ? progress * (n - 1) : 0;
  const idx = Math.floor(cursor);
  const frac = cursor - idx;
  const cur = useMemo(() => {
    if (n === 0) return null;
    const a = pts[Math.min(idx, n - 1)];
    const b = pts[Math.min(idx + 1, n - 1)];
    return {
      lng: lerp(a.lng, b.lng, frac),
      lat: lerp(a.lat, b.lat, frac),
      km: Math.round(lerp(a.km, b.km, frac)),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [journey, idx, frac, n]);

  // Full track (faint dashed) and the travelled portion (solid gold).
  const fullLine = useMemo(
    () => lineFeature(pts.map((p) => [p.lng, p.lat])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [journey],
  );
  const doneLine = useMemo(() => {
    if (n === 0 || !cur) return lineFeature([]);
    const coords = pts.slice(0, idx + 1).map((p) => [p.lng, p.lat] as [number, number]);
    coords.push([cur.lng, cur.lat]);
    return lineFeature(coords);
  }, [pts, idx, cur, n]);

  // Bounding box of the whole track (memoized so it doesn't recompute each frame).
  const bounds = useMemo(() => {
    if (n === 0) return null;
    const lngs = pts.map((p) => p.lng);
    const lats = pts.map((p) => p.lat);
    return {
      ne: [Math.max(...lngs), Math.max(...lats)] as [number, number],
      sw: [Math.min(...lngs), Math.min(...lats)] as [number, number],
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [journey]);

  // Fit the camera to this animal's track once BOTH the map and the track are
  // ready. defaultSettings only applies at mount (before the track loads), so we
  // fit imperatively here — otherwise every animal opens on the default world view.
  useEffect(() => {
    if (!mapReady || !bounds) return;
    camera.current?.fitBounds(bounds.ne, bounds.sw, [insets.top + 90, 60, 340, 60], 600);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, bounds]);

  // Play loop
  useEffect(() => {
    if (playing) {
      timer.current = setInterval(() => {
        setProgress((p) => {
          const next = p + 0.004 * speed;
          if (next >= 1) {
            setPlaying(false);
            return 1;
          }
          return next;
        });
      }, 40);
    }
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [playing, speed]);

  function togglePlay() {
    setProgress((p) => (p >= 1 ? 0 : p)); // restart if at end
    setPlaying((v) => !v);
  }

  const milestones = journey?.milestones ?? [];
  const doneDay = animal ? Math.round(progress * animal.total_days) : 0;

  return (
    <View style={styles.fill}>
      <MapView
        style={StyleSheet.absoluteFill}
        styleURL="mapbox://styles/mapbox/satellite-streets-v12"
        scaleBarEnabled={false}
        compassEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
        attributionEnabled={false}
        logoEnabled={false}
        onDidFinishLoadingMap={() => setMapReady(true)}
      >
        <Camera ref={camera} />

        <ShapeSource id="track-full" shape={fullLine}>
          <LineLayer
            id="track-full-line"
            style={{ lineColor: 'rgba(232,223,200,0.5)', lineWidth: 2.5, lineDasharray: [1.5, 3], lineCap: 'round' }}
          />
        </ShapeSource>
        <ShapeSource id="track-done" shape={doneLine}>
          <LineLayer id="track-done-line" style={{ lineColor: colors.gold, lineWidth: 4, lineCap: 'round', lineJoin: 'round' }} />
        </ShapeSource>

        {n > 0 ? (
          <MarkerView coordinate={[pts[0].lng, pts[0].lat]} anchor={{ x: 0.5, y: 0.5 }}>
            <View style={styles.startDot} />
          </MarkerView>
        ) : null}
        {cur ? (
          <MarkerView coordinate={[cur.lng, cur.lat]} anchor={{ x: 0.5, y: 0.5 }} allowOverlap>
            <View style={styles.curOuter}>
              <View style={styles.curInner} />
            </View>
          </MarkerView>
        ) : null}
      </MapView>

      <View style={[styles.header, { paddingTop: insets.top + 6 }]} pointerEvents="box-none">
        <Pressable style={styles.hBtn} onPress={() => router.back()}>
          <Text style={styles.hBtnText}>‹</Text>
        </Pressable>
        <View style={styles.hPill}>
          <Text style={styles.hPillText}>{animal?.name ? `${animal.name}'s journey` : 'Journey'}</Text>
        </View>
        <View style={styles.hPill}>
          <Text style={styles.hKm}>{cur ? cur.km.toLocaleString() : 0} km</Text>
        </View>
      </View>

      <View style={[styles.sheet, { paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.grab} />
        {n === 0 ? (
          <Text style={styles.empty}>No track recorded for this animal yet.</Text>
        ) : (
          <>
            <View style={styles.controls}>
              <Pressable style={styles.playBtn} onPress={togglePlay}>
                <Text style={styles.playIcon}>{playing ? '❚❚' : '▶'}</Text>
              </Pressable>
              <View style={{ flex: 1 }}>
                <View style={styles.scrubLabels}>
                  <Text style={styles.scrubText}>{animal ? `Day ${doneDay} of ${animal.total_days}` : ''}</Text>
                  <Pressable onPress={() => setSpeed((s) => (s === 1 ? 2 : s === 2 ? 4 : 1))}>
                    <Text style={styles.speed}>{speed}×</Text>
                  </Pressable>
                </View>
                <Slider
                  minimumValue={0}
                  maximumValue={1}
                  value={progress}
                  onValueChange={(v) => {
                    setPlaying(false);
                    setProgress(v);
                  }}
                  minimumTrackTintColor={colors.primary}
                  maximumTrackTintColor="#E7DCC6"
                  thumbTintColor={colors.primary}
                />
              </View>
            </View>

            <ScrollView style={{ maxHeight: 170 }} contentContainerStyle={{ paddingTop: 8 }}>
              {milestones.map((m) => {
                const reached = doneDay >= m.day;
                return (
                  <View key={m.day} style={[styles.milestone, { opacity: reached ? 1 : 0.45 }]}>
                    <View style={[styles.mBadge, reached && styles.mBadgeOn]}>
                      <Text style={[styles.mBadgeText, reached && styles.mBadgeTextOn]}>D{m.day}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.mTitle}>{m.title}</Text>
                      <Text style={styles.mSub}>
                        {m.place ? `${m.place} · ` : ''}
                        {m.km.toLocaleString()} km
                      </Text>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          </>
        )}
      </View>
    </View>
  );
}

function lineFeature(coords: [number, number][]) {
  return {
    type: 'Feature' as const,
    properties: {},
    geometry: { type: 'LineString' as const, coordinates: coords.length >= 2 ? coords : [] },
  };
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.ocean },
  startDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: colors.ocean, borderColor: colors.sand, borderWidth: 3 },
  curOuter: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(242,193,78,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  curInner: { width: 14, height: 14, borderRadius: 7, backgroundColor: colors.gold, borderColor: '#fff', borderWidth: 2 },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  hBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(14,24,16,0.55)', alignItems: 'center', justifyContent: 'center' },
  hBtnText: { color: colors.onDark, fontSize: 26, fontFamily: font.bold, marginTop: -4 },
  hPill: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999, backgroundColor: 'rgba(14,24,16,0.55)' },
  hPillText: { color: colors.onDark, fontFamily: font.extrabold, fontSize: 14 },
  hKm: { color: '#9FC4CE', fontFamily: font.extrabold, fontSize: 12 },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 22,
    paddingTop: 14,
  },
  grab: { width: 40, height: 5, borderRadius: 999, backgroundColor: 'rgba(34,48,30,0.15)', alignSelf: 'center', marginBottom: 14 },
  empty: { fontFamily: font.semibold, fontSize: 14, color: colors.muted, textAlign: 'center', paddingVertical: 20 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  playBtn: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  playIcon: { color: colors.onDark, fontSize: 16, fontFamily: font.black },
  scrubLabels: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  scrubText: { fontFamily: font.extrabold, fontSize: 12, color: colors.muted },
  speed: { fontFamily: font.extrabold, fontSize: 12, color: colors.primary },
  milestone: { flexDirection: 'row', gap: 14, marginBottom: 14 },
  mBadge: { width: 44, paddingVertical: 3, borderRadius: 8, backgroundColor: '#EFE8D6', alignItems: 'center' },
  mBadgeOn: { backgroundColor: colors.gold },
  mBadgeText: { fontFamily: font.black, fontSize: 10.5, color: colors.faint },
  mBadgeTextOn: { color: '#4A3708' },
  mTitle: { fontFamily: font.extrabold, fontSize: 13.5, color: colors.ink },
  mSub: { fontFamily: font.semibold, fontSize: 12, color: colors.muted, marginTop: 1 },
});
