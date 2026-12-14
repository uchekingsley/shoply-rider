import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';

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
  root: { flex: 1, backgroundColor: '#141414', alignItems: 'center', justifyContent: 'center' },
  logo: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: '#94C83D',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  logoText: { fontSize: 36, fontWeight: '900', color: '#141414' },
  title: { fontSize: 26, fontWeight: '800', color: '#FFFFFF' },
  sub: { fontSize: 13, color: '#A3A3A3', marginTop: 6 },
});

