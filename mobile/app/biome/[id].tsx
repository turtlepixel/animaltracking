import React, { useEffect, useMemo, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { getPartners } from '@/api';
import { BIOMES, biomeLabel, type BiomeId } from '@/biomes';
import { RelicBadge } from '@/components/RelicBadge';
import { Icon } from '@/components/Icon';
import { FadeImage } from '@/components/FadeImage';
import { BiomeScene } from '@/components/art/BiomeScene';
import { LinearGradient } from 'expo-linear-gradient';
import { biome as biomeColor, biomeDeep, colors, font, radius } from '@/theme';
import type { Partner } from '@/types';
import { useImpactProgress } from '@/useImpactProgress';

type PageMode = 'progress' | 'achievements';

const LEVELS = [1, 2, 3, 4, 5, 6];
const NODE = 64;
const STEP_Y = 120;

export default function BiomePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const biome = (BIOMES.find((b) => b.id === id)?.id ?? 'ocean') as BiomeId;
  const label = biomeLabel(biome);
  const tint = biomeColor[biome];
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { adoptions, species, progress } = useImpactProgress();
  const [view, setView] = useState<PageMode>('progress');
  const [openLevel, setOpenLevel] = useState<number | null>(null);
  const [partners, setPartners] = useState<Partner[]>([]);

  useEffect(() => {
    getPartners().then(setPartners).catch(() => {});
  }, []);

  const bp = progress.find((p) => p.biome === biome);
  const level = bp?.level ?? 1;
  const biomeSpecies = useMemo(() => species.filter((s) => s.biome === biome), [species, biome]);
  const biomePartners = useMemo(() => {
    const ids = new Set(biomeSpecies.map((s) => s.id));
    return partners.filter((p) => (p.species_ids ?? []).some((sid) => ids.has(sid)));
  }, [partners, biomeSpecies]);

  const openRelic = (ruleId: string) => router.push(`/relic?biome=${biome}&relic=${encodeURIComponent(ruleId)}`);

  // Level path geometry: nodes alternate left/right down the page.
  const pathW = width - 44;
  const nodes = LEVELS.map((n, i) => ({ n, x: i % 2 === 0 ? pathW * 0.28 : pathW * 0.72, y: 50 + i * STEP_Y }));
  const pathD = nodes
    .map((p, i) => {
      if (i === 0) return `M ${p.x} ${p.y}`;
      const prev = nodes[i - 1];
      const midY = (prev.y + p.y) / 2;
      return `C ${prev.x} ${midY} ${p.x} ${midY} ${p.x} ${p.y}`;
    })
    .join(' ');

  return (
    <View style={styles.fill}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 110 }}>
        <View style={[styles.header, { backgroundColor: tint, paddingTop: insets.top + 8 }]}>
          <BiomeScene biome={biome} />
          {/* Darken the top, where the title sits, whatever the artwork. */}
          <LinearGradient colors={[`${biomeDeep[biome]}EE`, `${biomeDeep[biome]}88`, `${biomeDeep[biome]}00`]} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
          <Pressable style={styles.back} onPress={() => router.back()} accessibilityLabel="Back">
            <Icon name="back" size={22} color={colors.onDark} />
          </Pressable>
          <Text style={styles.title}>{label}</Text>
          <Text style={styles.subtitle}>Level {level}</Text>
          <Svg style={styles.wave} width="100%" height={26} viewBox="0 0 400 26" preserveAspectRatio="none">
            <Path d="M0 10 C 70 26, 140 26, 200 12 S 330 0, 400 14 L 400 26 L 0 26 Z" fill={colors.cream} />
          </Svg>
        </View>

        {view === 'progress' ? (
          <View style={{ height: 50 + (LEVELS.length - 1) * STEP_Y + 70, marginHorizontal: 22 }}>
            <Svg width={pathW} height={50 + (LEVELS.length - 1) * STEP_Y + 50} style={StyleSheet.absoluteFill}>
              <Path d={pathD} fill="none" stroke={tint} strokeWidth={4} strokeDasharray="10 10" strokeLinecap="round" />
            </Svg>
            {nodes.map(({ n, x, y }) => {
              const reached = level >= n;
              return (
                <Pressable
                  key={n}
                  style={[styles.node, { left: x - NODE / 2, top: y - NODE / 2, borderColor: tint }, reached && { backgroundColor: tint }]}
                  onPress={() => setOpenLevel(n)}
                  accessibilityLabel={`Level ${n}${reached ? ', reached' : ', locked'}`}
                >
                  {reached ? <Text style={styles.nodeText}>{n}</Text> : <Lock color={tint} />}
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View style={styles.achievements}>
            <Text style={styles.h2}>Animals</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
              {biomeSpecies.length === 0 ? <Text style={styles.muted}>No species in this biome yet.</Text> : null}
              {biomeSpecies.map((s) => {
                const n = adoptions.filter((a) => (a.animal?.species?.id ?? a.animal?.species_id) === s.id).length;
                return (
                  <Pressable key={s.id} style={styles.animal} onPress={() => openRelic(`${biome}-caretaker-${s.id}`)}>
                    <View style={[styles.animalCircle, { borderColor: n > 0 ? tint : colors.faint }, n === 0 && { opacity: 0.55 }]}>
                      {s.hero_image ? <FadeImage source={{ uri: s.hero_image }} style={styles.animalPhoto} resizeMode="cover" /> : null}
                    </View>
                    <Text style={styles.animalName} numberOfLines={1}>
                      {s.common_name}
                    </Text>
                    <Text style={styles.muted}>{n} collected</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={[styles.h2, { marginTop: 26 }]}>Relics</Text>
            {[bp?.relics.slice(0, 3) ?? [], bp?.relics.slice(3, 6) ?? []].map((row, r) => (
              <View key={r} style={styles.relicRow}>
                {row.map((p, i) => (
                  <React.Fragment key={p.rule.id}>
                    {i > 0 ? <Icon name="chevron" size={18} color={colors.faint} /> : null}
                    <RelicBadge progress={p} tint={tint} onPress={() => openRelic(p.rule.id)} />
                  </React.Fragment>
                ))}
              </View>
            ))}

            {biomePartners.length > 0 ? (
              <>
                <Text style={[styles.h2, { marginTop: 26 }]}>Non-profit partners</Text>
                <View style={styles.partners}>
                  {biomePartners.map((p) => (
                    <View key={p.id} style={styles.partner}>
                      {p.logo_url ? (
                        <FadeImage source={{ uri: p.logo_url }} style={styles.partnerLogo} resizeMode="contain" />
                      ) : (
                        <Text style={styles.partnerName}>{p.name}</Text>
                      )}
                    </View>
                  ))}
                </View>
              </>
            ) : null}
          </View>
        )}
      </ScrollView>

      {/* Floating view switch */}
      <View style={[styles.switch, { bottom: insets.bottom + 20 }]}>
        {(['progress', 'achievements'] as const).map((v) => (
          <Pressable key={v} style={[styles.switchItem, view === v && { backgroundColor: tint }]} onPress={() => setView(v)}>
            <Text style={[styles.switchText, view === v && styles.switchTextOn]}>{v === 'progress' ? 'Progress' : 'Achievements'}</Text>
          </Pressable>
        ))}
      </View>

      <Modal transparent visible={openLevel != null} animationType="fade" onRequestClose={() => setOpenLevel(null)}>
        <Pressable style={styles.backdrop} onPress={() => setOpenLevel(null)}>
          {openLevel != null ? (
            <View style={styles.rewardCard}>
              <Text style={styles.rewardKicker}>Level {openLevel} reward</Text>
              <Text style={styles.rewardTitle}>{openLevel === 2 ? `${label} map skin` : 'More rewards coming soon'}</Text>
              {openLevel === 2 && level >= 2 ? <Text style={styles.rewardBody}>Unlocked. Choose it in Map settings.</Text> : null}
              {level < openLevel ? (
                <View style={styles.rewardLock}>
                  <Lock color={colors.muted} />
                  <Text style={styles.muted}>Reach level {openLevel} to unlock</Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </Pressable>
      </Modal>
    </View>
  );
}

function Lock({ color }: { color: string }) {
  return (
    <Svg width={20} height={22} viewBox="0 0 20 22">
      <Rect x={2} y={9} width={16} height={12} rx={3} fill={color} />
      <Path d="M6 9V6a4 4 0 018 0v3" fill="none" stroke={color} strokeWidth={2.4} />
      <Circle cx={10} cy={15} r={1.8} fill={colors.card} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  header: { paddingHorizontal: 22, paddingBottom: 70, overflow: 'hidden' },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.2)', alignItems: 'center', justifyContent: 'center' },
  backText: { color: colors.onDark, fontSize: 26, fontFamily: font.bold, marginTop: -4 },
  title: { fontFamily: font.display, fontSize: 34, color: colors.onDark, marginTop: 14 },
  subtitle: { fontFamily: font.extrabold, fontSize: 14, color: colors.onDarkSoft, marginTop: 2 },
  wave: { position: 'absolute', left: 0, right: 0, bottom: -1 },
  node: {
    position: 'absolute',
    width: NODE,
    height: NODE,
    borderRadius: NODE / 2,
    borderWidth: 4,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeText: { fontFamily: font.black, fontSize: 24, color: colors.onDark },
  achievements: { paddingHorizontal: 22, paddingTop: 8 },
  h2: { fontFamily: font.black, fontSize: 20, color: colors.ink, marginBottom: 12 },
  muted: { fontFamily: font.bold, fontSize: 12, color: colors.muted },
  animal: { width: 86, alignItems: 'center' },
  animalCircle: { width: 72, height: 72, borderRadius: 36, borderWidth: 3, overflow: 'hidden', backgroundColor: colors.sandDim },
  animalPhoto: { width: '100%', height: '100%' },
  animalName: { fontFamily: font.black, fontSize: 12, color: colors.ink, marginTop: 6 },
  relicRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  chev: { fontFamily: font.bold, fontSize: 22, color: colors.faint, marginTop: -40 },
  partners: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  partner: { minWidth: 120, minHeight: 64, borderRadius: radius.md, backgroundColor: colors.card, padding: 12, alignItems: 'center', justifyContent: 'center' },
  partnerLogo: { width: 110, height: 50 },
  partnerName: { fontFamily: font.black, fontSize: 13, color: colors.ink, textAlign: 'center' },
  switch: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: 999,
    padding: 4,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  switchItem: { paddingHorizontal: 20, paddingVertical: 11, borderRadius: 999 },
  switchText: { fontFamily: font.extrabold, fontSize: 14, color: colors.inkSoft },
  switchTextOn: { color: colors.onDark },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: 32 },
  rewardCard: { alignSelf: 'stretch', backgroundColor: colors.card, borderRadius: radius.xl, padding: 24, alignItems: 'center', gap: 8 },
  rewardKicker: { fontFamily: font.extrabold, fontSize: 12, letterSpacing: 1.2, color: colors.muted, textTransform: 'uppercase' },
  rewardTitle: { fontFamily: font.black, fontSize: 22, color: colors.ink, textAlign: 'center' },
  rewardBody: { fontFamily: font.bold, fontSize: 14, color: colors.primary, textAlign: 'center' },
  rewardLock: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
});
