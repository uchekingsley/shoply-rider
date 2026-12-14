import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { RiderProfile, RiderUser } from '../../types/rider';

interface ProfileScreenProps {
  user: RiderUser | null;
  profile: RiderProfile | null;
  onOpenSupport: () => void;
  onLogout: () => void;
}

export function ProfileScreen({
  user,
  profile,
  onOpenSupport,
  onLogout,
}: ProfileScreenProps) {
  return (
    <View style={styles.root}>
      <View style={styles.card}>
        <Text style={styles.name}>{user?.fullName || 'Shoply Rider'}</Text>
        <Text style={styles.sub}>{user?.email || user?.phoneNumber}</Text>
        <View style={styles.divider} />
        <Text style={styles.meta}>
          Vehicle: <Text style={styles.metaBold}>{profile?.vehicleType || 'motorcycle'}</Text>
        </Text>
        <Text style={styles.meta}>
          Plate: <Text style={styles.metaBold}>{profile?.plateNumber || 'Not set'}</Text>
        </Text>
        <Text style={styles.meta}>
          Verification:{' '}
          <Text style={styles.metaBold}>{profile?.verificationStatus || 'pending'}</Text>
        </Text>
      </View>

      <Pressable onPress={onOpenSupport} style={styles.menuBtn}>
        <Text style={styles.menuText}>Rider Support &amp; FAQs →</Text>
      </Pressable>

      <Pressable onPress={onLogout} style={styles.logoutBtn}>
        <Text style={styles.logoutText}>Sign Out</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F4F5F2', padding: 16, gap: 12 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    gap: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  name: { fontSize: 18, fontWeight: '800', color: '#141414' },
  sub: { fontSize: 13, color: '#666' },
  divider: { height: 1, backgroundColor: '#F3F4F6', marginVertical: 8 },
  meta: { fontSize: 13, color: '#555', textTransform: 'capitalize' },
  metaBold: { fontWeight: '700', color: '#141414' },
  menuBtn: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  menuText: { fontSize: 14, fontWeight: '700', color: '#141414' },
  logoutBtn: {
    backgroundColor: '#FEE2E2',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  logoutText: { color: '#B91C1C', fontSize: 14, fontWeight: '800' },
});
