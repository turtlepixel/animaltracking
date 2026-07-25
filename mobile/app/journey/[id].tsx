import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Slider from '@react-native-community/slider';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Mapbox, {
  Atmosphere,
  Camera,
  LineLayer,
  MapView,
  MarkerView,
  RasterDemSource,
  ShapeSource,
  SkyLayer,
  Terrain,
} from '@rnmapbox/maps';
import { getAnimal, getJourney } from '@/api';
import { colors, font, radius } from '@/theme';
import type { Animal, Journey, JourneyMilestone, JourneyPoint } from '@/types';

// Ensure the token is set even if the journey screen is opened directly.
Mapbox.setAccessToken(process.env.EXPO_PUBLIC_MAPBOX_TOKEN ?? null);

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const DAY_MS = 86400000;

/** A tappable stop along the route: the tagging site, each milestone, last seen. */
interface Pin {
  key: string;
  kind: 'start' | 'milestone' | 'last';
  lng: number;
  lat: number;
  title: string;
  place: string | null;
  km: number;
  t: number;
  day: number;
}

export default function JourneyMap() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [journey, setJourney] = useState<Journey | null>(null);
  const [animal, setAnimal] = useState<Animal | null>(null);
  const [progress, setProgress] = useState(1); // 0..1 along the track
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [mapReady, setMapReady] = useState(false);
  const [tilted, setTilted] = useState(false);
  const [openPin, setOpenPin] = useState<string | null>(null);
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

  // Route stops. Milestones carry a timestamp but no coordinate, so anchor each
  // to the track point nearest in time — that's where it actually happened.
  const pins = useMemo<Pin[]>(() => {
    if (n === 0) return [];
    const first = pts[0];
    const last = pts[n - 1];
    const startMs = first.t;
    const out: Pin[] = [
      {
        key: 'start',
        kind: 'start',
        lng: first.lng,
        lat: first.lat,
        title: animal?.tagged_place ? `Tagged · ${animal.tagged_place}` : 'Tagged & released',
        place: animal?.tagged_place ?? null,
        km: 0,
        t: first.t,
        day: 0,
      },
    ];
    for (const m of journey?.milestones ?? []) {
      const p = nearestByTime(pts, m.t);
      if (!p) continue;
      out.push({
        key: `m${m.day}`,
        kind: 'milestone',
        lng: p.lng,
        lat: p.lat,
        title: m.title,
        place: m.place,
        km: m.km,
        t: m.t,
        day: m.day,
      });
    }
    out.push({
      key: 'last',
      kind: 'last',
      lng: last.lng,
      lat: last.lat,
      title: 'Last known position',
      place: null,
      km: last.km,
      t: last.t,
      day: Math.round((last.t - startMs) / DAY_MS),
    });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [journey, animal]);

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
    camera.current?.fitBounds(bounds.ne, bounds.sw, [insets.top + 150, 60, 330, 60], 700);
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

  function toggle3D() {
    const next = !tilted;
    setTilted(next);
    camera.current?.setCamera({ pitch: next ? 62 : 0, animationDuration: 700 });
  }

  /** Fly to a pin and open its bubble. */
  function focusPin(p: Pin) {
    setPlaying(false);
    setOpenPin((k) => (k === p.key ? null : p.key));
    camera.current?.setCamera({ centerCoordinate: [p.lng, p.lat], zoomLevel: 6.5, animationDuration: 650 });
  }

  const milestones = journey?.milestones ?? [];
  const doneDay = animal ? Math.round(progress * animal.total_days) : 0;
  const lastSeen = animal?.last_known_at ? new Date(animal.last_known_at) : null;
  const delayDays = animal?.data_source?.delay_days ?? 0;

  return (
    <View style={styles.fill}>
      <MapView
        style={StyleSheet.absoluteFill}
        styleURL="mapbox://styles/mapbox/satellite-streets-v12"
        scaleBarEnabled={false}
        compassEnabled={false}
        rotateEnabled
        pitchEnabled
        attributionEnabled={false}
        logoEnabled={false}
        onDidFinishLoadingMap={() => setMapReady(true)}
        onPress={() => setOpenPin(null)}
      >
        <Camera ref={camera} />

        {/* Real terrain relief — the ground rises under the animal when tilted. */}
        <RasterDemSource id="dem" url="mapbox://mapbox.terrain-rgb" tileSize={512}>
          <Terrain style={{ exaggeration: 1.4 }} />
        </RasterDemSource>
        <SkyLayer id="sky" style={{ skyType: 'atmosphere', skyAtmosphereSun: [0, 0], skyAtmosphereSunIntensity: 12 }} />
        <Atmosphere style={{ color: 'rgb(186, 210, 235)', horizonBlend: 0.03 }} />

        <ShapeSource id="track-full" shape={fullLine}>
          <LineLayer
            id="track-full-line"
            style={{ lineColor: 'rgba(232,223,200,0.5)', lineWidth: 2.5, lineDasharray: [1.5, 3], lineCap: 'round' }}
          />
        </ShapeSource>
        <ShapeSource id="track-done" shape={doneLine}>
          <LineLayer id="track-done-line" style={{ lineColor: colors.gold, lineWidth: 4, lineCap: 'round', lineJoin: 'round' }} />
        </ShapeSource>

        {/* Tappable route stops */}
        {pins.map((p) => (
          <MarkerView key={p.key} coordinate={[p.lng, p.lat]} anchor={{ x: 0.5, y: openPin === p.key ? 1 : 0.5 }}>
            <Pressable onPress={() => focusPin(p)} hitSlop={10}>
              {openPin === p.key ? (
                <View style={styles.bubble}>
                  <Text style={styles.bubbleTitle}>{p.title}</Text>
                  <Text style={styles.bubbleMeta}>
                    {fmtDate(p.t)} · Day {p.day}
                  </Text>
                  <Text style={styles.bubbleKm}>{p.km.toLocaleString()} km travelled</Text>
                  {p.place ? <Text style={styles.bubbleMeta}>{p.place}</Text> : null}
                  <View style={styles.bubbleTail} />
                </View>
              ) : (
                <View style={[styles.pin, p.kind === 'start' && styles.pinStart, p.kind === 'last' && styles.pinLast]}>
                  <Text style={styles.pinText}>{p.kind === 'start' ? '◎' : p.kind === 'last' ? '★' : String(p.day)}</Text>
                </View>
              )}
            </Pressable>
          </MarkerView>
        ))}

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
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable style={[styles.hBtn, tilted && styles.hBtnOn]} onPress={toggle3D}>
            <Text style={[styles.hBtnLabel, tilted && styles.hBtnLabelOn]}>3D</Text>
          </Pressable>
        </View>
      </View>

      {/* Fahlo-style tracking card: photo, distance, days, last seen. */}
      {animal ? (
        <View style={[styles.statCard, { top: insets.top + 56 }]} pointerEvents="none">
          {animal.hero_image ? (
            <Image source={{ uri: animal.hero_image }} style={styles.statPhoto} resizeMode="cover" />
          ) : (
            <View style={[styles.statPhoto, styles.statPhotoEmpty]} />
          )}
          <View style={{ flex: 1 }}>
            <Text style={styles.statName}>{animal.name}</Text>
            <Text style={styles.statSpecies}>{animal.species?.common_name ?? ''}</Text>
            <View style={styles.statRow}>
              <Stat value={`${Math.round(animal.total_km).toLocaleString()} km`} label="tracked" />
              <Stat value={`${animal.total_days}`} label="days" />
            </View>
            {lastSeen ? (
              <View style={styles.pingRow}>
                <View style={styles.pingDot} />
                <Text style={styles.pingText}>
                  Last seen {timeAgo(lastSeen)}
                  {delayDays > 0 ? ` · ${delayDays}-day protection delay` : ''}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      ) : null}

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
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Text style={styles.kmNow}>{cur ? cur.km.toLocaleString() : 0} km</Text>
                    <Pressable onPress={() => setSpeed((s) => (s === 1 ? 2 : s === 2 ? 4 : 1))}>
                      <Text style={styles.speed}>{speed}×</Text>
                    </Pressable>
                  </View>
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

            <ScrollView style={{ maxHeight: 150 }} contentContainerStyle={{ paddingTop: 8 }}>
              {milestones.map((m) => {
                const reached = doneDay >= m.day;
                const pin = pins.find((p) => p.key === `m${m.day}`);
                return (
                  <Pressable
                    key={m.day}
                    style={[styles.milestone, { opacity: reached ? 1 : 0.45 }]}
                    onPress={() => pin && focusPin(pin)}
                  >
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
                    <Text style={styles.mChev}>›</Text>
                  </Pressable>
                );
              })}
              {animal?.data_source?.attribution_text ? (
                <Text style={styles.attribution}>{animal.data_source.attribution_text}</Text>
              ) : null}
            </ScrollView>
          </>
        )}
      </View>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ marginRight: 16 }}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

