import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { cardLine, formatCardNo, liveStatus, type CardEntry } from '@/cardCatalog';
import { Icon } from '@/components/Icon';
import { usePrefs } from '@/prefs';
import { card, colors, font } from '@/theme';
import { formatDistance } from '@/units';
import { CardArt } from './CardArt';
import { HoloSweep } from './HoloSweep';
import { CARD_RATIO, RARITY_STYLE, SET_STYLE } from './cardStyle';

export type CardSize = 'mini' | 'full';

/**
 * The front of an owned card, laid out like a trading card: habitat border,
 * rarity frame, name plate, art window, type line, text box, stat plates and
 * the collector footer. Everything scales with `width`; mini drops the type
 * line, text box and footer details for the 2-up grid.
 */
export function CardFront({ entry, width, size }: { entry: CardEntry; width: number; size: CardSize }) {
  const { units } = usePrefs();
  const { animal } = entry;
  const set = SET_STYLE[entry.set];
  const rarity = RARITY_STYLE[animal.rarity ?? 'common'];
  const full = size === 'full';
  // Designed at 280 wide (full) and 160 wide (mini); everything scales from there.
  const s = width / (full ? 280 : 160);
  const k = (f: number, m: number) => (full ? f : m) * s;
  const line = full ? cardLine(animal) : null;
  const status = liveStatus(animal) === 'active' ? 'Active' : 'Quiet';
  const stats = full
    ? [
        [formatDistance(animal.total_km ?? 0, units), 'travelled'],
        [String(animal.total_days ?? 0), 'days'],
        [status, 'status'],
      ]
    : [
        [formatDistance(animal.total_km ?? 0, units), 'travelled'],
        [String(animal.total_days ?? 0), 'days'],
      ];

  return (
    <View style={[styles.border, { width, height: width * CARD_RATIO, borderRadius: k(18, 11), padding: k(9, 6), backgroundColor: set.border }]}>
      <View style={[styles.frame, { borderRadius: k(11, 7), padding: k(7, 5), gap: k(6, 4), backgroundColor: rarity.frame }]}>
        {/* Name plate */}
        <View style={[styles.plate, { borderRadius: k(8, 6), paddingHorizontal: k(8, 5), paddingVertical: k(5, 4), gap: k(7, 5) }]}>
          <View style={[styles.emblem, { width: k(26, 20), height: k(26, 20), borderRadius: k(13, 10), backgroundColor: set.emblem }]}>
            <Icon name={set.icon} size={k(16, 12)} color={colors.onDark} />
          </View>
          <Text style={[styles.name, { fontSize: k(22, 16) }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
            {animal.name}
          </Text>
          <Icon name={rarity.icon} size={k(18, 14)} color={rarity.ink} />
        </View>

        {/* Art window */}
        <View style={[styles.artFrame, { borderRadius: k(6, 4), borderWidth: Math.max(1.5, k(2.5, 2)), borderColor: set.border }]}>
          <CardArt entry={entry} height={k(140, 106)} />
        </View>

        {full ? (
          <>
            <View style={[styles.typeLine, { borderRadius: 6 * s, paddingHorizontal: 8 * s, paddingVertical: 3 * s }]}>
              <Text style={[styles.typeText, { fontSize: 12.5 * s }]} numberOfLines={1}>
                {animal.species?.common_name ?? 'Wild animal'}
              </Text>
              <Text style={[styles.typeHabitat, { fontSize: 12 * s }]}>{set.label}</Text>
            </View>
            <View style={[styles.textBox, { borderRadius: 6 * s, paddingHorizontal: 8 * s, paddingVertical: 6 * s }]}>
              <Text style={[styles.lineText, { fontSize: 12.5 * s, lineHeight: 17 * s }]} numberOfLines={3}>
                {line ?? `Tracked by satellite since ${animal.tagged_on ? new Date(animal.tagged_on).getFullYear() : 'its tagging'}.`}
              </Text>
            </View>
          </>
        ) : null}

        {/* Stat plates */}
        <View style={[styles.stats, { gap: k(5, 4) }]}>
          {stats.map(([value, label]) => (
            <View key={label} style={[styles.stat, { borderRadius: k(6, 5), paddingVertical: k(4, 3) }]}>
              <Text style={[styles.statValue, { fontSize: k(14, 13) }]} numberOfLines={1} adjustsFontSizeToFit>
                {value}
              </Text>
              <Text style={[styles.statLabel, { fontSize: k(10.5, 10) }]}>{label}</Text>
            </View>
          ))}
        </View>

        {/* Collector footer */}
        <View style={styles.footer}>
          <View style={[styles.footerLeft, { gap: 4 * s }]}>
            <Icon name="compass" size={k(13, 11)} color={rarity.ink} />
            <Text style={[styles.footerText, { color: rarity.ink, fontSize: k(11, 10.5) }]}>
              {full ? `${set.label} · ${formatCardNo(entry.no, entry.total)}` : formatCardNo(entry.no, entry.total)}
            </Text>
          </View>
          {full ? <Text style={[styles.footerText, { color: rarity.ink, fontSize: 11 * s }]}>{rarity.label}</Text> : null}
        </View>

        {animal.rarity === 'legendary' ? <HoloSweep width={width} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  border: { overflow: 'hidden' },
  frame: { flex: 1, overflow: 'hidden' },
  plate: { flexDirection: 'row', alignItems: 'center', backgroundColor: card.plate },
  emblem: { alignItems: 'center', justifyContent: 'center' },
  name: { flex: 1, fontFamily: font.display, color: colors.ink },
  artFrame: { overflow: 'hidden' },
  typeLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: card.plate, gap: 8 },
  typeText: { flex: 1, fontFamily: font.extrabold, color: colors.inkSoft },
  typeHabitat: { fontFamily: font.bold, color: colors.muted },
  textBox: { backgroundColor: card.textBox, flex: 1, justifyContent: 'center' },
  lineText: { fontFamily: font.semibold, fontStyle: 'italic', color: colors.inkSoft },
  stats: { flexDirection: 'row' },
  stat: { flex: 1, alignItems: 'center', backgroundColor: card.plate },
  statValue: { fontFamily: font.black, color: colors.ink },
  statLabel: { fontFamily: font.bold, color: colors.muted },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingHorizontal: 2 },
  footerLeft: { flexDirection: 'row', alignItems: 'center' },
  footerText: { fontFamily: font.extrabold },
});
