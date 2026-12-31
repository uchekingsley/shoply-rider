import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { THEME } from '../theme';
import { AppColors } from '../theme';

interface SummaryHeroProps {
  label: string;
  value: string;
  subtitle?: string;
}

export function SummaryHero({ label, value, subtitle }: SummaryHeroProps) {
  return (
    <View style={styles.banner}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: THEME.colors.obsidian,
    borderRadius: THEME.radius.lg,
    padding: 18,
    alignItems: 'center',
  },
  label: {
    color: AppColors.mutedLight,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  value: {
    color: THEME.colors.lime,
    fontSize: 28,
    fontWeight: '900',
    marginVertical: 4,
  },
  subtitle: {
    color: THEME.colors.lightText,
    fontSize: 12,
    textAlign: 'center',
  },
});

