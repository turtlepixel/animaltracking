import React from 'react';
import { Image, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BIOMES, type BiomeId } from '@/biomes';
import { Button } from '@/components/Button';
import { relicCount, relicDate } from '@/components/RelicBadge';
import { relicRuleText } from '@/impact';
import { usePrefs } from '@/prefs';
import { Icon } from '@/components/Icon';
import { FadeImage } from '@/components/FadeImage';
import { Medallion, relicTier } from '@/components/art/Medallion';
import { BiomeScene } from '@/components/art/BiomeScene';
import { biome as biomeColor, colors, font } from '@/theme';
import { useImpactProgress } from '@/useImpactProgress';

/** Full-screen card for one relic: art, rule, and earned date or progress. */
export default function RelicCard() {
  const { biome: biomeParam, relic } = useLocalSearchParams<{ biome: string; relic: string }>();
  const biome = (BIOMES.find((b) => b.id === biomeParam)?.id ?? 'ocean') as BiomeId;
  const insets = useSafeAreaInsets();
  const { units } = usePrefs();
  const { species, progress, loaded } = useImpactProgress();

  const bp = progress.find((p) => p.biome === biome);
  const p = [...(bp?.relics ?? []), ...(bp?.caretakers ?? [])].find((r) => r.rule.id === relic);
  const photo = p?.rule.speciesId ? species.find((s) => s.id === p.rule.speciesId)?.hero_image : null;

  return (
    <View style={[styles.fill, { backgroundColor: biomeColor[biome], paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24 }]}>
      <BiomeScene biome={biome} />
      <View style={styles.scrim} />
      <Pressable style={styles.close} onPress={() => router.back()} accessibilityLabel="Close">
        <Icon name="close" size={18} color={colors.onDark} />
      </Pressable>

      {p ? (
        <View style={styles.body}>
          {photo ? (
            <View style={[styles.art, !p.earned && { opacity: 0.6 }]}>
              <FadeImage source={{ uri: photo }} style={styles.photo} resizeMode="cover" />
            </View>
          ) : (
            <Medallion biome={biome} tier={relicTier(p.rule.id)} earned={p.earned} size={220} />
          )}
          <Text style={styles.title}>{p.rule.title}</Text>
          <Text style={styles.rule}>{relicRuleText(p.rule, units)}</Text>
          {p.earned ? (
            <>
              <Text style={styles.status}>{p.earnedAt ? `Earned ${relicDate(p.earnedAt)}` : 'Earned'}</Text>
              <Button
                label="Share relic"
                variant="sand"
                onPress={() => Share.share({ message: `I earned ${p.rule.title} on Wanderwild` }).catch(() => {})}
                style={styles.cta}
              />
            </>
          ) : (
            <>
              <Text style={styles.status}>{relicCount(p, units)}</Text>
              <Button label="Shop" variant="sand" onPress={() => router.replace('/shop')} style={styles.cta} />
            </>
          )}
        </View>
      ) : loaded ? (
        <Text style={styles.rule}>This relic doesn't exist.</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, paddingHorizontal: 28, overflow: 'hidden' },
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(10,25,41,0.55)' },
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.2)', alignItems: 'center', justifyContent: 'center' },
  closeText: { color: colors.onDark, fontSize: 18, fontFamily: font.black },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  art: {
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 6,
    borderColor: colors.onDark,
    backgroundColor: 'rgba(0,0,0,0.18)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photo: { width: '100%', height: '100%' },
  title: { fontFamily: font.display, fontSize: 32, color: colors.onDark, textAlign: 'center', marginTop: 24 },
  rule: { fontFamily: font.bold, fontSize: 16, color: colors.onDarkSoft, textAlign: 'center', marginTop: 6 },
  status: { fontFamily: font.extrabold, fontSize: 15, color: colors.onDark, marginTop: 22 },
  cta: { alignSelf: 'stretch', marginTop: 16 },
});
