import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Mapbox, { Atmosphere, Camera, LineLayer, MapView, MarkerView, ShapeSource, StyleImport } from '@rnmapbox/maps';
import type { BasemapConfig } from '@/mapSkins';
import type { GlobePoint } from '@/api';
import { SpeciesGlyph } from '@/components/SpeciesGlyph';
import { haptic } from '@/haptics';
import type { GlyphKey } from '@/speciesGlyph';
import { colors, font } from '@/theme';

// pk.… public token — safe to embed; billing is by monthly active users.
Mapbox.setAccessToken(process.env.EXPO_PUBLIC_MAPBOX_TOKEN ?? null);

const COLOR: Record<string, string> = { sea: '#39D5C8', land: '#F2C14E', air: '#9AD0EC' };

// Auto-spin only while zoomed out enough to see the whole globe. Once the user
// zooms past this level, spinning stops. Higher = keeps spinning when closer.
const SPIN_MAX_ZOOM = 2.6;

// The whole globe, with a little sky around it on a phone-width screen.
const OVERVIEW_ZOOM = 1;
/** Facing this animal, but near the equator: Mapbox draws the globe bigger the closer to a pole you look. */
const overviewCenter = (p: GlobePoint): [number, number] => [p.lng!, Math.max(-25, Math.min(25, p.lat!))];

// How long the fly-in to a tapped animal takes before tracking opens.
const FLY_MS = 1300;

export type GlobeProjection = 'globe' | 'mercator';

/**
 * Native Mapbox globe (no WebView). 3D globe projection with satellite tiles,
 * a photo-avatar marker per unlocked animal at its last-known position, and a
 * great-circle arc back to where it was tagged.
 * Tapping a marker flies the camera in to the animal with a "Loading…" pill,
 * then calls `onSelect` so the tracking screen opens already zoomed in; the
 * globe quietly zooms back out behind it for when you return.
 *
 * `styleURL` / `projection` switch the visual view; `spin` auto-rotates the
 * globe (pausing while the user is interacting).
 */