/** Track point closest in time to `t` — milestones store a timestamp, not a position. */
function nearestByTime(pts: JourneyPoint[], t: number): JourneyPoint | null {
  if (!pts.length) return null;
  let best = pts[0];
  let bestDiff = Math.abs(pts[0].t - t);
  for (const p of pts) {
    const d = Math.abs(p.t - t);
    if (d < bestDiff) {
      best = p;
      bestDiff = d;
    }
  }
  return best;
}

function fmtDate(t: number) {
  return new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

function timeAgo(d: Date) {
  const days = Math.floor((Date.now() - d.getTime()) / DAY_MS);
  if (days < 1) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} month${months > 1 ? 's' : ''} ago`;
  const years = Math.floor(days / 365);
  return `${years} year${years > 1 ? 's' : ''} ago`;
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
  curOuter: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(242,193,78,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  curInner: { width: 14, height: 14, borderRadius: 7, backgroundColor: colors.gold, borderColor: '#fff', borderWidth: 2 },

  // Route pins
  pin: {
    minWidth: 26,
    height: 26,
    paddingHorizontal: 5,
    borderRadius: 13,
    backgroundColor: 'rgba(14,24,16,0.82)',
    borderWidth: 2,
    borderColor: colors.sand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinStart: { backgroundColor: colors.ocean, borderColor: '#fff' },
  pinLast: { backgroundColor: colors.gold, borderColor: '#fff' },
  pinText: { fontFamily: font.black, fontSize: 11, color: '#F7F2E7' },
  bubble: {
    minWidth: 168,
    maxWidth: 240,
    backgroundColor: 'rgba(14,24,16,0.94)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(232,223,200,0.25)',
    paddingHorizontal: 13,
    paddingVertical: 10,
    marginBottom: 8,
  },
  bubbleTitle: { fontFamily: font.black, fontSize: 13, color: '#F7F2E7' },
  bubbleMeta: { fontFamily: font.semibold, fontSize: 11, color: 'rgba(247,242,231,0.65)', marginTop: 2 },
  bubbleKm: { fontFamily: font.extrabold, fontSize: 11.5, color: colors.gold, marginTop: 3 },
  bubbleTail: {
    position: 'absolute',
    bottom: -6,
    left: '50%',
    marginLeft: -6,
    width: 12,
    height: 12,
    backgroundColor: 'rgba(14,24,16,0.94)',
    transform: [{ rotate: '45deg' }],
  },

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
  hBtn: { minWidth: 40, height: 40, paddingHorizontal: 10, borderRadius: 20, backgroundColor: 'rgba(14,24,16,0.55)', alignItems: 'center', justifyContent: 'center' },
  hBtnOn: { backgroundColor: colors.gold },
  hBtnText: { color: colors.onDark, fontSize: 26, fontFamily: font.bold, marginTop: -4 },
  hBtnLabel: { color: colors.onDark, fontSize: 13, fontFamily: font.black },
  hBtnLabelOn: { color: '#4A3708' },

  // Tracking stat card
  statCard: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    gap: 12,
    backgroundColor: 'rgba(14,24,16,0.78)',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(232,223,200,0.18)',
    padding: 12,
  },
  statPhoto: { width: 66, height: 66, borderRadius: 14 },
  statPhotoEmpty: { backgroundColor: 'rgba(232,223,200,0.15)' },
  statName: { fontFamily: font.black, fontSize: 18, color: '#F7F2E7' },
  statSpecies: { fontFamily: font.semibold, fontSize: 11.5, color: 'rgba(247,242,231,0.6)', marginTop: 1 },
  statRow: { flexDirection: 'row', marginTop: 7 },
  statValue: { fontFamily: font.black, fontSize: 14, color: colors.gold },
  statLabel: { fontFamily: font.bold, fontSize: 10, color: 'rgba(247,242,231,0.55)', textTransform: 'uppercase', letterSpacing: 0.6 },
  pingRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  pingDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#5FD08A' },
  pingText: { fontFamily: font.semibold, fontSize: 10.5, color: 'rgba(247,242,231,0.7)' },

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
  kmNow: { fontFamily: font.black, fontSize: 12, color: colors.ink },
  speed: { fontFamily: font.extrabold, fontSize: 12, color: colors.primary },
  milestone: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 14 },
  mBadge: { width: 44, paddingVertical: 3, borderRadius: 8, backgroundColor: '#EFE8D6', alignItems: 'center' },
  mBadgeOn: { backgroundColor: colors.gold },
  mBadgeText: { fontFamily: font.black, fontSize: 10.5, color: colors.faint },
  mBadgeTextOn: { color: '#4A3708' },
  mTitle: { fontFamily: font.extrabold, fontSize: 13.5, color: colors.ink },
  mSub: { fontFamily: font.semibold, fontSize: 12, color: colors.muted, marginTop: 1 },
  mChev: { fontFamily: font.bold, fontSize: 20, color: colors.faint },
  attribution: { fontFamily: font.semibold, fontSize: 9.5, color: colors.faint, lineHeight: 14, marginTop: 4, paddingBottom: 6 },
});
