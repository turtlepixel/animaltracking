import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, Share, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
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
  StyleImport,
  Terrain,
} from '@rnmapbox/maps';
import { getAdoption, getAnimal, getFollowerRank, getJourney, getPartnerForSpecies, setAnimalNotify } from '@/api';
import { AboutTab } from '@/components/AboutTab';
import { TrackingSheet, type TrackingTab } from '@/components/TrackingSheet';
import { UpdatesTab } from '@/components/UpdatesTab';
import { unlockedSkins } from '@/impact';
import { effectiveSkin, journeyBasemap, MAP_SKINS } from '@/mapSkins';
import { usePrefs } from '@/prefs';
import { useImpactProgress } from '@/useImpactProgress';
import { Icon } from '@/components/Icon';
import { Dialog } from '@/dialog';
import { colors, font } from '@/theme';
import type { Adoption, Animal, Journey, JourneyPoint, Partner } from '@/types';

// Ensure the token is set even if the journey screen is opened directly.
Mapbox.setAccessToken(process.env.EXPO_PUBLIC_MAPBOX_TOKEN ?? null);

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** A tappable milestone along the route. */
interface Pin {
  key: string;
  lng: number;
  lat: number;
  title: string;
  place: string | null;
  t: number;
  day: number;
}

export default function JourneyMap() {
  const { id, lat, lng } = useLocalSearchParams<{ id: string; lat?: string; lng?: string }>();
  // Opened from the globe fly-in: start at the same zoomed-in spot, then fit the track.
  const startAt = lat && lng && Number.isFinite(+lat) && Number.isFinite(+lng) ? ([+lng, +lat] as [number, number]) : null;
  const animalId = String(id);
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [journey, setJourney] = useState<Journey | null>(null);
  const [animal, setAnimal] = useState<Animal | null>(null);
  const [adoption, setAdoption] = useState<Adoption | null>(null);
  const [rank, setRank] = useState<{ rank: number | null; total: number } | null>(null);
  const [partner, setPartner] = useState<Partner | null>(null);
  const [tab, setTab] = useState<TrackingTab>('about');
  const [progress, setProgress] = useState(1); // 0..1 along the track
  const [playing, setPlaying] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [tilted, setTilted] = useState(false);
  const [openPin, setOpenPin] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const camera = useRef<Camera>(null);
  const { mapSkin } = usePrefs();
  const { progress: impact } = useImpactProgress();
  const skin = MAP_SKINS[effectiveSkin(mapSkin, unlockedSkins(impact))];

  useEffect(() => {
    getJourney(animalId).then(setJourney).catch(() => {});
    getAnimal(animalId).then(setAnimal).catch(() => {});
    getAdoption(animalId).then(setAdoption).catch(() => {});
    getFollowerRank(animalId).then(setRank).catch(() => {});
  }, [animalId]);

  const speciesId = animal?.species_id;
  useEffect(() => {
    if (!speciesId) return;
    getPartnerForSpecies(speciesId).then(setPartner).catch(() => {});
  }, [speciesId]);

  const pts = journey?.points ?? [];
  const n = pts.length;

  // Interpolate the current position (and time) at `progress`.
  const cursor = n > 0 ? progress * (n - 1) : 0;
  const idx = Math.floor(cursor);
  const frac = cursor - idx;
  const cur = useMemo(() => {
    if (n === 0) return null;
    const a = pts[Math.min(idx, n - 1)];
    const b = pts[Math.min(idx + 1, n - 1)];
    return { lng: lerp(a.lng, b.lng, frac), lat: lerp(a.lat, b.lat, frac), t: lerp(a.t, b.t, frac) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [journey, idx, frac, n]);

  // Full track (faint) and the travelled portion (solid accent) — the split
  // only shows while replaying.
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

  // Milestones carry a timestamp but no coordinate, so anchor each to the
  // track point nearest in time — that's where it actually happened.
  const pins = useMemo<Pin[]>(() => {
    if (n === 0) return [];
    const out: Pin[] = [];
    for (const m of journey?.milestones ?? []) {
      const p = nearestByTime(pts, m.t);
      if (!p) continue;
      out.push({ key: `m${m.day}`, lng: p.lng, lat: p.lat, title: m.title, place: m.place, t: m.t, day: m.day });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [journey]);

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
  // The bottom padding keeps the track clear of the collapsed sheet.
  useEffect(() => {
    if (!mapReady || !bounds) return;
    camera.current?.fitBounds(bounds.ne, bounds.sw, [insets.top + 90, 70, height * 0.3 + 30, 70], 700);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, bounds]);

  // Play loop
  useEffect(() => {
    if (playing) {
      timer.current = setInterval(() => {
        setProgress((p) => {
          const next = p + 0.004;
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
  }, [playing]);

  function togglePlay() {
    setProgress((p) => (p >= 1 ? 0 : p)); // restart if at end
    setPlaying((v) => !v);
  }

  function toggle3D() {
    const next = !tilted;
    setTilted(next);
    camera.current?.setCamera({ pitch: next ? 62 : 0, animationDuration: 700 });
  }

  /** Fly to a milestone and open its bubble. */
  function focusPin(p: Pin) {
    setPlaying(false);
    setOpenPin((k) => (k === p.key ? null : p.key));
    camera.current?.setCamera({ centerCoordinate: [p.lng, p.lat], zoomLevel: 6.5, animationDuration: 650 });
  }

  const notify = adoption ? adoption.notify !== false : false;
  async function toggleBell() {
    if (!adoption) return;
    const next = !notify;
    setAdoption({ ...adoption, notify: next });
    try {
      await setAnimalNotify(adoption.id, next);
    } catch (e) {
      setAdoption((a) => (a ? { ...a, notify: !next } : a));
      Dialog.alert('Could not update alerts', e instanceof Error ? e.message : 'Unknown error');
    }
  }

  function onShare() {
    if (!animal) return;
    Share.share({ message: `Follow ${animal.name}'s real journey on Wanderwild` }).catch(() => {});
  }

  const start = n > 0 ? pts[0] : null;

  return (
    <View style={styles.fill}>
      <MapView
        style={StyleSheet.absoluteFill}
        styleURL={skin.styleURL}
        scaleBarEnabled={false}
        compassEnabled={false}
        rotateEnabled
        pitchEnabled
        logoPosition={{ top: insets.top + 58, left: 16 }}
        attributionPosition={{ top: insets.top + 58, left: 98 }}
        onDidFinishLoadingMap={() => setMapReady(true)}
        onPress={() => setOpenPin(null)}
      >
        <Camera ref={camera} defaultSettings={startAt ? { centerCoordinate: startAt, zoomLevel: 4.6 } : undefined} />
        <StyleImport id="basemap" existing config={journeyBasemap(skin)} />

        {/* Real terrain relief — the ground rises under the animal when tilted. */}
        <RasterDemSource id="dem" url="mapbox://mapbox.terrain-rgb" tileSize={512}>
          <Terrain style={{ exaggeration: 1.4 }} />
        </RasterDemSource>
        <SkyLayer id="sky" style={{ skyType: 'atmosphere', skyAtmosphereSun: [0, 0], skyAtmosphereSunIntensity: 12 }} />
        <Atmosphere style={{ color: 'rgb(186, 210, 235)', horizonBlend: 0.03 }} />

        <ShapeSource id="track-full" shape={fullLine}>
          <LineLayer
            id="track-full-line"
            style={{ lineColor: colors.onDark, lineOpacity: 0.45, lineWidth: 3, lineDasharray: [1.5, 2], lineCap: 'round' }}
          />
        </ShapeSource>
        <ShapeSource id="track-done" shape={doneLine}>
          {/* Light casing keeps the accent line readable over satellite imagery. */}
          <LineLayer id="track-done-casing" style={{ lineColor: colors.onDark, lineWidth: 5, lineCap: 'round', lineJoin: 'round' }} />
          <LineLayer id="track-done-line" style={{ lineColor: colors.primary, lineWidth: 3, lineCap: 'round', lineJoin: 'round' }} />
        </ShapeSource>

        {start ? (
          <MarkerView coordinate={[start.lng, start.lat]} anchor={{ x: 0.5, y: 0.5 }}>
            <View style={styles.pill}>
              <Text style={styles.pillText}>{shortDate(start.t)} · Origin</Text>
            </View>
          </MarkerView>
        ) : null}

        {pins.map((p) => (
          <MarkerView key={p.key} coordinate={[p.lng, p.lat]} anchor={{ x: 0.5, y: openPin === p.key ? 1 : 0.5 }}>
            <Pressable onPress={() => focusPin(p)} hitSlop={10}>
              {openPin === p.key ? (
                <View style={styles.bubble}>
                  <Text style={styles.bubbleTitle}>{p.title}</Text>
                  <Text style={styles.bubbleMeta}>
                    {fullDate(p.t)} · Day {p.day}
                  </Text>
                  {p.place ? <Text style={styles.bubbleMeta}>{p.place}</Text> : null}
                  <View style={styles.bubbleTail} />
                </View>
              ) : (
                <View style={styles.pin}>
                  <Text style={styles.pinText}>{String(p.day)}</Text>
                </View>
              )}
            </Pressable>
          </MarkerView>
        ))}

        {/* The animal: at its last fix, or riding the cursor during replay. */}
        {cur ? (
          <MarkerView coordinate={[cur.lng, cur.lat]} anchor={{ x: 0.5, y: 0.3 }} allowOverlap>
            <View style={styles.avatarWrap}>
              <View style={styles.avatarRing}>
                {animal?.hero_image ? (
                  <Image source={{ uri: animal.hero_image }} style={styles.avatar} resizeMode="cover" />
                ) : (
                  <View style={[styles.avatar, { backgroundColor: colors.sandDim }]} />
                )}
              </View>
              <View style={[styles.pill, styles.datePill]}>
                <Text style={styles.pillText}>{shortDate(cur.t)}</Text>
              </View>
            </View>
          </MarkerView>
        ) : null}
      </MapView>

      <View style={[styles.header, { paddingTop: insets.top + 6 }]} pointerEvents="box-none">
        <Pressable style={styles.hBtn} onPress={() => router.back()} accessibilityLabel="Back">
          <Icon name="back" size={22} color={colors.onDark} />
        </Pressable>
        <Text style={styles.title} numberOfLines={1}>
          {animal ? `Tracking ${animal.name}` : ''}
        </Text>
        {adoption ? (
          <Pressable style={styles.hBtn} onPress={toggleBell} accessibilityLabel={notify ? 'Turn off alerts' : 'Turn on alerts'}>
            <Icon name={notify ? 'bell' : 'bellOff'} size={20} color={colors.onDark} />
          </Pressable>
        ) : (
          <View style={styles.hBtnSpacer} />
        )}
      </View>

      {n > 0 ? (
        <View style={[styles.controls, { top: insets.top + 64 }]}>
          <Pressable style={styles.ctrl} onPress={togglePlay} accessibilityLabel={playing ? 'Pause replay' : 'Replay journey'}>
            <Icon name={playing ? 'pause' : 'play'} size={18} color={colors.onDark} />
          </Pressable>
          <Pressable style={[styles.ctrl, tilted && styles.ctrlOn]} onPress={toggle3D} accessibilityLabel="Toggle 3D">
            <Text style={[styles.ctrlLabel, tilted && styles.ctrlLabelOn]}>3D</Text>
          </Pressable>
        </View>
      ) : null}

      {animal ? (
        <TrackingSheet animal={animal} rank={rank} tab={tab} onTabChange={setTab} onShare={onShare}>
          {tab === 'about' ? (
            <AboutTab animal={animal} species={animal.species ?? null} journey={journey} partner={partner} adoptionId={adoption?.id ?? null} />
          ) : (
            <UpdatesTab
              animalName={animal.name}
              adoptedAt={adoption?.adopted_at ?? null}
              milestones={journey?.milestones ?? []}
              funFacts={animal.species?.fun_facts ?? []}
            />
          )}
        </TrackingSheet>
      ) : null}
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

function shortDate(t: number) {
  return new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function fullDate(t: number) {
  return new Date(t).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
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

  pill: { backgroundColor: 'rgba(10,25,41,0.85)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  pillText: { fontFamily: font.extrabold, fontSize: 11.5, color: colors.onDark },
  datePill: { marginTop: 4 },
  avatarWrap: { alignItems: 'center' },
  avatarRing: { width: 50, height: 50, borderRadius: 25, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 44, height: 44, borderRadius: 22 },

  // Milestone pins
  pin: {
    minWidth: 24,
    height: 24,
    paddingHorizontal: 5,
    borderRadius: 12,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.onDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinText: { fontFamily: font.black, fontSize: 10.5, color: colors.onDark },
  bubble: {
    minWidth: 168,
    maxWidth: 240,
    backgroundColor: 'rgba(10,25,41,0.94)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,233,210,0.25)',
    paddingHorizontal: 13,
    paddingVertical: 10,
    marginBottom: 8,
  },
  bubbleTitle: { fontFamily: font.black, fontSize: 13, color: colors.onDark },
  bubbleMeta: { fontFamily: font.semibold, fontSize: 11, color: 'rgba(255,246,234,0.65)', marginTop: 2 },
  bubbleTail: {
    position: 'absolute',
    bottom: -6,
    left: '50%',
    marginLeft: -6,
    width: 12,
    height: 12,
    backgroundColor: 'rgba(10,25,41,0.94)',
    transform: [{ rotate: '45deg' }],
  },

  header: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 },
  title: {
    flex: 1,
    textAlign: 'center',
    fontFamily: font.black,
    fontSize: 19,
    color: colors.onDark,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowRadius: 6,
  },
  hBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(10,25,41,0.55)', alignItems: 'center', justifyContent: 'center' },
  hBtnSpacer: { width: 40 },
  hBtnText: { color: colors.onDark, fontSize: 26, fontFamily: font.bold, marginTop: -4 },

  controls: { position: 'absolute', right: 16, gap: 10 },
  ctrl: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(10,25,41,0.62)', alignItems: 'center', justifyContent: 'center' },
  ctrlOn: { backgroundColor: colors.gold },
  ctrlIcon: { color: colors.onDark, fontSize: 13, fontFamily: font.black },
  ctrlLabel: { color: colors.onDark, fontSize: 13, fontFamily: font.black },
  ctrlLabelOn: { color: '#4A3708' },

});
