import React from 'react';
import { StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { THEME } from '../theme';
import { AppColors } from '../theme';

interface SurfaceCardProps {
  children: React.ReactNode;
  label?: string;
  active?: boolean;
  dark?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function SurfaceCard({
  children,
  label,
  active = false,
  dark = false,
  onPress,
  style,
}: SurfaceCardProps) {
  const cardStyle = [
    styles.card,
    dark && styles.cardDark,
    active && styles.cardActive,
    style,
  ];

  const content = (
    <>
      {label ? <Text style={[styles.label, dark && styles.labelDark]}>{label}</Text> : null}
      {children}
    </>
  );

  if (onPress) {
    return (
      <TouchableOpacity style={cardStyle} onPress={onPress} activeOpacity={0.85}>
        {content}
      </TouchableOpacity>
    );
  }

  return <View style={cardStyle}>{content}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: THEME.colors.card,
    borderRadius: THEME.radius.lg,
    padding: THEME.spacing.lg,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  cardDark: {
    backgroundColor: THEME.colors.obsidian,
    borderColor: THEME.colors.obsidian,
  },
  cardActive: {
    borderColor: THEME.colors.lime,
    borderWidth: 2,
  },
  label: {
    fontSize: 11,
    fontWeight: '800',
    color: THEME.colors.muted,
    marginBottom: 6,
    letterSpacing: 0.4,
  },
  labelDark: {
    color: AppColors.mutedLight,
  },
});

