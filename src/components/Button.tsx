import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { colors } from '@/theme/colors';

type Props = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  label: string;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  loading?: boolean;
  compact?: boolean;
};

export function Button({ label, variant = 'primary', loading, compact, disabled, style, ...props }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        compact && styles.compact,
        variant === 'primary' && styles.primary,
        variant === 'secondary' && styles.secondary,
        variant === 'ghost' && styles.ghost,
        variant === 'danger' && styles.danger,
        (disabled || loading) && styles.disabled,
        pressed && !disabled && styles.pressed,
        style,
      ]}
      {...props}
    >
      {loading ? <ActivityIndicator color={variant === 'primary' ? '#fff' : colors.forest} /> : (
        <Text style={[styles.label, variant === 'secondary' && styles.secondaryLabel, variant === 'ghost' && styles.ghostLabel, variant === 'danger' && styles.dangerLabel]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  compact: { minHeight: 42, borderRadius: 13, paddingHorizontal: 14 },
  primary: { backgroundColor: colors.forest },
  secondary: { backgroundColor: colors.mint, borderWidth: 1, borderColor: colors.mintStrong },
  ghost: { backgroundColor: 'transparent' },
  danger: { backgroundColor: colors.dangerBg },
  disabled: { opacity: 0.55 },
  pressed: { opacity: 0.84, transform: [{ scale: 0.99 }] },
  label: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  secondaryLabel: { color: colors.forest },
  ghostLabel: { color: colors.forest, fontWeight: '700' },
  dangerLabel: { color: colors.danger },
});
