import React from 'react';
import {
  ActivityIndicator,
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  ViewStyle,
} from 'react-native';
import { THEME } from '../theme';
import { AppColors } from '../theme';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'dark';

interface ActionButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

const VARIANT_STYLES: Record<
  ButtonVariant,
  { container: ViewStyle; textColor: string; spinnerColor: string }
> = {
  primary: {
    container: { backgroundColor: THEME.colors.lime },
    textColor: THEME.colors.obsidian,
    spinnerColor: THEME.colors.obsidian,
  },
  dark: {
    container: { backgroundColor: THEME.colors.obsidian },
    textColor: THEME.colors.lime,
    spinnerColor: THEME.colors.lime,
  },
  secondary: {
    container: {
      backgroundColor: THEME.colors.bg,
      borderWidth: 1,
      borderColor: THEME.colors.border,
    },
    textColor: THEME.colors.obsidian,
    spinnerColor: THEME.colors.obsidian,
  },
  danger: {
    container: { backgroundColor: THEME.colors.danger },
    textColor: AppColors.white,
    spinnerColor: AppColors.white,
  },
  ghost: {
    container: { backgroundColor: 'transparent', paddingVertical: 10 },
    textColor: THEME.colors.danger,
    spinnerColor: THEME.colors.danger,
  },
};

export function ActionButton({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
}: ActionButtonProps) {
  const palette = VARIANT_STYLES[variant];
  const isDisabled = disabled || loading;

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      style={[styles.base, palette.container, isDisabled && styles.disabled, style]}
    >
      {loading ? (
        <ActivityIndicator color={palette.spinnerColor} />
      ) : (
        <Text style={[styles.text, { color: palette.textColor }]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: THEME.radius.md,
    paddingVertical: 15,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: 15,
    fontWeight: '800',
  },
  disabled: {
    opacity: 0.6,
  },
});

