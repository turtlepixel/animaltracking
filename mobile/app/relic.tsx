import React, { useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getProductForSpecies } from '@/api';
import { BIOMES, biomeLabel, type BiomeId } from '@/biomes';
import { Medallion, relicTier } from '@/components/art/Medallion';
import { BiomeScene } from '@/components/art/BiomeScene';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { FadeImage } from '@/components/FadeImage';
import { ProgressBar } from '@/components/ProgressBar';
import { relicCount, relicDate } from '@/components/RelicBadge';
import { RoundButton } from '@/components/RoundButton';
import { relicRuleText } from '@/impact';
import { usePrefs } from '@/prefs';
import { colors, font, habitat } from '@/theme';
import { useImpactProgress } from '@/useImpactProgress';

/**
 * One relic, over its habitat's painting: the medallion (or the species photo
 * for a Caretaker relic), what it takes, and either when you earned it or how
 * far you are, with the step that earns it.
 */
export default function RelicCard() {
  const { biome: biomeParam, relic } = useLocalSearchParams<{ biome: string; relic: string }>();
  const biome = (BIOMES.find((b) => b.id === biomeParam)?.id ?? 'ocean') as BiomeId;
  const t = habitat[biome];
  const label = biomeLabel(biome);
  const insets = useSafeAreaInsets();
  const { units } = usePrefs();
  const { species, progress, loaded } = useImpactProgress();
  const [opening, setOpening] = useState(false);

  const bp = progress.find((p) => p.biome === biome);
  const p = [...(bp?.relics ?? []), ...(bp?.caretakers ?? [])].find((r) => r.rule.id === relic);
  const caretaker = p?.rule.kind === 'species';
  const photo = p?.rule.speciesId ? species.find((s) => s.id === p.rule.speciesId)?.hero_image : null;

  // What earns it: a Caretaker relic needs that species' keepsake; the others
  // need more animals from this habitat (distance relics grow as they travel).
  async function earnIt() {
    if (!p) return;
    if (!p.rule.speciesId) return router.replace(`/set/${biome}`);
    setOpening(true);
    try {
      const product = await getProductForSpecies(p.rule.speciesId);
      router.replace(product ? `/product/${product.id}` : `/set/${biome}`);
    } catch {
      router.replace(`/set/${biome}`);
    } finally {
      setOpening(false);
    }
  }

  return (
    <View style={[styles.fill, { backgroundColor: t.deep, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 24 }]}>
      <BiomeScene biome={biome} />
      <View style={[StyleSheet.absoluteFill, styles.shade]} />
      <RoundButton icon="close" accessibilityLabel="Close" onPress={() => router.back()} style={{ alignSelf: 'flex-start' }} />

      <View style={styles.center}>
        {p ? (
          <View style={[styles.edge, { backgroundColor: p.earned ? t.main : colors.sandEdge }]}>
            <View style={[styles.card, { borderColor: p.earned ? t.main : colors.sandEdge }]}>
              {photo ? (
                <View style={[styles.photo, { borderColor: p.earned ? t.main : colors.tan }, !p.earned && styles.faded]}>
                  <FadeImage source={{ uri: photo }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                </View>
              ) : (
                <Medallion biome={biome} tier={relicTier(p.rule.id)} earned={p.earned} size={170} />
              )}
              <Text style={[styles.kicker, { color: t.deep }]}>{caretaker ? `${label} caretaker relic` : `${label} relic`}</Text>
              <Text style={styles.title}>{p.rule.title}</Text>
              <Text style={styles.rule}>{relicRuleText(p.rule, units)}</Text>

              {p.earned ? (
                <>
                  <Chip icon="check" tone={biome} label={p.earnedAt ? `Earned ${relicDate(p.earnedAt)}` : 'Earned'} style={{ alignSelf: 'center', marginTop: 4 }} />
                  <Button
                    label="Share relic"
                    onPress={() => Share.share({ message: `I earned the ${p.rule.title} relic on Wanderling` }).catch(() => {})}
                    style={styles.cta}
                  />
                </>
              ) : (
                <>
                  <View style={styles.progress}>
                    <ProgressBar value={Math.min(1, p.current / p.rule.target)} color={t.main} track={t.tint} height={12} />
                    <Text style={styles.count}>{relicCount(p, units)}</Text>
                  </View>
                  <Button
                    label={caretaker ? 'Find this keepsake' : `Collect more ${label.toLowerCase()} animals`}
                    loading={opening}
                    onPress={earnIt}
                    style={styles.cta}
                  />
                </>
              )}
            </View>
          </View>
        ) : loaded ? (
          <View style={styles.missing}>
            <Text style={styles.title}>This relic doesn't exist.</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, paddingHorizontal: 18, overflow: 'hidden' },
  shade: { backgroundColor: 'rgba(10,31,51,0.35)' },
  center: { flex: 1, justifyContent: 'center' },
  edge: { borderRadius: 30, paddingBottom: 5 },
  card: { borderRadius: 30, borderWidth: 2, backgroundColor: colors.card, paddingHorizontal: 22, paddingTop: 26, paddingBottom: 20, alignItems: 'center', gap: 6 },
  photo: { width: 170, height: 170, borderRadius: 85, borderWidth: 6, overflow: 'hidden', backgroundColor: colors.tan },
  faded: { opacity: 0.55 },
  kicker: { fontFamily: font.extrabold, fontSize: 14, marginTop: 12 },
  title: { fontFamily: font.display, fontSize: 30, color: colors.ink, textAlign: 'center' },
  rule: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: colors.inkSoft, textAlign: 'center' },
  progress: { alignSelf: 'stretch', gap: 6, marginTop: 8 },
  count: { fontFamily: font.bold, fontSize: 14, color: colors.inkSoft, textAlign: 'center' },
  cta: { alignSelf: 'stretch', marginTop: 12 },
  missing: { backgroundColor: colors.card, borderRadius: 30, padding: 24 },
});
