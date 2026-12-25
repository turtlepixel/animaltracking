import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import type { ShouldStartLoadRequest } from 'react-native-webview/lib/WebViewTypes';
import { Icon } from '@/components/Icon';
import { colors, font } from '@/theme';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;

export default function Pay() {
  const { url, orderId } = useLocalSearchParams<{ url: string; orderId?: string }>();
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [html, setHtml] = useState<string | null>(null);
  const [loadError, setLoadError] = useState('');

  // The dev mock page is served from the Supabase functions domain, which
  // forces text/plain on HTML responses — so fetch the markup and render it
  // inline instead. Real provider pages (Paysera) load by URL as normal.
  const isMock = !!url && url.includes('/functions/v1/mock-pay');

  useEffect(() => {
    if (!isMock || !url) return;
    fetch(url)
      .then((r) => r.text())
      .then(setHtml)
      .catch(() => setLoadError('Could not load the payment page. Check your connection and try again.'));
  }, [isMock, url]);

  function handleNavigation(request: ShouldStartLoadRequest): boolean {
    // The old wanderwild:// scheme still arrives until the payment functions are redeployed.
    if (/^(wanderling|wanderwild):\/\//.test(request.url)) {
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

  const source = isMock ? (html ? { html, baseUrl: SUPABASE_URL } : null) : { uri: url };

  return (
    <View style={[styles.fill, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Secure payment</Text>
        <Pressable style={styles.close} onPress={() => router.back()}>
          <Icon name="close" size={18} color={colors.ink} />
        </Pressable>
      </View>

      <View style={styles.fill}>
        {loadError ? (
          <View style={styles.loadingOverlay}>
            <Text style={styles.errorText}>{loadError}</Text>
          </View>
        ) : source ? (
          <WebView
            source={source}
            style={styles.fill}
            originWhitelist={['*']}
            onLoadStart={() => setLoading(true)}
            onLoadEnd={() => setLoading(false)}
            onShouldStartLoadWithRequest={handleNavigation}
          />
        ) : null}
        {loading && !loadError ? (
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
    padding: 24,
  },
  errorText: { fontFamily: font.bold, fontSize: 14, color: colors.terracotta, textAlign: 'center' },
});
