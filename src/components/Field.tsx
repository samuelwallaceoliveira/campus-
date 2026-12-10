import React from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { colors } from '@/theme/colors';

type Props = TextInputProps & { label: string; hint?: string; error?: string };
export function Field({ label, hint, error, style, ...props }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor="#9AA69D"
        style={[styles.input, props.multiline && styles.multiline, error && styles.invalid, style]}
        accessibilityLabel={label}
        {...props}
      />
      {error ? <Text style={styles.error}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}
const styles = StyleSheet.create({
  wrap: { gap: 7, marginBottom: 15 },
  label: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  input: { minHeight: 52, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: '#FFFFFF', paddingHorizontal: 15, color: colors.ink, fontSize: 15 },
  multiline: { minHeight: 112, paddingTop: 13, textAlignVertical: 'top' },
  invalid: { borderColor: colors.danger },
  hint: { color: colors.muted, fontSize: 12 },
  error: { color: colors.danger, fontSize: 12 },
});