export function Globe({
  points,
  onSelect,
  styleURL = 'mapbox://styles/mapbox/standard-satellite',
  basemap,
  logoTop = 110,
  projection = 'globe',
  spin = true,
  focusAnimalId,
  glyphFor,
}: {
  points: GlobePoint[];
  onSelect?: (animalId: string) => void;
  styleURL?: string;
  /** Standard-style config (labels, colours); see mapSkins.ts. */
  basemap?: BasemapConfig;
  /** Mapbox requires its logo on the map; we tuck it under the header. */
  logoTop?: number;
  projection?: GlobeProjection;
  spin?: boolean;
  /** Fly the camera to this animal's marker whenever it changes. */
  focusAnimalId?: string;
  /** Species silhouette shown in each marker name pill. */
  glyphFor?: (p: GlobePoint) => GlyphKey;
}) {
  const pts = useMemo(
    () => points.filter((p) => p.lat != null && p.lng != null),
    [points],
  );
  const [flying, setFlying] = useState<string | null>(null);

  function onMarkerPress(id: string) {
    const p = pts.find((x) => x.animal_id === id);
    if (flying || !p) return;
    setFlying(id);
    haptic('light');
    moveCamera({ centerCoordinate: [p.lng!, p.lat!], zoomLevel: 4.6, animationDuration: FLY_MS, animationMode: 'flyTo' });
    setTimeout(() => {
      onSelect?.(id);
      // Behind the tracking screen, settle back to the whole-globe view.
      setTimeout(() => {
        setFlying(null);
        moveCamera({ centerCoordinate: overviewCenter(p), zoomLevel: OVERVIEW_ZOOM, animationDuration: 0 });
      }, 700);
    }, FLY_MS + 150);
  }

  // One great-circle LineString per animal (tagged → last known).
  const arcs = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: pts
        .filter((p) => p.from_lat != null && p.from_lng != null)
        .map((p) => ({
          type: 'Feature' as const,
          properties: { color: COLOR[p.category] ?? '#F2C14E' },
          geometry: {
            type: 'LineString' as const,
            coordinates: greatCircle(p.from_lng!, p.from_lat!, p.lng!, p.lat!),
          },
        })),
    }),
    [pts],
  );

  const center: [number, number] = pts.length ? overviewCenter(pts[0]) : [-40, 20];

  // Auto-spin: nudge the camera's longitude on a timer, pausing while the user
  // is dragging. camPos tracks the live camera so spin resumes from wherever
  // the user left it (preserving their zoom, since we omit zoomLevel).
  const cameraRef = useRef<any>(null);
  const interacting = useRef(false);
  const zoom = useRef(OVERVIEW_ZOOM);
  const camPos = useRef({ lng: center[0], lat: center[1] });
  // While a camera move we started is still animating, the spin must not touch
  // the camera: each spin step replaces the move, which stops it a fraction of
  // a second in (the globe would barely turn toward the animal).
  const holdUntil = useRef(0);
  const [mapReady, setMapReady] = useState(false);

  function moveCamera(settings: { centerCoordinate: [number, number]; zoomLevel: number; animationDuration: number; animationMode?: string }) {
    if (!cameraRef.current) return;
    holdUntil.current = Date.now() + settings.animationDuration + 250;
    camPos.current = { lng: settings.centerCoordinate[0], lat: settings.centerCoordinate[1] };
    zoom.current = settings.zoomLevel;
    cameraRef.current.setCamera(settings);
  }

  useEffect(() => {
    if (!spin) return;
    const id = setInterval(() => {
      // Pause while the user drags, while one of our camera moves runs, and
      // once zoomed in past the threshold.
      if (interacting.current || Date.now() < holdUntil.current || zoom.current > SPIN_MAX_ZOOM || !cameraRef.current) return;
      let lng = camPos.current.lng + 0.25;
      if (lng > 180) lng -= 360;
      camPos.current.lng = lng;
      cameraRef.current.setCamera({
        centerCoordinate: [lng, camPos.current.lat],
        animationDuration: 100,
        animationMode: 'linear',
      });
    }, 100);
    return () => clearInterval(id);
  }, [spin]);

  // Turn the globe to the focused animal. Zooming in past SPIN_MAX_ZOOM also
  // parks the auto-spin on it. With none focused, the first load turns the
  // whole globe to the side your animals are on. Waits for the map, since a
  // camera set before the map has loaded is dropped.
  const turned = useRef(false);
  useEffect(() => {
    if (!mapReady || !pts.length) return;
    const first = !turned.current;
    turned.current = true;
    const p = pts.find((x) => x.animal_id === focusAnimalId);
    if (p) moveCamera({ centerCoordinate: [p.lng!, p.lat!], zoomLevel: 3, animationDuration: 1400, animationMode: 'flyTo' });
    else if (first) moveCamera({ centerCoordinate: center, zoomLevel: OVERVIEW_ZOOM, animationDuration: 1400 });
  }, [focusAnimalId, pts, mapReady]);

  const onCameraChanged = (state: any) => {
    interacting.current = !!state?.gestures?.isGestureActive;
    const c = state?.properties?.center;
    if (Array.isArray(c) && c.length === 2) {
      camPos.current.lng = c[0];
      camPos.current.lat = c[1];
    }
    if (typeof state?.properties?.zoom === 'number') zoom.current = state.properties.zoom;
  };

  return (
    <MapView
      style={styles.fill}
      styleURL={styleURL}
      projection={projection}
      scaleBarEnabled={false}
      compassEnabled={false}
      pitchEnabled={false}
      rotateEnabled={false}
      gestureSettings={{
        panDecelerationFactor: 0, // glide after a flick: 0 = stops dead, higher = slides longer
        zoomAnimationAmount: 1.0, // double-tap zoom step size (Android)
        quickZoomEnabled: true, // one-finger double-tap-drag to zoom
        pinchPanEnabled: true, // allow panning during a pinch
      }}
      onCameraChanged={onCameraChanged}
      onDidFinishLoadingMap={() => setMapReady(true)}
      logoPosition={{ top: logoTop, left: 14 }}
      attributionPosition={{ top: logoTop, left: 96 }}
    >
      {basemap ? <StyleImport id="basemap" existing config={basemap} /> : null}
      <Camera
        ref={cameraRef}
        defaultSettings={{ centerCoordinate: center, zoomLevel: OVERVIEW_ZOOM }}
        minZoomLevel={0.8}
        maxZoomLevel={20}
      />

      {/* Atmosphere / space glow around the globe (restores the three.js halo look) */}
      <Atmosphere
        style={{
          color: 'rgb(24, 64, 70)', // fog color near the horizon
          highColor: 'rgb(70, 190, 180)', // upper-atmosphere teal glow
          horizonBlend: 0.08, // how far the glow bleeds up from the rim
          spaceColor: 'rgb(6, 14, 22)', // background "space"
          starIntensity: 0.2, // faint stars
        }}
      />

      <ShapeSource id="journey-arcs" shape={arcs}>
        <LineLayer
          id="journey-arcs-line"
          style={{
            lineColor: ['get', 'color'],
            lineWidth: 2.5,
            lineDasharray: [1, 1.6],
            lineCap: 'round',
            lineOpacity: 0.9,
          }}
        />
      </ShapeSource>

      {pts.map((p) => {
        const on = flying === p.animal_id;
        return (
          <MarkerView key={p.animal_id} coordinate={[p.lng!, p.lat!]} anchor={{ x: 0.5, y: 0.5 }} allowOverlap>
            <Pressable style={styles.pin} onPress={() => onMarkerPress(p.animal_id)} hitSlop={8} accessibilityLabel={on ? `Track ${p.name}` : p.name}>
              <View style={[styles.trackPill, !on && styles.hidden]}>
                <Text style={styles.trackText}>Loading…</Text>
              </View>
              <View style={[styles.bubble, on && styles.bubbleOn]}>
                {p.hero_image ? <Image source={{ uri: p.hero_image }} resizeMode="cover" style={styles.photo} /> : null}
              </View>
              <View style={styles.namePill}>
                {glyphFor ? <SpeciesGlyph glyph={glyphFor(p)} size={14} color={colors.ink} bg={colors.card} /> : null}
                <Text style={styles.name} numberOfLines={1}>
                  {p.name}
                </Text>
              </View>
            </Pressable>
          </MarkerView>
        );
      })}
    </MapView>
  );
}

