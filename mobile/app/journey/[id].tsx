import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, Share, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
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
import { getAdoption, getAnimal, getFollowerRank, getMyAnimals, getPartnerForSpecies, setAnimalNotify } from '@/api';
import { getLastVisits, markVisited, newSince } from '@/lastVisit';
import { DAY_MS, replayAt, replayDate, visibleMilestones, withReplayStats } from '@/replay';
import { formatDistance } from '@/units';
import { getGuessData } from '@/guessStore';
import type { Prediction } from '@/guess';
import { loadJourney } from '@/useReplays';
import { AboutTab } from '@/components/AboutTab';
import { TrackingSheet, type TrackingTab } from '@/components/TrackingSheet';
import { UpdatesTab } from '@/components/UpdatesTab';
import { unlockedSkins } from '@/impact';
import { effectiveSkin, journeyBasemap, MAP_SKINS } from '@/mapSkins';
import { usePrefs } from '@/prefs';
import { useImpactProgress } from '@/useImpactProgress';
import { Button } from '@/components/Button';
import { OVERVIEW_ZOOM, overviewCenter } from '@/components/Globe';
import { Icon } from '@/components/Icon';
import { MapPin } from '@/components/MapPin';
import { RoundButton } from '@/components/RoundButton';
import { buildStops, type Stop } from '@/stops';
import { Dialog } from '@/dialog';
import { colors, font, line } from '@/theme';
import type { Adoption, Animal, Journey, Partner } from '@/types';

