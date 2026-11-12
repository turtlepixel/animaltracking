import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, font, radius } from './theme';

// A designed replacement for the system Alert box. Same call shape as
// Alert.alert, so screens just call Dialog.alert(title, body, buttons):
//
//   Dialog.alert('Stop following Nyx?', 'This can't be undone.', [
//     { text: 'Cancel', style: 'cancel' },
//     { text: 'Unfollow', style: 'destructive', onPress: … },
//   ]);
//
// <DialogHost /> is mounted once in the root layout and renders the card.

export interface DialogButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
}

interface DialogRequest {
  title: string;
  body?: string;
  buttons: DialogButton[];
}

let present: ((d: DialogRequest) => void) | null = null;
const queue: DialogRequest[] = [];

export const Dialog = {
  alert(title: string, body?: string, buttons?: DialogButton[]) {
    const d: DialogRequest = { title, body, buttons: buttons?.length ? buttons : [{ text: 'OK' }] };
    if (present) present(d);
    else queue.push(d); // host not mounted yet
  },
};

export function DialogHost() {
  const [stack, setStack] = useState<DialogRequest[]>([]);

  useEffect(() => {
    present = (d) => setStack((s) => [...s, d]);
    if (queue.length) setStack((s) => [...s, ...queue.splice(0)]);
    return () => {
      present = null;
    };
  }, []);

  const current = stack[0];
  const close = (b?: DialogButton) => {
    setStack((s) => s.slice(1));
    b?.onPress?.();
  };
  // Tapping outside (or Android back) acts as the cancel button when there is one.
  const cancel = current?.buttons.find((b) => b.style === 'cancel');
  const dismiss = () => (current && (cancel || current.buttons.length === 1) ? close(cancel ?? current.buttons[0]) : undefined);

  return (
    <Modal transparent visible={!!current} animationType="fade" onRequestClose={dismiss} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={dismiss}>
        {current ? (
          <Pressable style={styles.card} onPress={() => {}}>
            <Text style={styles.title}>{current.title}</Text>
            {current.body ? <Text style={styles.body}>{current.body}</Text> : null}
            <View style={styles.buttons}>
              {/* Main action first, cancel last. */}
              {[...current.buttons]
                .sort((a, b) => Number(a.style === 'cancel') - Number(b.style === 'cancel'))
                .map((b) => (
                  <Pressable
                    key={b.text}
                    style={[styles.btn, b.style === 'cancel' ? styles.btnCancel : b.style === 'destructive' ? styles.btnDanger : styles.btnPrimary]}
                    onPress={() => close(b)}
                    accessibilityRole="button"
                  >
                    <Text style={[styles.btnText, b.style === 'cancel' && styles.btnTextCancel]}>{b.text}</Text>
                  </Pressable>
                ))}
            </View>
          </Pressable>
        ) : null}
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(10,25,41,0.6)', alignItems: 'center', justifyContent: 'center', padding: 28 },
  card: { alignSelf: 'stretch', backgroundColor: colors.card, borderRadius: radius.xl, padding: 24 },
  title: { fontFamily: font.display, fontSize: 22, lineHeight: 27, color: colors.ink, textAlign: 'center' },
  body: { fontFamily: font.semibold, fontSize: 14.5, lineHeight: 22, color: colors.inkSoft, textAlign: 'center', marginTop: 10 },
  buttons: { gap: 8, marginTop: 20 },
  btn: { height: 50, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  btnPrimary: { backgroundColor: colors.primary },
  btnDanger: { backgroundColor: colors.terracotta },
  btnCancel: { backgroundColor: 'transparent' },
  btnText: { fontFamily: font.black, fontSize: 15, color: colors.onDark },
  btnTextCancel: { color: colors.inkSoft },
});
