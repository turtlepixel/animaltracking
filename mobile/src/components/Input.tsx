import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { colors, font, line } from '../theme';

/** Labelled text field; the border turns coral while you type and red on an error. */
export const Input = React.forwardRef<TextInput, TextInputProps & { label: string; error?: string | null }>(
  function Input({ label, error, style, onFocus, onBlur, ...rest }, ref) {
    const [focused, setFocused] = useState(false);
    return (
      <View style={style}>
        <Text style={styles.label}>{label}</Text>
        <TextInput
          ref={ref}
          placeholderTextColor={colors.muted}
          style={[styles.input, focused && styles.inputFocused, !!error && styles.inputError]}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...rest}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  label: { fontFamily: font.title, fontSize: 15, color: colors.ink, marginBottom: 6 },
  input: {
    height: 54,
    borderRadius: 16,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderBottomWidth: 3.5,
    borderColor: line,
    paddingHorizontal: 16,
    fontFamily: font.bold,
    fontSize: 16,
    color: colors.ink,
  },
  inputFocused: { borderColor: colors.primary },
  inputError: { borderColor: colors.terracotta },
  error: { fontFamily: font.bold, fontSize: 12.5, color: colors.terracotta, marginTop: 5 },
});
