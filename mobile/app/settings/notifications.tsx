import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getMyAnimals, getMyProfile, setAnimalNotify, setMarketingConsent } from '@/api';
import { SettingsHeader, SettingsRow, SettingsSection } from '@/components/SettingsList';
import { Toggle } from '@/components/Toggle';
import { FadeImage } from '@/components/FadeImage';
import { Dialog } from '@/dialog';
import { colors, font, habitat, line } from '@/theme';
import { Icon } from '@/components/Icon';
import type { Adoption } from '@/types';

export default function NotificationSettings() {
  const insets = useSafeAreaInsets();
  const [adoptions, setAdoptions] = useState<Adoption[]>([]);
  const [drops, setDrops] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getMyAnimals()
        .then((r) => active && setAdoptions(r))
        .catch(() => {});
      getMyProfile()
        .then((p) => active && setDrops(!!p?.marketing_consent))
        .catch(() => {});
      return () => {
        active = false;
      };
    }, []),
  );

  // Optimistic toggles that roll back if the save fails.
  async function toggleAnimal(ad: Adoption) {
    const next = ad.notify === false;
    const set = (on: boolean) => setAdoptions((list) => list.map((a) => (a.id === ad.id ? { ...a, notify: on } : a)));
    set(next);
    try {
      await setAnimalNotify(ad.id, next);
    } catch (e) {
      set(!next);
      Dialog.alert('Could not update alerts', e instanceof Error ? e.message : 'Unknown error');
    }
  }

  async function toggleDrops() {
    const next = !drops;
    setDrops(next);
    try {
      await setMarketingConsent(next);
    } catch (e) {
      setDrops(!next);
      Dialog.alert('Could not update', e instanceof Error ? e.message : 'Unknown error');
    }
  }

  return (
    <ScrollView style={styles.fill} contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
      <SettingsHeader title="Notifications" />
      <View style={styles.body}>
        <View style={styles.note}>
          <Icon name="bell" size={20} color={habitat.savanna.ink} />
          <Text style={styles.noteText}>
            Turn on the animals you'd like to hear about. Your phone sends a heads-up when one reaches a milestone on its journey, at 5 pm and never
            more than twice a week. Nothing is sent from our servers. If none arrive, allow notifications for Wanderling in your phone's settings.
          </Text>
        </View>

        <SettingsSection title="Your animals">
          {adoptions.length === 0 ? <SettingsRow label="No animals yet" detail="Scan a keepsake to start following one." last /> : null}
          {adoptions.map((ad, i) => (
            <View key={ad.id} style={[styles.animalRow, i < adoptions.length - 1 && styles.divider]}>
              <View style={styles.photo}>
                {ad.animal?.hero_image ? (
                  <FadeImage source={{ uri: ad.animal.hero_image }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                ) : null}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{ad.animal?.name ?? 'Unknown'}</Text>
                <Text style={styles.species}>{ad.animal?.species?.common_name ?? ''}</Text>
              </View>
              <Toggle on={ad.notify !== false} onToggle={() => toggleAnimal(ad)} label={`Alerts for ${ad.animal?.name ?? 'this animal'}`} />
            </View>
          ))}
        </SettingsSection>

        <SettingsSection title="Shop">
          <SettingsRow
            icon="bag"
            label="Product drops"
            detail="New keepsakes and restocks"
            right={<Toggle on={drops} onToggle={toggleDrops} label="Product drops" />}
            last
          />
        </SettingsSection>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  body: { paddingHorizontal: 18 },
  note: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, borderRadius: 20, backgroundColor: habitat.savanna.tint, padding: 14 },
  noteText: { flex: 1, fontFamily: font.semibold, fontSize: 14.5, lineHeight: 20, color: colors.inkSoft },
  animalRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, paddingVertical: 12 },
  divider: { borderBottomWidth: 1.5, borderBottomColor: line },
  photo: { width: 52, height: 52, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.tan },
  name: { fontFamily: font.display, fontSize: 18, color: colors.ink },
  species: { fontFamily: font.semibold, fontSize: 13.5, color: colors.inkSoft },
});
