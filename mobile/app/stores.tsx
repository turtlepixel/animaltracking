import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Mapbox, { Camera, MapView, MarkerView, StyleImport } from '@rnmapbox/maps';
import { MAP_SKINS } from '@/mapSkins';
import { getStores } from '@/api';
import { Button } from '@/components/Button';
import { usePrefs } from '@/prefs';
import { filterStores, sortByDistance } from '@/stores';
import { Icon } from '@/components/Icon';
import { colors, font, radius } from '@/theme';
import type { Store } from '@/types';
import { formatDistance } from '@/units';

Mapbox.setAccessToken(process.env.EXPO_PUBLIC_MAPBOX_TOKEN ?? null);

/**
 * Store locator: a map with a pin per retailer and a list ordered by distance
 * from the map's centre. Pan the map to "search" an area — no location
 * permission needed.
 */
export default function StoreLocator() {
  const insets = useSafeAreaInsets();
  const { units } = usePrefs();
  const camera = useRef<Camera>(null);
  const [stores, setStores] = useState<Store[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState('');
  const [center, setCenter] = useState<{ lat: number; lng: number } | null>(null);
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    getStores()
      .then(setStores)
      .catch(() => setStores([])) // before migration 0013 there is no table: same as no stores
      .finally(() => setLoaded(true));
  }, []);

  const matches = useMemo(() => filterStores(stores, query), [stores, query]);
  const ordered = useMemo(() => {
    const from = center ?? (matches[0] ? { lat: matches[0].lat, lng: matches[0].lng } : { lat: 0, lng: 0 });
    return sortByDistance(matches, from);
  }, [matches, center]);

  // Frame all matching stores once the map is up.
  useEffect(() => {
    if (!mapReady || matches.length === 0) return;
    if (matches.length === 1) {
      camera.current?.setCamera({ centerCoordinate: [matches[0].lng, matches[0].lat], zoomLevel: 11, animationDuration: 600 });
      return;
    }
    const lngs = matches.map((s) => s.lng);
    const lats = matches.map((s) => s.lat);
    camera.current?.fitBounds([Math.max(...lngs), Math.max(...lats)], [Math.min(...lngs), Math.min(...lats)], 50, 600);
  }, [mapReady, matches]);

  function focus(s: Store) {
    camera.current?.setCamera({ centerCoordinate: [s.lng, s.lat], zoomLevel: 13, animationDuration: 700 });
  }

  const empty = loaded && stores.length === 0;

  return (
    <View style={styles.fill}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable style={styles.back} onPress={() => router.back()} accessibilityLabel="Back">
          <Icon name="back" size={22} color={colors.onDark} />
        </Pressable>
        <Text style={styles.title}>Find a store</Text>
        {!empty ? (
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search by city, country or shop"
            placeholderTextColor={colors.onDarkFaint}
            style={styles.search}
            autoCorrect={false}
            returnKeyType="search"
          />
        ) : null}
      </View>

      {empty ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>We're not in shops yet</Text>
          <Text style={styles.emptySub}>Every keepsake is available online, with a real animal to follow inside.</Text>
          <Button label="Shop online" onPress={() => router.replace('/shop')} style={{ alignSelf: 'stretch', marginTop: 8 }} />
        </View>
      ) : (
        <>
          <View style={styles.mapWrap}>
            <MapView
              style={StyleSheet.absoluteFill}
              styleURL="mapbox://styles/mapbox/standard"
              scaleBarEnabled={false}
              compassEnabled={false}
              logoPosition={{ bottom: 8, left: 8 }}
              attributionPosition={{ bottom: 8, left: 90 }}
              onDidFinishLoadingMap={() => setMapReady(true)}
              onMapIdle={(state) => {
                const c = state?.properties?.center;
                if (Array.isArray(c) && c.length === 2) setCenter({ lng: c[0], lat: c[1] });
              }}
            >
              <Camera ref={camera} defaultSettings={{ centerCoordinate: [15, 45], zoomLevel: 2.5 }} />
              <StyleImport id="basemap" existing config={{ ...MAP_SKINS.classic.basemap, showPlaceLabels: true }} />
              {matches.map((s) => (
                <MarkerView key={s.id} coordinate={[s.lng, s.lat]} anchor={{ x: 0.5, y: 1 }}>
                  <Pressable onPress={() => focus(s)} hitSlop={8} accessibilityLabel={s.name}>
                    <View style={styles.pin}>
                      <View style={styles.pinDot} />
                    </View>
                  </Pressable>
                </MarkerView>
              ))}
            </MapView>
          </View>

          <FlatList
            data={ordered}
            keyExtractor={(s) => s.id}
            contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24, gap: 10 }}
            ListEmptyComponent={loaded ? <Text style={styles.noMatch}>No stores match “{query}”.</Text> : null}
            renderItem={({ item }) => (
              <Pressable style={styles.row} onPress={() => focus(item)}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowName}>{item.name}</Text>
                  <Text style={styles.rowAddr}>{[item.address, item.city, item.country].filter(Boolean).join(', ')}</Text>
                  {center ? <Text style={styles.rowKm}>{formatDistance(item.km, units)} from map centre</Text> : null}
                </View>
                <Pressable
                  style={styles.dirBtn}
                  onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${item.lat},${item.lng}`).catch(() => {})}
                  accessibilityLabel={`Directions to ${item.name}`}
                >
                  <Text style={styles.dirText}>Directions</Text>
                </Pressable>
              </Pressable>
            )}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  header: { backgroundColor: colors.night, paddingHorizontal: 20, paddingBottom: 16 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,246,234,0.12)', alignItems: 'center', justifyContent: 'center' },
  backText: { color: colors.onDark, fontSize: 26, fontFamily: font.bold, marginTop: -4 },
  title: { fontFamily: font.display, fontSize: 28, color: colors.onDark, marginTop: 10 },
  search: {
    marginTop: 12,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.night2,
    paddingHorizontal: 16,
    fontFamily: font.bold,
    fontSize: 15,
    color: colors.onDark,
  },
  mapWrap: { height: '45%', backgroundColor: colors.sandDim },
  pin: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.primary, borderWidth: 3, borderColor: colors.onDark, alignItems: 'center', justifyContent: 'center' },
  pinDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.onDark },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: radius.lg, backgroundColor: colors.card, padding: 14 },
  rowName: { fontFamily: font.black, fontSize: 15, color: colors.ink },
  rowAddr: { fontFamily: font.semibold, fontSize: 12.5, color: colors.inkSoft, marginTop: 2 },
  rowKm: { fontFamily: font.bold, fontSize: 12, color: colors.muted, marginTop: 4 },
  dirBtn: { borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.primary, paddingHorizontal: 12, paddingVertical: 7 },
  dirText: { fontFamily: font.black, fontSize: 12.5, color: colors.primary },
  noMatch: { fontFamily: font.bold, fontSize: 14, color: colors.muted, textAlign: 'center', paddingVertical: 20 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 36, gap: 8 },
  emptyTitle: { fontFamily: font.black, fontSize: 22, color: colors.ink, textAlign: 'center' },
  emptySub: { fontFamily: font.semibold, fontSize: 14.5, color: colors.muted, textAlign: 'center', lineHeight: 21 },
});
