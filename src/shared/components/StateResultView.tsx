import React from 'react';
import { StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../theme';
import { ActionButton } from './ActionButton';

type ResultVariant = 'success' | 'warning' | 'danger';

interface StateResultViewProps {
  variant: ResultVariant;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  extra?: React.ReactNode;
  primaryLabel: string;
  onPrimary: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}

const CIRCLE_COLORS: Record<ResultVariant, { bg: string; iconColor: string }> = {
  success: { bg: THEME.colors.lime, iconColor: THEME.colors.obsidian },
  warning: { bg: THEME.colors.warningSoft, iconColor: THEME.colors.warning },
  danger: { bg: THEME.colors.dangerSoft, iconColor: THEME.colors.danger },
};

export function StateResultView({
  variant,
  icon,
  title,
  subtitle,
  extra,
  primaryLabel,
  onPrimary,
  secondaryLabel,
  onSecondary,
}: StateResultViewProps) {
  const palette = CIRCLE_COLORS[variant];

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.center}>
        <View style={[styles.circle, { backgroundColor: palette.bg }]}>
          <Ionicons name={icon} size={34} color={palette.iconColor} />
        </View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        {extra}
        <ActionButton title={primaryLabel} onPress={onPrimary} style={styles.fullWidth} />
        {secondaryLabel && onSecondary ? (
          <ActionButton
            title={secondaryLabel}
            onPress={onSecondary}
            variant="ghost"
            style={styles.fullWidth}
          />
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.colors.bg },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: THEME.spacing.xl,
    gap: 14,
  },
  circle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: THEME.colors.obsidian,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: THEME.colors.muted,
    textAlign: 'center',
    lineHeight: 20,
  },
  fullWidth: { width: '100%' },
});

