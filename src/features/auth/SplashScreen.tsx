import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppColors } from '../../shared/theme';

export function SplashScreen({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 900);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <View style={styles.root}>
      <View style={styles.logo}>
        <Text style={styles.logoText}>S</Text>
      </View>
      <Text style={styles.title}>Shoply Rider</Text>
      <Text style={styles.sub}>Lagos • Abuja • Port Harcourt</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: AppColors.obsidian, alignItems: 'center', justifyContent: 'center' },
  logo: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: AppColors.lime,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  logoText: { fontSize: 36, fontWeight: '900', color: AppColors.obsidian },
  title: { fontSize: 26, fontWeight: '800', color: AppColors.white },
  sub: { fontSize: 13, color: AppColors.textSubtle, marginTop: 6 },
});

