import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { FREE_SKIN_IDS, MAP_SKINS, PREMIUM_SKIN_IDS } from '@/mapSkins';
import { usePrefs, type MapSkinId } from '@/prefs';
import { colors, font, radius } from '@/theme';
import type { Units } from '@/units';

interface Props {
  visible: boolean;
  onClose(): void;
  unlocked: MapSkinId[];
  spin: boolean;
  onSpinChange(on: boolean): void;
}

/** Globe settings: hide inactive, units, map skins (free + premium) and auto-spin. */
export function MapSettingsSheet({ visible, onClose, unlocked, spin, onSpinChange }: Props) {
  const insets = useSafeAreaInsets();
  const { hideInactive, setHideInactive, units, setUnits, mapSkin, setMapSkin } = usePrefs();

  function pick(id: MapSkinId) {
    if (unlocked.includes(id)) {
      setMapSkin(id);
      return;
    }
    // Locked premium skin: show how to earn it.
    onClose();
    router.push(`/biome/${id}`);
  }

  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
        <View style={styles.grab} />
        <ScrollView>
          <Text style={styles.title}>Map settings</Text>

          <Row label="Hide inactive animals on globe">
            <Switch on={hideInactive} onToggle={() => setHideInactive(!hideInactive)} />
          </Row>

          <Text style={styles.section}>Measuring units</Text>
          <View style={styles.segRow}>
            {(['metric', 'imperial'] as Units[]).map((u) => (
              <Pressable key={u} style={[styles.seg, units === u && styles.segOn]} onPress={() => setUnits(u)}>
                <Text style={[styles.segText, units === u && styles.segTextOn]}>{u === 'metric' ? 'Metric' : 'Imperial'}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.section}>My map skins</Text>
          <View style={styles.skins}>
            {FREE_SKIN_IDS.map((id) => (
              <Swatch key={id} id={id} selected={mapSkin === id} locked={false} onPress={() => pick(id)} />
            ))}
          </View>

          <Text style={styles.section}>Premium</Text>
          <View style={styles.skins}>
            {PREMIUM_SKIN_IDS.map((id) => (
              <Swatch key={id} id={id} selected={mapSkin === id} locked={!unlocked.includes(id)} onPress={() => pick(id)} />
            ))}
          </View>

          <Row label="Auto-spin globe">
            <Switch on={spin} onToggle={() => onSpinChange(!spin)} />
          </Row>
        </ScrollView>
      </View>
    </Modal>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      {children}
    </View>
  );
}

function Switch({ on, onToggle }: { on: boolean; onToggle(): void }) {
  return (
    <Pressable onPress={onToggle} accessibilityRole="switch" accessibilityState={{ checked: on }} style={[styles.switch, on && styles.switchOn]}>
      <View style={[styles.knob, on && styles.knobOn]} />
    </Pressable>
  );
}

function Swatch({ id, selected, locked, onPress }: { id: MapSkinId; selected: boolean; locked: boolean; onPress(): void }) {
  const skin = MAP_SKINS[id];
  return (
    <Pressable style={styles.swatch} onPress={onPress} accessibilityLabel={`${skin.label}${locked ? ', locked' : ''}`}>
      <View style={[styles.swatchArt, { backgroundColor: skin.preview }, selected && styles.swatchOn]}>
        <Svg width="100%" height="100%" viewBox="0 0 90 60">
          <Path d="M10 46c12-4 16-24 30-22s16 18 40 6" fill="none" stroke={colors.onDark} strokeWidth={2.5} strokeDasharray="4 4" strokeLinecap="round" />
          <Circle cx={80} cy={30} r={4} fill={colors.gold} />
        </Svg>
        {locked ? (
          <View style={styles.lockWrap}>
            <Svg width={18} height={20} viewBox="0 0 20 22">
              <Rect x={2} y={9} width={16} height={12} rx={3} fill={colors.onDark} />
              <Path d="M6 9V6a4 4 0 018 0v3" fill="none" stroke={colors.onDark} strokeWidth={2.4} />
            </Svg>
            <View style={styles.impactBadge}>
              <Text style={styles.impactText}>Impact</Text>
            </View>
          </View>
        ) : null}
      </View>
      <Text style={styles.swatchLabel}>{skin.label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { maxHeight: '85%', backgroundColor: colors.oceanDeep, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, paddingTop: 12 },
  grab: { width: 40, height: 5, borderRadius: 999, backgroundColor: 'rgba(232,223,200,0.25)', alignSelf: 'center', marginBottom: 14 },
  title: { fontFamily: font.black, fontSize: 20, color: colors.onDark, marginBottom: 8 },
  section: { fontFamily: font.black, fontSize: 14, color: colors.onDarkSoft, marginTop: 18, marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 },
  rowLabel: { flex: 1, fontFamily: font.extrabold, fontSize: 14, color: colors.onDark },
  segRow: { flexDirection: 'row', gap: 8 },
  seg: { flex: 1, paddingVertical: 11, borderRadius: radius.sm, backgroundColor: 'rgba(232,223,200,0.1)', alignItems: 'center' },
  segOn: { backgroundColor: colors.sand },
  segText: { fontFamily: font.extrabold, fontSize: 13, color: colors.onDarkFaint },
  segTextOn: { color: colors.ink },
  skins: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  swatch: { width: 90, alignItems: 'center' },
  swatchArt: { width: 90, height: 62, borderRadius: radius.sm, overflow: 'hidden', borderWidth: 2, borderColor: 'transparent' },
  swatchOn: { borderColor: colors.gold },
  swatchLabel: { fontFamily: font.bold, fontSize: 12, color: colors.onDark, marginTop: 5 },
  lockWrap: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center', gap: 4 },
  impactBadge: { backgroundColor: colors.gold, borderRadius: 999, paddingHorizontal: 7, paddingVertical: 1 },
  impactText: { fontFamily: font.black, fontSize: 9.5, color: colors.ink },
  switch: { width: 48, height: 28, borderRadius: 999, backgroundColor: 'rgba(232,223,200,0.18)', padding: 3, justifyContent: 'center' },
  switchOn: { backgroundColor: colors.primary },
  knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.onDark },
  knobOn: { alignSelf: 'flex-end' },
});
