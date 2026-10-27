import { useCallback, useEffect, useRef, useState } from 'react';
import { Dimensions, Keyboard, Platform, type NativeScrollEvent, type NativeSyntheticEvent, ScrollView, TextInput } from 'react-native';

/**
 * Manual keyboard handling for forms (the pattern from checkout.tsx): Android
 * edge-to-edge (SDK 54) breaks adjustResize, so KeyboardAvoidingView leaves
 * fields covered. Pad the scroll content by the keyboard height and scroll the
 * focused field into view.
 *
 *   const kb = useKeyboardPadding();
 *   <ScrollView ref={kb.scrollRef} onScroll={kb.onScroll} scrollEventThrottle={16}
 *     contentContainerStyle={{ paddingBottom: base + kb.pad }}>
 *     <TextInput {...kb.field('email')} />
 */
export function useKeyboardPadding() {
  const scrollRef = useRef<ScrollView>(null);
  const scrollY = useRef(0);
  const kbHeight = useRef(0);
  const focused = useRef<TextInput | null>(null);
  const refs = useRef<Record<string, TextInput | null>>({});
  const [pad, setPad] = useState(0);

  const ensureVisible = useCallback(() => {
    const input = focused.current;
    const kb = kbHeight.current;
    if (!input || !kb) return;
    input.measureInWindow((_x, y, _w, h) => {
      const winH = Dimensions.get('window').height;
      const overlap = y + h + 16 - (winH - kb);
      if (overlap > 0) scrollRef.current?.scrollTo({ y: scrollY.current + overlap, animated: true });
    });
  }, []);

  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvt, (e) => {
      kbHeight.current = e.endCoordinates.height;
      setPad(e.endCoordinates.height);
      setTimeout(ensureVisible, 60);
    });
    const hide = Keyboard.addListener(hideEvt, () => {
      kbHeight.current = 0;
      setPad(0);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, [ensureVisible]);

  const field = useCallback(
    (key: string) => ({
      ref: (r: TextInput | null) => {
        refs.current[key] = r;
      },
      onFocus: () => {
        focused.current = refs.current[key] ?? null;
        setTimeout(ensureVisible, 60);
      },
    }),
    [ensureVisible],
  );

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollY.current = e.nativeEvent.contentOffset.y;
  }, []);

  return { scrollRef, pad, field, onScroll };
}
