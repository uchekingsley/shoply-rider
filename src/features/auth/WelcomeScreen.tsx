import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppColors } from '../../shared/theme';

interface WelcomeScreenProps {
  onRegister: () => void;
  onLogin: () => void;
}

export function WelcomeScreen({ onRegister, onLogin }: WelcomeScreenProps) {
  return (
    <View style={styles.root}>
      <View style={styles.logo}>
        <Text style={styles.logoText}>S</Text>
      </View>
      <Text style={styles.title}>Deliver with Shoply</Text>
      <Text style={styles.sub}>
        Accept verified dispatch orders, track your daily payouts in ₦, and deliver across Nigeria.
      </Text>

      <View style={styles.actions}>
        <Pressable onPress={onRegister} style={styles.primaryBtn}>
          <Text style={styles.primaryText}>Register as a Rider</Text>
        </Pressable>
        <Pressable onPress={onLogin} style={styles.secondaryBtn}>
          <Text style={styles.secondaryText}>Sign In</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: AppColors.obsidian, justifyContent: 'center', padding: 24 },
  logo: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: AppColors.lime,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  logoText: { fontSize: 28, fontWeight: '900', color: AppColors.obsidian },
  title: { fontSize: 28, fontWeight: '800', color: AppColors.white },
  sub: { fontSize: 14, color: AppColors.textSubtle, marginTop: 8, lineHeight: 20 },
  actions: { marginTop: 32, gap: 12 },
  primaryBtn: {
    backgroundColor: AppColors.lime,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  primaryText: { color: AppColors.obsidian, fontSize: 15, fontWeight: '800' },
  secondaryBtn: {
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  secondaryText: { color: AppColors.white, fontSize: 15, fontWeight: '700' },
});