/** Great-circle interpolation (spherical linear) between two lng/lat points. */
function greatCircle(
  fromLng: number,
  fromLat: number,
  toLng: number,
  toLat: number,
  segments = 48,
): [number, number][] {
  const rad = (d: number) => (d * Math.PI) / 180;
  const deg = (r: number) => (r * 180) / Math.PI;
  const toVec = (lng: number, lat: number): [number, number, number] => [
    Math.cos(rad(lat)) * Math.cos(rad(lng)),
    Math.cos(rad(lat)) * Math.sin(rad(lng)),
    Math.sin(rad(lat)),
  ];
  const a = toVec(fromLng, fromLat);
  const b = toVec(toLng, toLat);
  const dot = Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const omega = Math.acos(dot);
  if (omega < 1e-6) {
    return [
      [fromLng, fromLat],
      [toLng, toLat],
    ];
  }
  const sinOmega = Math.sin(omega);
  const coords: [number, number][] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const A = Math.sin((1 - t) * omega) / sinOmega;
    const B = Math.sin(t * omega) / sinOmega;
    const x = A * a[0] + B * b[0];
    const y = A * a[1] + B * b[1];
    const z = A * a[2] + B * b[2];
    coords.push([deg(Math.atan2(y, x)), deg(Math.asin(Math.min(1, Math.max(-1, z))))]);
  }
  return coords;
}

// Styles for the avatar marker: "Loading…" pill, photo circle, name pill.
const styles = StyleSheet.create({
  fill: { flex: 1 },
  pin: { alignItems: 'center' },
  trackPill: { backgroundColor: colors.primary, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 4 },
  trackText: { fontFamily: font.title, fontSize: 12, color: colors.onDark },
  // Keeps the marker's size constant so its anchor doesn't jump on select.
  hidden: { opacity: 0 },
  bubble: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: colors.card,
    backgroundColor: colors.night3,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  bubbleOn: { borderColor: colors.gold },
  photo: { width: '100%', height: '100%' },
  namePill: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 3, backgroundColor: colors.card, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, maxWidth: 120 },
  name: { fontFamily: font.title, fontSize: 12, color: colors.ink },
});
