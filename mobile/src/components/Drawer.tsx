import React, { forwardRef, useCallback } from 'react';
import { StyleSheet, Text, useWindowDimensions } from 'react-native';
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetScrollView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, font } from '@/theme';

/**
 * A drawer that slides up from the bottom with a title and scrollable content,
 * sized to fit what's in it (up to most of the screen). Open it with
 * `ref.current?.present()`, close with `dismiss()` or a swipe down.
 */
export const Drawer = forwardRef<BottomSheetModal, { title: string; children: React.ReactNode; onDismiss?: () => void }>(
  function Drawer({ title, children, onDismiss }, ref) {
    const insets = useSafeAreaInsets();
    const { height } = useWindowDimensions();
    const backdrop = useCallback(
      (props: BottomSheetBackdropProps) => <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} opacity={0.45} />,
      [],
    );
    return (
      <BottomSheetModal
        ref={ref}
        enableDynamicSizing
        maxDynamicContentSize={height * 0.86}
        backdropComponent={backdrop}
        backgroundStyle={styles.bg}
        handleIndicatorStyle={styles.handle}
        onDismiss={onDismiss}
      >
        <BottomSheetScrollView contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 28 }]}>
          <Text style={styles.title}>{title}</Text>
          {children}
        </BottomSheetScrollView>
      </BottomSheetModal>
    );
  },
);

const styles = StyleSheet.create({
  bg: { backgroundColor: colors.cream, borderTopLeftRadius: 30, borderTopRightRadius: 30 },
  handle: { backgroundColor: colors.handle, width: 46, height: 5 },
  body: { paddingHorizontal: 22, paddingTop: 6, gap: 16 },
  title: { fontFamily: font.display, fontSize: 30, color: colors.ink },
});
