import React from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { colors, font, radius } from '../theme';

export const Input = React.forwardRef<TextInput, TextInputProps & { label: string; error?: string | null }>(
  function Input({ label, error, style, ...rest }, ref) {
    return (
      <View style={style}>
        <Text style={styles.label}>{label}</Text>
        <TextInput
          ref={ref}
          placeholderTextColor={colors.faint}
          style={[styles.input, !!error && styles.inputError]}
          {...rest}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  label: { fontFamily: font.extrabold, fontSize: 12.5, color: colors.muted, marginBottom: 6 },
  input: {
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: 'rgba(27,42,65,0.12)',
    paddingHorizontal: 16,
    fontFamily: font.bold,
    fontSize: 15,
    color: colors.ink,
  },
  inputError: { borderColor: colors.terracotta },
  error: { fontFamily: font.bold, fontSize: 11.5, color: colors.terracotta, marginTop: 5 },
});