// Ensure the token is set even if the journey screen is opened directly.
Mapbox.setAccessToken(process.env.EXPO_PUBLIC_MAPBOX_TOKEN ?? null);

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export default function JourneyMap() {
  const { id, lat, lng } = useLocalSearchParams<{ id: string; lat?: string; lng?: string }>();
  // Opened from the Atlas: start on the side of the globe it had turned to.
  const startAt = lat && lng && Number.isFinite(+lat) && Number.isFinite(+lng) ? { lng: +lng, lat: +lat } : { lng: -40, lat: 20 };
  const animalId = String(id);
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [journey, setJourney] = useState<Journey | null>(null);
  const [animal, setAnimal] = useState<Animal | null>(null);
  const [adoption, setAdoption] = useState<Adoption | null>(null);
  // Until we know whether you own it, draw nothing: the full track would spoil the replay.
  const [ownershipKnown, setOwnershipKnown] = useState(false);
  const [rank, setRank] = useState<{ rank: number | null; total: number } | null>(null);
  const [partner, setPartner] = useState<Partner | null>(null);
  const [tab, setTab] = useState<TrackingTab>('updates');
  const [progress, setProgress] = useState(1); // 0..1 along the track
  const [playing, setPlaying] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [tilted, setTilted] = useState(false);
  const [zoomedIn, setZoomedIn] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const camera = useRef<Camera>(null);
  const { mapSkin, units } = usePrefs();
  const [since, setSince] = useState<number | null>(null);
  // Your open "Where next?" guess for this animal, refreshed when you come back from making one.
  const [guess, setGuess] = useState<Prediction | null>(null);
  useFocusEffect(
    React.useCallback(() => {
      getGuessData().then((d) => setGuess(d.predictions[animalId] ?? null));
    }, [animalId]),
  );
  const { progress: impact } = useImpactProgress();
  const skin = MAP_SKINS[effectiveSkin(mapSkin, unlockedSkins(impact))];

  // Whether you own it decides how much of the track may be shown, so a failed
  // check never counts as "not yours": fall back to your list, else offer a retry.
  const [ownershipTry, setOwnershipTry] = useState(0);
  useEffect(() => {
    let active = true;
    getAdoption(animalId)
      .catch(() => getMyAnimals().then((mine) => mine.find((a) => a.animal_id === animalId) ?? null))
      .then((a) => {
        if (!active) return;
        setAdoption(a);
        setOwnershipKnown(true);
      })
      .catch(() => {
        if (!active) return;
        Dialog.alert("Couldn't load this journey", 'Check your connection and try again.', [
          { text: 'Back', style: 'cancel', onPress: () => (router.canGoBack() ? router.back() : router.replace('/cards')) },
          { text: 'Try again', onPress: () => setOwnershipTry((n) => n + 1) },
        ]);
      });
    return () => {
      active = false;
    };
  }, [animalId, ownershipTry]);

  useEffect(() => {
    loadJourney(animalId).then((j) => j && setJourney(j));
    getAnimal(animalId)
      .then(setAnimal)
      .catch(() => {});
    getFollowerRank(animalId)
      .then(setRank)
      .catch(() => {});
  }, [animalId]);

  const speciesId = animal?.species_id;
  useEffect(() => {
    if (!speciesId) return;
    getPartnerForSpecies(speciesId)
      .then(setPartner)
      .catch(() => {});
  }, [speciesId]);

  // An animal you own replays from the day you collected it: only the path so
  // far is ever drawn, so nothing beyond today reaches the screen. Animals you
  // don't own show the whole recorded track.
  const adoptedAt = adoption ? Date.parse(adoption.adopted_at) : NaN;
  const replay = useMemo(
    () => (journey && Number.isFinite(adoptedAt) ? replayAt(journey.points, adoptedAt, Date.now()) : null),
    [journey, adoptedAt],
  );
  // Yours: only the replay so far (nothing until it is known). Not yours: the whole record.
  const pts = useMemo(
    () => (!ownershipKnown ? [] : adoption ? (replay?.path ?? []) : (journey?.points ?? [])),
    [ownershipKnown, adoption, replay, journey],
  );
  const milestones = useMemo(
    () => (!ownershipKnown ? [] : adoption ? (replay && journey ? visibleMilestones(journey.milestones, replay) : []) : (journey?.milestones ?? [])),
    [ownershipKnown, adoption, replay, journey],
  );
  const n = pts.length;

  // "38 km since your last visit": compared with where it was last time, then remembered.
  const replayKm = replay?.km ?? null;
  useEffect(() => {
    if (replayKm == null) return;
    getLastVisits().then((v) => {
      setSince(newSince(v[animalId], replayKm));
      markVisited(animalId, replayKm);
    });
  }, [animalId, replayKm]);

  // Interpolate the current position (and time) at `progress`.
  const cursor = n > 0 ? progress * (n - 1) : 0;
  const idx = Math.floor(cursor);
  const frac = cursor - idx;
  const cur = useMemo(() => {
    if (n === 0) return null;
    const a = pts[Math.min(idx, n - 1)];
    const b = pts[Math.min(idx + 1, n - 1)];
    return { lng: lerp(a.lng, b.lng, frac), lat: lerp(a.lat, b.lat, frac), t: lerp(a.t, b.t, frac) };
  }, [pts, idx, frac, n]);

  // Full track (faint) and the travelled portion (solid accent) — the split
  // only shows while replaying.
  const fullLine = useMemo(() => lineFeature(pts.map((p) => [p.lng, p.lat])), [pts]);
  const doneLine = useMemo(() => {
    if (n === 0 || !cur) return lineFeature([]);
    const coords = pts.slice(0, idx + 1).map((p) => [p.lng, p.lat] as [number, number]);
    coords.push([cur.lng, cur.lat]);
    return lineFeature(coords);
  }, [pts, idx, cur, n]);

  // Milestones become numbered stops, each placed where it happened on the
  // track. The same numbers label the map pins and the Updates timeline.
  const stops = useMemo<Stop[]>(() => buildStops(pts, milestones), [pts, milestones]);
  // In a replay the Updates timeline dates each stop on the day it happens for you.
  const timelineStops = useMemo<Stop[]>(
    () => (replay && journey ? stops.map((st) => ({ ...st, t: replayDate(st.t, journey.points, adoptedAt) })) : stops),
    [stops, replay, journey, adoptedAt],
  );

  // Bounding box of the whole track (memoized so it doesn't recompute each frame).
  const bounds = useMemo(() => {
    if (n === 0) return null;
    const lngs = pts.map((p) => p.lng);
    const lats = pts.map((p) => p.lat);
    return {
      ne: [Math.max(...lngs), Math.max(...lats)] as [number, number],
      sw: [Math.min(...lngs), Math.min(...lats)] as [number, number],
    };
  }, [pts, n]);

  // The whole globe, turned to the animal and centred between the header and the
  // collapsed sheet. A young journey is only a few km wide: fitted to the screen
  // it would show a flat patch of land, so the path is zoomed to when you play it.
  const globeView = (p: { lng: number; lat: number }) => ({
    centerCoordinate: overviewCenter(p),
    zoomLevel: OVERVIEW_ZOOM,
    padding: { paddingTop: insets.top + 60, paddingBottom: height * 0.3 + 30, paddingLeft: 0, paddingRight: 0 },
  });

  // defaultSettings only applies at mount (before the track loads), so turn to
  // the animal here, once BOTH the map and the track are ready.
  useEffect(() => {
    if (!mapReady || n === 0) return;
    camera.current?.setCamera({ ...globeView(pts[n - 1]), animationDuration: 700 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, pts]);

  /** Zoom to the path. The bottom padding keeps it clear of the collapsed sheet. */
  function showPath() {
    if (!bounds) return;
    // Day 1 of a replay is a single spot: centre on it instead of fitting a box.
    if (bounds.ne[0] === bounds.sw[0] && bounds.ne[1] === bounds.sw[1]) {
      camera.current?.setCamera({ centerCoordinate: bounds.ne, zoomLevel: 5, animationDuration: 700 });
      return;
    }
    camera.current?.setCamera({
      bounds,
      padding: { paddingTop: insets.top + 90, paddingBottom: height * 0.3 + 90, paddingLeft: 70, paddingRight: 70 },
      animationDuration: 700,
    });
  }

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
    // From the end: start again, close enough to watch it move.
    if (progress >= 1) {
      setProgress(0);
      showPath();
    }
    setPlaying((v) => !v);
  }

  function toggle3D() {
    const next = !tilted;
    setTilted(next);
    const tilt = () => camera.current?.setCamera({ pitch: next ? 62 : 0, animationDuration: 700 });
    if (zoomedIn || !next) return tilt();
    // Tilting the whole globe would drop the animal behind the horizon, so go to
    // the path first. Fitting it already tilted would crop the animal.
    showPath();
    setTimeout(tilt, 750);
  }

  /** Select a stop (from its pin or its timeline row) and fly the map to it. */
  function focusStop(stop: Stop) {
    setPlaying(false);
    setSelected((k) => (k === stop.n ? null : stop.n));
    if (stop.lng != null && stop.lat != null) {
      camera.current?.setCamera({ centerCoordinate: [stop.lng, stop.lat], zoomLevel: 6.5, animationDuration: 650 });
    }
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
    Share.share({ message: `Follow ${animal.name}'s real journey on Wanderling` }).catch(() => {});
  }

  const start = n > 0 ? pts[0] : null;
  const dayOf = (t: number) => (start ? Math.floor((t - start.t) / DAY_MS) + 1 : 1);
  const recordedYear = journey?.points.length ? new Date(journey.points[0].t).getFullYear() : null;

  return (
    <View style={styles.fill}>
      <MapView
        style={StyleSheet.absoluteFill}
        styleURL={skin.styleURL}
        projection={skin.projection}
        scaleBarEnabled={false}
        compassEnabled={false}
        rotateEnabled
        pitchEnabled
        logoPosition={{ top: insets.top + (replay ? 196 : 58), left: 18 }}
        attributionPosition={{ top: insets.top + (replay ? 196 : 58), left: 98 }}
        onDidFinishLoadingMap={() => setMapReady(true)}
        onCameraChanged={(s) => setZoomedIn(s.properties.zoom > OVERVIEW_ZOOM + 0.4)}
        onPress={() => setSelected(null)}
      >
        <Camera ref={camera} defaultSettings={globeView(startAt)} />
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

        {/* On the whole globe the start and the stops would pile up under the animal. */}
        {start && zoomedIn ? (
          <MarkerView coordinate={[start.lng, start.lat]} anchor={{ x: 0.5, y: 0.5 }}>
            <View style={styles.startTag}>
              <View style={styles.startDot} />
              <Text style={styles.startText}>{replay ? 'Day 1' : 'Start'}</Text>
            </View>
          </MarkerView>
        ) : null}

        {stops.map((stop) =>
          zoomedIn && stop.lng != null && stop.lat != null ? (
            <MarkerView key={stop.n} coordinate={[stop.lng, stop.lat]} anchor={{ x: 0.5, y: 1 }} allowOverlap>
              <Pressable onPress={() => focusStop(stop)} hitSlop={10} accessibilityLabel={`Stop ${stop.n}: ${stop.title}`}>
                <MapPin n={stop.n} selected={selected === stop.n} />
              </Pressable>
            </MarkerView>
          ) : null,
        )}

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
              <View style={styles.dateTag}>
                <Text style={styles.dateTagText}>{replay ? (progress >= 1 ? 'Today' : `Day ${dayOf(cur.t)}`) : shortDate(cur.t)}</Text>
              </View>
            </View>
          </MarkerView>
        ) : null}
      </MapView>

      {/* Over the map: back, today's progress, the bell; replay and 3D sit small on the right edge. */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
        <RoundButton icon="back" accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/cards'))} />
        {replay ? (
          <View style={styles.dayPill}>
            <Text style={styles.dayText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
              {replay.complete ? 'Journey complete' : `Day ${replay.day} of ${replay.totalDays}`} · {formatDistance(replay.km, units)}
            </Text>
          </View>
        ) : (
          <View style={{ flex: 1 }} />
        )}
        {adoption ? (
          <RoundButton icon={notify ? 'bell' : 'bellOff'} accessibilityLabel={notify ? 'Turn off alerts' : 'Turn on alerts'} onPress={toggleBell} />
        ) : (
          <View style={{ width: 46 }} />
        )}
      </View>

      {n > 0 && mapReady ? (
        <View style={[styles.mapControls, { top: insets.top + 64 }]} pointerEvents="box-none">
          <RoundButton
            icon={playing ? 'pause' : 'play'}
            accessibilityLabel={playing ? 'Pause replay' : replay ? 'Replay the trip so far' : 'Replay journey'}
            onPress={togglePlay}
          />
          <RoundButton label="3D" accessibilityLabel="Toggle 3D" active={tilted} onPress={toggle3D} />
        </View>
      ) : null}

      {animal ? (
        <TrackingSheet
          animal={ownershipKnown && !adoption ? animal : withReplayStats(animal, replay)}
          rank={rank}
          tab={tab}
          onTabChange={setTab}
          onOpenCard={() => router.push(`/card/${animal.id}`)}
        >
          {tab === 'about' ? (
            <AboutTab
              animal={ownershipKnown && !adoption ? animal : withReplayStats(animal, replay)}
              species={animal.species ?? null}
              journey={!ownershipKnown ? null : adoption ? (replay && journey ? { ...journey, points: pts, milestones } : null) : journey}
              partner={partner}
              adoptionId={adoption?.id ?? null}
              onShare={onShare}
            />
          ) : (
            <UpdatesTab
              header={
                replay ? (
                  <View style={styles.today}>
                    <Text style={styles.todayLine}>
                      {replay.complete
                        ? `Journey complete! Every stop of ${animal.name}'s record is on the map now.`
                        : replay.silent
                          ? "No signal for now: tags go quiet when the battery is low or the animal dives deep. It'll pick up again."
                          : since
                            ? `Since your last visit: ${formatDistance(since, units)}`
                            : `Come back tomorrow to see where ${animal.name} goes next.`}
                    </Text>
                    {recordedYear ? (
                      <Text style={styles.todayNote}>
                        Replaying {animal.name}'s real journey, recorded in {recordedYear}
                      </Text>
                    ) : null}
                    {guess || !replay.complete ? (
                      <Button
                        size="sm"
                        label={
                          guess && guess.dueT <= replay.trackTime
                            ? 'Your guess is ready!'
                            : guess
                              ? 'Your pin is in: see your guess'
                              : 'Where next? Make a guess'
                        }
                        onPress={() => router.push(`/predict/${animalId}`)}
                        style={{ alignSelf: 'flex-start', marginTop: 6 }}
                      />
                    ) : null}
                  </View>
                ) : null
              }
              animalName={animal.name}
              adoptedAt={adoption?.adopted_at ?? null}
              stops={timelineStops}
              selected={selected}
              onSelect={focusStop}
              funFacts={animal.species?.fun_facts ?? []}
              tone={animal.species?.biome ?? 'other'}
            />
          )}
        </TrackingSheet>
      ) : null}
    </View>
  );
}

function shortDate(t: number) {
  return new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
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

  startTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.card,
    borderRadius: 999,
    paddingLeft: 6,
    paddingRight: 10,
    paddingVertical: 4,
    borderBottomWidth: 3,
    borderBottomColor: line,
  },
  startDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.ink, borderWidth: 2, borderColor: colors.card },
  startText: { fontFamily: font.title, fontSize: 13, color: colors.ink },
  avatarWrap: { alignItems: 'center' },
  avatarRing: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.night,
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  avatar: { width: 54, height: 54, borderRadius: 27 },
  dateTag: { backgroundColor: colors.card, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, marginTop: -8 },
  dateTagText: { fontFamily: font.display, fontSize: 13, color: colors.ink },

  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
  },
  dayPill: {
    flex: 1,
    marginHorizontal: 10,
    height: 40,
    borderRadius: 999,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderBottomWidth: 3,
    borderBottomColor: line,
  },
  dayText: { fontFamily: font.display, fontSize: 15, color: colors.ink },
  mapControls: { position: 'absolute', right: 18, gap: 10 },
  today: {
    backgroundColor: colors.card,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 4,
    marginBottom: 14,
    borderWidth: 1.5,
    borderColor: line,
    borderBottomWidth: 4,
  },
  todayLine: { fontFamily: font.semibold, fontSize: 14, color: colors.inkSoft, lineHeight: 19 },
  todayNote: { fontFamily: font.semibold, fontSize: 13, color: colors.muted },
});
