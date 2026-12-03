import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { speciesInSet, type CardSet } from '@/cardCatalog';
import { fillArt, SCENES } from '@/components/art/assets';
import { SET_STYLE } from '@/components/card/cardStyle';
import { Icon } from '@/components/Icon';
import { ProgressBar } from '@/components/ProgressBar';
import { SpeciesAvatars } from '@/components/SpeciesAvatars';
import { colors, font, line } from '@/theme';

/** One habitat set on the Cards home: its painting, name, progress and who lives there. */
export function SetRow({ set, onPress }: { set: CardSet; onPress: () => void }) {
  const st = SET_STYLE[set.id];
  const species = speciesInSet(set);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${st.label} set, ${set.owned} of ${set.total} collected: ${species.map((s) => s.name).join(', ')}`}>
      {({ pressed }) => (
        <View style={[styles.edge, { paddingTop: pressed ? 2 : 0 }]}>
          <View style={[styles.row, { marginBottom: pressed ? 1 : 3 }]}>
            <View style={[styles.thumb, { backgroundColor: st.tint }]}>
              {set.id !== 'other' ? (
                <Image source={SCENES[set.id]} style={fillArt} resizeMode="cover" resizeMethod="resize" />
              ) : (
                <Icon name={st.icon} size={28} color={st.main} />
              )}
            </View>
            <View style={styles.body}>
              <View style={styles.head}>
                <Text style={styles.name} numberOfLines={1}>
                  {st.label}
                </Text>
                {set.complete ? <Icon name="starFill" size={16} color={colors.gold} /> : null}
                <Text style={styles.count}>
                  {set.owned} of {set.total}
                </Text>
              </View>
              <ProgressBar value={set.total ? set.owned / set.total : 0} color={st.main} track={st.tint} />
              <SpeciesAvatars species={species} set={st} />
            </View>
          </View>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  edge: { borderRadius: 22, backgroundColor: line },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 10,
    borderRadius: 22,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: line,
  },
  thumb: { width: 92, alignSelf: 'stretch', minHeight: 62, borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: 8, paddingRight: 4 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { flex: 1, fontFamily: font.display, fontSize: 21, color: colors.ink },
  count: { fontFamily: font.bold, fontSize: 15, color: colors.inkSoft },
});
