import React, { useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BiomeCard } from '@/components/BiomeCard';
import { ImpactRing } from '@/components/ImpactRing';
import { usePrefs } from '@/prefs';
import { Icon } from '@/components/Icon';
import { Dialog } from '@/dialog';
import { colors, font, layout } from '@/theme';
import { formatDistance } from '@/units';
import { useImpactProgress } from '@/useImpactProgress';

export default function Impact() {
  const insets = useSafeAreaInsets();
  const scroll = useRef<ScrollView>(null);
  const listY = useRef(0);
  const { progress } = useImpactProgress();
  const { units } = usePrefs();

  function explain() {
    Dialog.alert(
      'How biomes level up',
      'Every animal you follow belongs to a biome. Each biome has six relics to earn: follow 1, 3 and 5 of its animals, ' +
        `and watch them travel ${[1_000, 10_000, 50_000].map((km) => formatDistance(km, units)).join(', ')}. ` +
        'Every relic raises the biome one level, up to level 6.\n\n' +
        "Reaching level 2 unlocks that biome's map skin. Following a new species also earns its Caretaker relic.",
    );
  }

  return (
    <ScrollView
      ref={scroll}
      style={styles.fill}
      contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + layout.tabBarSpace + 16 }}
    >
      <Text style={styles.h1}>Your Impact</Text>
      <ImpactRing progress={progress} onPressCenter={() => scroll.current?.scrollTo({ y: listY.current, animated: true })} />

      <View onLayout={(e) => (listY.current = e.nativeEvent.layout.y)} style={styles.list}>
        <View style={styles.listHead}>
          <Text style={styles.h2}>Biome progress</Text>
          <Pressable style={styles.help} onPress={explain} accessibilityLabel="How biomes level up">
            <Icon name="help" size={18} color={colors.onDarkSoft} />
          </Pressable>
        </View>
        {progress.map((p) => (
          <BiomeCard key={p.biome} progress={p} onPress={() => router.push(`/biome/${p.biome}`)} />
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.night },
  h1: { fontFamily: font.display, fontSize: 32, color: colors.gold, paddingHorizontal: 22, marginBottom: 10 },
  list: { paddingHorizontal: 22, gap: 12, marginTop: 18 },
  listHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  h2: { fontFamily: font.black, fontSize: 20, color: colors.onDark },
  help: { width: 30, height: 30, borderRadius: 15, borderWidth: 1.5, borderColor: colors.onDarkFaint, alignItems: 'center', justifyContent: 'center' },
  helpText: { fontFamily: font.black, fontSize: 15, color: colors.onDarkSoft },
});
