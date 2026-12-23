import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Mapbox, { Camera, MapView, MarkerView, StyleImport } from '@rnmapbox/maps';
import { MAP_SKINS } from '@/mapSkins';
import { getStores } from '@/api';
import { Button } from '@/components/Button';
import { RoundButton } from '@/components/RoundButton';
import { Skeleton } from '@/components/Skeleton';
import { usePrefs } from '@/prefs';
import { filterStores, sortByDistance } from '@/stores';
import { Icon } from '@/components/Icon';
import { colors, font, line } from '@/theme';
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
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <View style={styles.titleRow}>
          <RoundButton icon="back" accessibilityLabel="Back" onPress={() => router.back()} />
          <Text style={styles.title}>Find a store</Text>
        </View>
        {!empty ? (
          <View style={styles.searchEdge}>
            <View style={styles.search}>
              <Icon name="search" size={20} color={colors.muted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="City, country or shop"
                placeholderTextColor={colors.muted}
                style={styles.searchInput}
                autoCorrect={false}
                returnKeyType="search"
                accessibilityLabel="Search stores"
              />
            </View>
          </View>
        ) : null}
      </View>

      {empty ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <Icon name="pin" size={34} color={colors.primary} />
          </View>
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
                <MarkerView key={s.id} coordinate={[s.lng, s.lat]} anchor={{ x: 0.5, y: 0.5 }}>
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
            ListEmptyComponent={
              loaded ? (
                <Text style={styles.noMatch}>No stores match “{query}”.</Text>
              ) : (
                <View style={{ gap: 10 }}>
                  <Skeleton height={86} round={22} />
                  <Skeleton height={86} round={22} />
                </View>
              )
            }
            renderItem={({ item }) => (
              <Pressable onPress={() => focus(item)} accessibilityRole="button" accessibilityLabel={`${item.name}, show on map`} style={styles.edge}>
                <View style={styles.row}>
                  <View style={styles.rowIcon}>
                    <Icon name="pin" size={20} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowName}>{item.name}</Text>
                    <Text style={styles.rowAddr}>{[item.address, item.city, item.country].filter(Boolean).join(', ')}</Text>
                    {center ? <Text style={styles.rowKm}>{formatDistance(item.km, units)} from the map's centre</Text> : null}
                  </View>
                  <Button
                    size="sm"
                    variant="secondary"
                    label="Directions"
                    onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${item.lat},${item.lng}`).catch(() => {})}
                  />
                </View>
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
  header: { paddingHorizontal: 18, paddingBottom: 12, gap: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  title: { fontFamily: font.display, fontSize: 32, color: colors.ink },
  searchEdge: { borderRadius: 18, backgroundColor: line, paddingBottom: 3 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, borderRadius: 18, borderWidth: 2, borderColor: line, backgroundColor: colors.card, paddingHorizontal: 14 },
  searchInput: { flex: 1, fontFamily: font.bold, fontSize: 16, color: colors.ink },
  mapWrap: { height: '40%', marginHorizontal: 18, borderRadius: 24, overflow: 'hidden', backgroundColor: colors.sandDim, borderWidth: 3, borderColor: colors.card },
  pin: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primary,
    borderWidth: 3,
    borderColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.card },
  edge: { borderRadius: 22, backgroundColor: line, paddingBottom: 3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 22, borderWidth: 1.5, borderColor: line, backgroundColor: colors.card, padding: 14 },
  rowIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' },
  rowName: { fontFamily: font.display, fontSize: 17, color: colors.ink },
  rowAddr: { fontFamily: font.semibold, fontSize: 13.5, lineHeight: 19, color: colors.inkSoft, marginTop: 1 },
  rowKm: { fontFamily: font.bold, fontSize: 12.5, color: colors.muted, marginTop: 3 },
  noMatch: { fontFamily: font.bold, fontSize: 15, color: colors.muted, textAlign: 'center', paddingVertical: 20 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 30, gap: 10 },
  emptyIcon: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontFamily: font.display, fontSize: 26, color: colors.ink, textAlign: 'center' },
  emptySub: { fontFamily: font.semibold, fontSize: 15.5, color: colors.inkSoft, textAlign: 'center', lineHeight: 22 },
});
