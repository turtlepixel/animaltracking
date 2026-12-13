import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { View } from 'react-native';
import { router, Stack, useRootNavigationState } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black } from '@expo-google-fonts/nunito';
import { Fredoka_600SemiBold, Fredoka_700Bold } from '@expo-google-fonts/fredoka';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { AuthProvider } from '@/auth';
import { CartProvider } from '@/cart';
import { DialogHost } from '@/dialog';
import { onNoticeTapped } from '@/notifications';
import { PrefsProvider } from '@/prefs';
import { colors } from '@/theme';

/** Tapping a journey notice opens that animal's journey, once the navigator is ready (also on a cold start). */
function NoticeTaps() {
  const ready = !!useRootNavigationState()?.key;
  useEffect(() => (ready ? onNoticeTapped((url) => router.push(url as never)) : undefined), [ready]);
  return null;
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    Nunito_900Black,
    Fredoka_600SemiBold,
    Fredoka_700Bold,
  });

  if (!fontsLoaded) {
    return <View style={{ flex: 1, backgroundColor: colors.cream }} />; // matches the splash
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <PrefsProvider>
        <SafeAreaProvider>
          <BottomSheetModalProvider>
            <AuthProvider>
              <CartProvider>
                <StatusBar style="auto" />
                <Stack
                  screenOptions={{
                    headerShown: false,
                    contentStyle: { backgroundColor: colors.cream },
                  }}
                >
                  <Stack.Screen name="index" />
                  <Stack.Screen name="(tabs)" />
                  <Stack.Screen name="scan" options={{ presentation: 'modal' }} />
                  <Stack.Screen name="reveal" options={{ gestureEnabled: false }} />
                  <Stack.Screen name="checkout" />
                  <Stack.Screen name="pay" options={{ gestureEnabled: false }} />
                  <Stack.Screen name="order/[id]" />
                  <Stack.Screen name="orders" />
                  <Stack.Screen name="my-animals" />
                  <Stack.Screen name="card/[id]" />
                  <Stack.Screen name="set/[id]" />
                  <Stack.Screen name="impact" />
                  <Stack.Screen name="relic" options={{ presentation: 'modal' }} />
                  <Stack.Screen name="quiz" options={{ presentation: 'modal' }} />
                  <Stack.Screen name="play" options={{ presentation: 'modal' }} />
                  <Stack.Screen name="battle" options={{ presentation: 'modal' }} />
                  <Stack.Screen name="camera/[id]" options={{ presentation: 'fullScreenModal' }} />
                  <Stack.Screen name="predict/[id]" options={{ presentation: 'modal' }} />
                  <Stack.Screen name="topic/[id]" />
                  <Stack.Screen name="cart" options={{ presentation: 'modal' }} />
                  <Stack.Screen name="sign-in" options={{ presentation: 'modal' }} />
                </Stack>
                <DialogHost />
                <NoticeTaps />
              </CartProvider>
            </AuthProvider>
          </BottomSheetModalProvider>
        </SafeAreaProvider>
      </PrefsProvider>
    </GestureHandlerRootView>
  );
}
