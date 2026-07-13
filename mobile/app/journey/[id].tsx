import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Slider from '@react-native-community/slider';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { getAnimal, getJourney } from '@/api';
import { colors, font, radius } from '@/theme';
import type { Animal, Journey } from '@/types';

const W = 380;
const H = 460;
const PAD = 56;

export default function JourneyMap() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [journey, setJourney] = useState<Journey | null>(null);
  const [animal, setAnimal] = useState<Animal | null>(null);
  const [progress, setProgress] = useState(1); // 0..1 along the track
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    getJourney(String(id)).then(setJourney).catch(() => {});
    getAnimal(String(id)).then(setAnimal).catch(() => {});
  }, [id]);

  // Project lng/lat into the SVG box with uniform scaling.
  const projected = useMemo(() => {
    const pts = journey?.points ?? [];
    if (pts.length === 0) return [];
    const lngs = pts.map((p) => p.lng);
    const lats = pts.map((p) => p.lat);
    const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
    const minLat = Math.min(...lats), maxLat = Math.max(...lats);
    const spanLng = Math.max(0.0001, maxLng - minLng);
    const spanLat = Math.max(0.0001, maxLat - minLat);
    const scale = Math.min((W - 2 * PAD) / spanLng, (H - 2 * PAD) / spanLat);
    const offX = (W - spanLng * scale) / 2;
    const offY = (H - spanLat * scale) / 2;
    return pts.map((p) => ({
      x: offX + (p.lng - minLng) * scale,
      y: offY + (maxLat - p.lat) * scale, // invert: north = up
      km: p.km,
      t: p.t,
    }));
  }, [journey]);

  const n = projected.length;
  const cursor = n > 0 ? progress * (n - 1) : 0;
  const idx = Math.floor(cursor);
  const frac = cursor - idx;
  const cur = useMemo(() => {
    if (n === 0) return null;
    const a = projected[Math.min(idx, n - 1)];
    const b = projected[Math.min(idx + 1, n - 1)];
    return {
      x: a.x + (b.x - a.x) * frac,
      y: a.y + (b.y - a.y) * frac,
      km: Math.round(a.km + (b.km - a.km) * frac),
    };
  }, [projected, idx, frac, n]);

  const fullPath = useMemo(
    () => (projected.length ? 'M' + projected.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' L ') : ''),
    [projected],
  );
  const donePath = useMemo(() => {
    if (n === 0) return '';
    const upto = projected.slice(0, idx + 1).map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
    if (cur) upto.push(`${cur.x.toFixed(1)} ${cur.y.toFixed(1)}`);
    return 'M' + upto.join(' L ');
  }, [projected, idx, cur, n]);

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
    <LinearGradient colors={[colors.ocean, colors.oceanDeep]} style={styles.fill}>
      <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={styles.map}>
        {fullPath ? <Path d={fullPath} stroke="rgba(232,223,200,0.35)" strokeWidth={3} strokeDasharray="2 10" fill="none" strokeLinecap="round" /> : null}
        {donePath ? <Path d={donePath} stroke={colors.gold} strokeWidth={3.5} fill="none" strokeLinecap="round" /> : null}
        {projected[0] ? <Circle cx={projected[0].x} cy={projected[0].y} r={6} fill={colors.ocean} stroke={colors.sand} strokeWidth={3} /> : null}
        {cur ? <Circle cx={cur.x} cy={cur.y} r={7} fill={colors.gold} stroke="rgba(242,193,78,0.35)" strokeWidth={5} /> : null}
      </Svg>

      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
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

        <ScrollView style={{ maxHeight: 180 }} contentContainerStyle={{ paddingTop: 8 }}>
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
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  map: { position: 'absolute', top: 60, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  hBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(14,24,16,0.45)', alignItems: 'center', justifyContent: 'center' },
  hBtnText: { color: colors.onDark, fontSize: 26, fontFamily: font.bold, marginTop: -4 },
  hPill: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999, backgroundColor: 'rgba(14,24,16,0.45)' },
  hPillText: { color: colors.onDark, fontFamily: font.extrabold, fontSize: 14 },
  hKm: { color: '#9FC4CE', fontFamily: font.extrabold, fontSize: 12 },
  sheet: {
    marginTop: 'auto',
    backgroundColor: colors.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 22,
    paddingTop: 14,
  },
  grab: { width: 40, height: 5, borderRadius: 999, backgroundColor: 'rgba(34,48,30,0.15)', alignSelf: 'center', marginBottom: 14 },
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
