import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SET_STYLE } from '@/components/card/cardStyle';
import { Icon, type IconName } from '@/components/Icon';
import type { Moment } from '@/rangerJourney';
import { colors, font, habitat } from '@/theme';

function look(m: Moment): { icon: IconName; bg: string; fg: string } {
  switch (m.kind) {
    case 'badge':
      if (m.key.startsWith('game-')) return { icon: 'compass', bg: colors.primary, fg: colors.onDark };
      return m.biome
        ? { icon: SET_STYLE[m.biome].icon, bg: habitat[m.biome].main, fg: colors.onDark }
        : { icon: 'shield', bg: colors.ink, fg: colors.onDark };
    case 'relic':
      return { icon: 'starFill', bg: colors.gold, fg: colors.goldInk };
    case 'milestone':
      return { icon: 'route', bg: habitat.ocean.tint, fg: habitat.ocean.ink };
    case 'met':
      return { icon: 'cards', bg: colors.primary, fg: colors.onDark };
  }
}

/** Your moments as a ranger, newest first, on a dotted rail. Each one opens what it's about. */
export function JourneyTimeline({ moments }: { moments: Moment[] }) {
  return (
    <View>
      {moments.map((m, i) => {
        const l = look(m);
        const last = i === moments.length - 1;
        return (
          <Pressable
            key={m.key}
            onPress={() => router.push(m.href as never)}
            accessibilityRole="button"
            accessibilityLabel={`${m.title}, ${dateLabel(m.at)}`}
            style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
          >
            <View style={styles.rail}>
              <View style={[styles.node, { backgroundColor: l.bg }]}>
                <Icon name={l.icon} size={18} color={l.fg} />
              </View>
              {!last ? (
                <View style={styles.dots}>
                  {Array.from({ length: 12 }, (_, k) => (
                    <View key={k} style={styles.dot} />
                  ))}
                </View>
              ) : null}
            </View>
            <View style={styles.body}>
              <Text style={styles.date}>{dateLabel(m.at)}</Text>
              <Text style={styles.title}>{m.title}</Text>
              {m.sub ? <Text style={styles.sub}>{m.sub}</Text> : null}
            </View>
            <Icon name="chevron" size={18} color={colors.faint} />
          </Pressable>
        );
      })}
    </View>
  );
}

function dateLabel(t: number) {
  return new Date(t).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

const NODE = 38;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  rail: { width: NODE, alignItems: 'center', alignSelf: 'stretch' },
  node: { width: NODE, height: NODE, borderRadius: NODE / 2, alignItems: 'center', justifyContent: 'center' },
  dots: { flex: 1, alignItems: 'center', gap: 5, overflow: 'hidden', paddingVertical: 5, minHeight: 18 },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: colors.faint },
  body: { flex: 1, paddingBottom: 16 },
  date: { fontFamily: font.bold, fontSize: 12.5, color: colors.muted },
  title: { fontFamily: font.display, fontSize: 18, color: colors.ink, marginTop: 1 },
  sub: { fontFamily: font.semibold, fontSize: 14, color: colors.inkSoft, marginTop: 1 },
});
