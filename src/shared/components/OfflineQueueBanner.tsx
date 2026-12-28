import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { THEME } from '../theme';

export function OfflineQueueBanner({
  queuedCount,
  onSync,
}: {
  queuedCount: number;
  onSync: () => Promise<number>;
}) {
  const [syncing, setSyncing] = useState(false);

  if (queuedCount <= 0) return null;

  const handlePress = async () => {
    setSyncing(true);
    try {
      await onSync();
    } finally {
      setSyncing(false);
    }
  };

  return (
    <View style={styles.banner}>
      <View style={styles.textWrap}>
        <Text style={styles.title}>{queuedCount} offline action(s) pending</Text>
        <Text style={styles.sub}>Will auto-sync when connection stabilizes.</Text>
      </View>
      <TouchableOpacity
        onPress={() => void handlePress()}
        style={[styles.btn, syncing && styles.btnDisabled]}
        disabled={syncing}
      >
        {syncing ? <ActivityIndicator size="small" color={THEME.colors.obsidian} /> : null}
        <Text style={styles.btnText}>{syncing ? 'Syncing...' : 'Retry'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: THEME.colors.obsidian,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  textWrap: { flex: 1 },
  title: { color: THEME.colors.lime, fontSize: 12, fontWeight: '800' },
  sub: { color: THEME.colors.lightText, fontSize: 11 },
  btn: {
    backgroundColor: THEME.colors.lime,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: THEME.radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  btnDisabled: { opacity: 0.65 },
  btnText: { color: THEME.colors.obsidian, fontSize: 11, fontWeight: '800' },
});

