import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { Icon } from '@/components/Icon';
import { FREE_SKIN_IDS, MAP_SKINS, PREMIUM_SKIN_IDS } from '@/mapSkins';
import { Toggle } from '@/components/Toggle';
import { usePrefs, type MapSkinId } from '@/prefs';
import { colors, font, line } from '@/theme';
import type { Units } from '@/units';

interface Props {
  visible: boolean;
  onClose(): void;
  unlocked: MapSkinId[];
  spin: boolean;
  onSpinChange(on: boolean): void;
  /** Share a picture of your globe. */
  onShare?(): void;
}

/** Globe settings: map skins (free, and one per habitat earned at its level 2), auto-spin, inactive animals, units, and sharing. */
export function MapSettingsSheet({ visible, onClose, unlocked, spin, onSpinChange, onShare }: Props) {
  const insets = useSafeAreaInsets();
  const { hideInactive, setHideInactive, units, setUnits, mapSkin, setMapSkin } = usePrefs();

  function pick(id: MapSkinId) {
    if (unlocked.includes(id)) {
      setMapSkin(id);
      return;
    }
    // Locked habitat skin: show how to earn it.
    onClose();
    router.push(`/biome/${id}`);
  }

  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close map settings" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
        <View style={styles.grab} />
        <ScrollView>
          <Text style={styles.title}>Map settings</Text>

          <Text style={styles.section}>Map skins</Text>
          <View style={styles.skins}>
            {FREE_SKIN_IDS.map((id) => (
              <Swatch key={id} id={id} selected={mapSkin === id} locked={false} onPress={() => pick(id)} />
            ))}
          </View>

          <Text style={styles.section}>Habitat skins</Text>
          <Text style={styles.hint}>Reach level 2 in a habitat to unlock its skin.</Text>
          <View style={styles.skins}>
            {PREMIUM_SKIN_IDS.map((id) => (
              <Swatch key={id} id={id} selected={mapSkin === id} locked={!unlocked.includes(id)} onPress={() => pick(id)} />
            ))}
          </View>

          <View style={styles.card}>
            <Row label="Auto-spin globe">
              <Toggle on={spin} onToggle={() => onSpinChange(!spin)} label="Auto-spin globe" />
            </Row>
            <Row label="Hide inactive animals">
              <Toggle on={hideInactive} onToggle={() => setHideInactive(!hideInactive)} label="Hide inactive animals" />
            </Row>
            <Row label="Distances" last>
              <View style={styles.seg}>
                {(['metric', 'imperial'] as Units[]).map((u) => (
                  <Pressable
                    key={u}
                    style={[styles.segItem, units === u && styles.segOn]}
                    onPress={() => setUnits(u)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: units === u }}
                  >
                    <Text style={[styles.segText, units === u && styles.segTextOn]}>{u === 'metric' ? 'km' : 'miles'}</Text>
                  </Pressable>
                ))}
              </View>
            </Row>
          </View>

          {onShare ? (
            <Pressable
              style={styles.share}
              onPress={() => {
                onClose();
                onShare();
              }}
              accessibilityRole="button"
            >
              <Icon name="share" size={20} color={colors.ink} />
              <Text style={styles.rowLabel}>Share my map</Text>
            </Pressable>
          ) : null}
        </ScrollView>
      </View>
    </Modal>
  );
}

function Row({ label, children, last }: { label: string; children: React.ReactNode; last?: boolean }) {
  return (
    <View style={[styles.row, !last && styles.divider]}>
      <Text style={styles.rowLabel}>{label}</Text>
      {children}
    </View>
  );
}

function Swatch({ id, selected, locked, onPress }: { id: MapSkinId; selected: boolean; locked: boolean; onPress(): void }) {
  const skin = MAP_SKINS[id];
  return (
    <Pressable
      style={({ pressed }) => [styles.swatch, pressed && { transform: [{ scale: 0.96 }] }]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${skin.label}${locked ? ', locked until level 2' : ''}`}
    >
      <View style={[styles.swatchArt, { backgroundColor: skin.preview }, selected && styles.swatchOn]}>
        <Svg width="100%" height="100%" viewBox="0 0 90 60">
          <Path
            d="M10 46c12-4 16-24 30-22s16 18 40 6"
            fill="none"
            stroke={colors.onDark}
            strokeWidth={2.5}
            strokeDasharray="4 4"
            strokeLinecap="round"
          />
          <Circle cx={80} cy={30} r={4} fill={colors.gold} />
        </Svg>
        {locked ? (
          <View style={styles.lockWrap}>
            <View style={styles.lockDisc}>
              <Icon name="lock" size={16} color={colors.ink} />
            </View>
            <Text style={styles.lockText}>Level 2</Text>
          </View>
        ) : null}
        {selected ? (
          <View style={styles.tick}>
            <Icon name="check" size={12} color={colors.onDark} />
          </View>
        ) : null}
      </View>
      <Text style={styles.swatchLabel}>{skin.label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  share: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
    paddingHorizontal: 16,
    height: 52,
    borderRadius: 18,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: line,
    borderBottomWidth: 4,
  },
  backdrop: { flex: 1, backgroundColor: 'rgba(10,31,51,0.45)' },
  sheet: {
    maxHeight: '85%',
    backgroundColor: colors.cream,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  grab: { width: 46, height: 5, borderRadius: 999, backgroundColor: colors.handle, alignSelf: 'center', marginBottom: 12 },
  title: { fontFamily: font.display, fontSize: 28, color: colors.ink },
  section: { fontFamily: font.display, fontSize: 19, color: colors.ink, marginTop: 18, marginBottom: 10 },
  hint: { fontFamily: font.semibold, fontSize: 13.5, color: colors.inkSoft, marginTop: -6, marginBottom: 10 },
  skins: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  swatch: { width: 96, alignItems: 'center' },
  swatchArt: { width: 96, height: 66, borderRadius: 16, overflow: 'hidden', borderWidth: 3, borderColor: 'transparent' },
  swatchOn: { borderColor: colors.primary },
  swatchLabel: { fontFamily: font.title, fontSize: 13.5, color: colors.ink, marginTop: 5 },
  lockWrap: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(10,31,51,0.4)', alignItems: 'center', justifyContent: 'center', gap: 3 },
  lockDisc: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  lockText: { fontFamily: font.display, fontSize: 12, color: colors.onDark },
  tick: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: { marginTop: 22, borderRadius: 22, borderWidth: 1.5, borderColor: line, backgroundColor: colors.card, borderBottomWidth: 4 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 16, minHeight: 60 },
  divider: { borderBottomWidth: 1.5, borderBottomColor: line },
  rowLabel: { flex: 1, fontFamily: font.extrabold, fontSize: 16, color: colors.ink },
  seg: { flexDirection: 'row', backgroundColor: colors.tan, borderRadius: 999, padding: 3 },
  segItem: { paddingHorizontal: 14, height: 34, borderRadius: 999, justifyContent: 'center' },
  segOn: { backgroundColor: colors.primary },
  segText: { fontFamily: font.title, fontSize: 15, color: colors.inkSoft },
  segTextOn: { color: colors.onDark },
});
