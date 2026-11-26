import React from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { AnimalCard } from '@/components/card/AnimalCard';
import { SET_STYLE, CARD_RATIO } from '@/components/card/cardStyle';
import { Icon } from '@/components/Icon';
import { Skeleton } from '@/components/Skeleton';
import { colors, font, layout, radius } from '@/theme';
import { useCatalog } from '@/useCatalog';

const PAD = 20;
const GAP = 12;

/** Home: your card binder. Every collectable animal has a numbered slot, grouped into habitat sets. */
export default function Cards() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const cardW = Math.floor((width - PAD * 2 - GAP) / 2);
  const { catalog, loaded, failed } = useCatalog();
  const pct = catalog.total ? catalog.owned / catalog.total : 0;

  return (
    <ScrollView style={styles.fill} contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: insets.bottom + layout.tabBarSpace + 20 }}>
      <View style={styles.head}>
        <Text style={styles.h1}>Your cards</Text>
        {loaded && catalog.total > 0 ? (
          <Text style={styles.count}>
            {catalog.owned} of {catalog.total} collected
          </Text>
        ) : null}
      </View>
      <View style={styles.bar}>
        <View style={[styles.barFill, { width: `${Math.round(pct * 100)}%` }]} />
      </View>

      {!loaded ? (
        <View style={[styles.grid, { marginTop: 22 }]}>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} width={cardW} height={cardW * CARD_RATIO} round={12} />
          ))}
        </View>
      ) : null}

      {loaded && failed && catalog.total === 0 ? (
        <Text style={styles.note}>Your cards couldn't load. Check your connection and come back to this tab.</Text>
      ) : null}

      {loaded && !failed && catalog.owned === 0 && catalog.total > 0 ? (
        <View style={styles.start}>
          <Icon name="scan" size={26} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.startTitle}>Find your first animal</Text>
            <Text style={styles.startSub}>Scan the code that came with your keepsake to collect its card.</Text>
          </View>
          <Button label="Scan" onPress={() => router.push('/scan')} style={{ paddingHorizontal: 18 }} />
        </View>
      ) : null}

      {catalog.sets.map((set) => {
        const st = SET_STYLE[set.id];
        return (
          <View key={set.id} style={styles.section}>
            <View style={styles.setHead}>
              <View style={[styles.setDot, { backgroundColor: st.emblem }]}>
                <Icon name={st.icon} size={13} color={colors.onDark} />
              </View>
              <Text style={styles.setTitle}>{st.label} set</Text>
              <Text style={[styles.setCount, set.complete && { color: colors.goldInk }]}>
                {set.complete ? 'Complete · ' : ''}
                {set.owned} / {set.total}
              </Text>
            </View>
            <View style={styles.grid}>
              {set.cards.map((entry) => (
                <AnimalCard key={entry.animal.id} entry={entry} size="mini" width={cardW} onPress={() => router.push(`/card/${entry.animal.id}`)} />
              ))}
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: PAD },
  h1: { fontFamily: font.display, fontSize: 32, color: colors.ink },
  count: { fontFamily: font.extrabold, fontSize: 13, color: colors.muted },
  bar: { height: 7, borderRadius: 4, backgroundColor: 'rgba(27,42,65,0.1)', marginHorizontal: PAD, marginTop: 10, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4, backgroundColor: colors.primary },
  note: { fontFamily: font.bold, fontSize: 14, color: colors.muted, textAlign: 'center', marginTop: 40, paddingHorizontal: 40, lineHeight: 20 },
  start: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: PAD,
    marginTop: 18,
    padding: 16,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: 'rgba(27,42,65,0.08)',
  },
  startTitle: { fontFamily: font.black, fontSize: 15, color: colors.ink },
  startSub: { fontFamily: font.semibold, fontSize: 12.5, color: colors.muted, marginTop: 2, lineHeight: 17 },
  section: { marginTop: 24 },
  setHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: PAD, marginBottom: 10 },
  setDot: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  setTitle: { flex: 1, fontFamily: font.black, fontSize: 17, color: colors.ink },
  setCount: { fontFamily: font.extrabold, fontSize: 13, color: colors.muted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP, paddingHorizontal: PAD },
});
