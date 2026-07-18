import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import type { ShouldStartLoadRequest } from 'react-native-webview/lib/WebViewTypes';
import { colors, font } from '@/theme';

export default function Pay() {
  const { url, orderId } = useLocalSearchParams<{ url: string; orderId?: string }>();
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);

  function handleNavigation(request: ShouldStartLoadRequest): boolean {
    if (request.url.startsWith('wanderwild://')) {
      if (request.url.includes('order/')) {
        const id = request.url.split('order/')[1]?.split(/[?#]/)[0] || orderId;
        router.replace(`/order/${id}?fresh=1`);
      } else {
        router.back();
      }
      return false;
    }
    return true;
  }

  return (
    <View style={[styles.fill, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Secure payment</Text>
        <Pressable style={styles.close} onPress={() => router.back()}>
          <Text style={styles.closeText}>✕</Text>
        </Pressable>
      </View>

      <View style={styles.fill}>
        <WebView
          source={{ uri: url }}
          style={styles.fill}
          onLoadStart={() => setLoading(true)}
          onLoadEnd={() => setLoading(false)}
          onShouldStartLoadWithRequest={handleNavigation}
        />
        {loading ? (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator color={colors.primary} size="large" />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  title: { fontFamily: font.black, fontSize: 16, color: colors.ink },
  close: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { fontFamily: font.bold, fontSize: 15, color: colors.ink },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cream,
  },
});
