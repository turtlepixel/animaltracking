import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getMyProfile, updateDisplayName } from '@/api';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { SettingsHeader } from '@/components/SettingsList';
import { useKeyboardPadding } from '@/keyboard';
import { validateDisplayName } from '@/profile';
import { colors } from '@/theme';

export default function EditProfile() {
  const insets = useSafeAreaInsets();
  const kb = useKeyboardPadding();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getMyProfile()
      .then((p) => setName(p?.display_name ?? ''))
      .catch(() => {});
  }, []);

  async function save() {
    const check = validateDisplayName(name);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await updateDisplayName(check.name);
      router.back();
    } catch (e) {
      Alert.alert('Could not save', e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView
      ref={kb.scrollRef}
      onScroll={kb.onScroll}
      scrollEventThrottle={16}
      keyboardShouldPersistTaps="handled"
      style={styles.fill}
      contentContainerStyle={{ paddingBottom: insets.bottom + 40 + kb.pad }}
    >
      <SettingsHeader title="Edit profile" />
      <View style={styles.body}>
        <Input
          {...kb.field('name')}
          label="Name"
          value={name}
          onChangeText={(t) => {
            setName(t);
            if (error) setError(null);
          }}
          error={error}
          autoCapitalize="words"
          maxLength={40}
          returnKeyType="done"
          onSubmitEditing={save}
        />
        <Button label="Save" onPress={save} loading={saving} style={{ marginTop: 20 }} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  body: { paddingHorizontal: 22, paddingTop: 18 },
});
