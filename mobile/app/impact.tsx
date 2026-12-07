import React, { useCallback, useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getMyAnimals, getPartners } from '@/api';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { FadeImage } from '@/components/FadeImage';
import { Icon } from '@/components/Icon';
import { SettingsHeader } from '@/components/SettingsList';
import { Skeleton } from '@/components/Skeleton';
import { PARTNER_PLEDGE } from '@/config';
import { IUCN_LABEL, normalizeIucn, type IucnCode } from '@/iucn';
import { colors, font, habitat, line } from '@/theme';
import type { Adoption, Partner, Species } from '@/types';

// Threatened categories get the warning colour; the rest the calm green.
const THREATENED: IucnCode[] = ['EX', 'EW', 'CR', 'EN', 'VU'];

/**
 * Your impact: what your keepsakes support, kept apart from your own
 * achievements (those live on the Ranger tab). No money figures until real
 * donations are recorded: just who you're backing and what your animals face.
 */
export default function YourImpact() {
  const insets = useSafeAreaInsets();
  const [adoptions, setAdoptions] = useState<Adoption[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [loaded, setLoaded] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([getMyAnimals(), getPartners().catch(() => [] as Partner[])])
        .then(([a, p]) => {
          if (!active) return;
          setAdoptions(a);
          setPartners(p);
        })
        .catch(() => {})
        .finally(() => active && setLoaded(true));
      return () => {
        active = false;
      };
    }, []),
  );

  // The species you follow, once each, and the partners working on them.
  const species = useMemo(() => {
    const byId = new Map<string, Species>();
    for (const ad of adoptions) if (ad.animal?.species) byId.set(ad.animal.species.id, ad.animal.species);
    return [...byId.values()].sort((a, b) => a.common_name.localeCompare(b.common_name));
  }, [adoptions]);
  const myPartners = useMemo(() => {
    const ids = new Set(species.map((s) => s.id));
    return partners.filter((p) => (p.species_ids ?? []).some((id) => ids.has(id)));
  }, [partners, species]);

  return (
    <ScrollView style={styles.fill} contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
      <SettingsHeader title="Your impact" />
      <View style={styles.body}>
        <View style={styles.pledge}>
          <View style={styles.pledgeIcon}>
            <Icon name="leaf" size={24} color={habitat.forest.ink} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.pledgeTitle}>How your keepsakes help</Text>
            <Text style={styles.pledgeText}>{PARTNER_PLEDGE}</Text>
          </View>
        </View>

        {!loaded ? (
          <View style={{ gap: 12, marginTop: 24 }}>
            <Skeleton height={80} round={22} />
            <Skeleton height={80} round={22} />
          </View>
        ) : species.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Collect an animal to see who your keepsake supports.</Text>
            <Button label="Scan a code" onPress={() => router.push('/scan')} />
          </View>
        ) : (
          <>
            {myPartners.length > 0 ? (
              <>
                <Text style={styles.h2}>Partners you support</Text>
                <View style={{ gap: 10 }}>
                  {myPartners.map((p) => (
                    <Pressable
                      key={p.id}
                      onPress={p.url ? () => Linking.openURL(p.url!).catch(() => {}) : undefined}
                      disabled={!p.url}
                      accessibilityRole={p.url ? 'link' : undefined}
                      style={({ pressed }) => [styles.edge, pressed && { opacity: 0.85 }]}
                    >
                      <View style={styles.card}>
                        <View style={styles.logo}>
                          {p.logo_url ? (
                            <FadeImage source={{ uri: p.logo_url }} style={StyleSheet.absoluteFill} resizeMode="contain" />
                          ) : (
                            <Icon name="leaf" size={24} color={habitat.forest.main} />
                          )}
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.cardTitle}>{p.name}</Text>
                          {p.description ? (
                            <Text style={styles.cardText} numberOfLines={3}>
                              {p.description}
                            </Text>
                          ) : null}
                        </View>
                        {p.url ? <Icon name="chevron" size={18} color={colors.faint} /> : null}
                      </View>
                    </Pressable>
                  ))}
                </View>
              </>
            ) : null}

            <Text style={styles.h2}>Your animals' status</Text>
            <View style={{ gap: 10 }}>
              {species.map((s) => {
                const code = normalizeIucn(s.iucn_status);
                const threat = [...(s.threats ?? [])].sort((a, b) => b.severity - a.severity)[0];
                return (
                  <Pressable
                    key={s.id}
                    onPress={() => router.push(`/species/${s.id}`)}
                    accessibilityRole="button"
                    style={({ pressed }) => [styles.edge, pressed && { opacity: 0.85 }]}
                  >
                    <View style={styles.card}>
                      <View style={styles.photo}>
                        {s.hero_image ? <FadeImage source={{ uri: s.hero_image }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
                      </View>
                      <View style={{ flex: 1, gap: 4 }}>
                        <Text style={styles.cardTitle}>{s.common_name}</Text>
                        {code !== 'NE' ? (
                          <Chip size="sm" icon="shield" tone={THREATENED.includes(code) ? 'danger' : 'forest'} label={IUCN_LABEL[code]} />
                        ) : null}
                        {threat ? <Text style={styles.cardText}>Biggest threat: {threat.name}</Text> : null}
                      </View>
                      <Icon name="chevron" size={18} color={colors.faint} />
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  body: { paddingHorizontal: 18, paddingTop: 10 },
  pledge: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'flex-start',
    backgroundColor: habitat.forest.tint,
    borderRadius: 24,
    padding: 18,
    borderBottomWidth: 4,
    borderBottomColor: habitat.forest.main,
  },
  pledgeIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  pledgeTitle: { fontFamily: font.display, fontSize: 20, color: habitat.forest.ink },
  pledgeText: { fontFamily: font.semibold, fontSize: 15, lineHeight: 22, color: colors.inkSoft, marginTop: 4 },
  h2: { fontFamily: font.display, fontSize: 22, color: colors.ink, marginTop: 28, marginBottom: 12 },
  edge: { borderRadius: 22, backgroundColor: line, paddingBottom: 3 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: line,
    backgroundColor: colors.card,
    padding: 14,
  },
  logo: { width: 56, height: 56, borderRadius: 14, overflow: 'hidden', backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  photo: { width: 64, height: 64, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.tan },
  cardTitle: { fontFamily: font.display, fontSize: 18, color: colors.ink },
  cardText: { fontFamily: font.semibold, fontSize: 13.5, lineHeight: 19, color: colors.inkSoft },
  empty: { marginTop: 24, gap: 14, borderRadius: 22, borderWidth: 1.5, borderColor: line, backgroundColor: colors.card, padding: 18 },
  emptyTitle: { fontFamily: font.display, fontSize: 18, color: colors.ink, textAlign: 'center' },
});
