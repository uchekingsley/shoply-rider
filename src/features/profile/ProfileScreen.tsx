import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ActionButton, StatusBadge, SurfaceCard } from '../../shared/components';
import { THEME } from '../../shared/theme';
import type { RiderProfile, RiderUser } from '../../types/rider';

interface ProfileScreenProps {
  user: RiderUser | null;
  profile: RiderProfile | null;
  onOpenPersonal?: () => void;
  onOpenVehicle?: () => void;
  onOpenDocuments?: () => void;
  onOpenAccountStatus?: () => void;
  onOpenSettings?: () => void;
  onOpenFaq?: () => void;
  onOpenSupport: () => void;
  onLogout: () => void;
}

export function ProfileScreen({
  user,
  profile,
  onOpenPersonal,
  onOpenVehicle,
  onOpenDocuments,
  onOpenAccountStatus,
  onOpenSettings,
  onOpenFaq,
  onOpenSupport,
  onLogout,
}: ProfileScreenProps) {
  const menuItems = [
    { label: 'Personal Information', icon: 'person-outline' as const, onPress: onOpenPersonal },
    { label: 'Vehicle Details', icon: 'bicycle-outline' as const, onPress: onOpenVehicle },
    { label: 'KYC Documents', icon: 'document-text-outline' as const, onPress: onOpenDocuments },
    { label: 'Account Status', icon: 'shield-checkmark-outline' as const, onPress: onOpenAccountStatus },
    { label: 'Settings & Security', icon: 'settings-outline' as const, onPress: onOpenSettings },
    { label: 'FAQs', icon: 'help-circle-outline' as const, onPress: onOpenFaq },
    { label: 'Rider Support & Tickets', icon: 'chatbubble-ellipses-outline' as const, onPress: onOpenSupport },
  ].filter((item) => Boolean(item.onPress));

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <SurfaceCard>
        <View style={styles.topRow}>
          <View>
            <Text style={styles.name}>{user?.fullName || 'Shoply Rider'}</Text>
            <Text style={styles.sub}>{user?.email || user?.phoneNumber}</Text>
          </View>
          <StatusBadge status={profile?.verificationStatus || 'pending'} />
        </View>
        <View style={styles.divider} />
        <Text style={styles.meta}>
          Vehicle: <Text style={styles.metaBold}>{profile?.vehicleType || 'motorcycle'}</Text> •{' '}
          Plate: <Text style={styles.metaBold}>{profile?.plateNumber || 'Not set'}</Text>
        </Text>
      </SurfaceCard>

      <SurfaceCard style={styles.menuGroup}>
        {menuItems.map((item, idx) => (
          <TouchableOpacity
            key={item.label}
            onPress={item.onPress}
            style={[styles.menuRow, idx > 0 && styles.menuBorder]}
          >
            <View style={styles.menuLeft}>
              <Ionicons name={item.icon} size={18} color={THEME.colors.obsidian} />
              <Text style={styles.menuText}>{item.label}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={THEME.colors.muted} />
          </TouchableOpacity>
        ))}
      </SurfaceCard>

      <ActionButton title="Sign Out" variant="danger" onPress={onLogout} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: THEME.colors.bg },
  content: { padding: THEME.spacing.lg, gap: THEME.spacing.md, paddingBottom: 32 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  name: { fontSize: 18, fontWeight: '800', color: THEME.colors.obsidian },
  sub: { fontSize: 13, color: THEME.colors.muted, marginTop: 2 },
  divider: { height: 1, backgroundColor: THEME.colors.bg, marginVertical: 12 },
  meta: { fontSize: 13, color: THEME.colors.textSecondary, textTransform: 'capitalize' },
  metaBold: { fontWeight: '700', color: THEME.colors.obsidian },
  menuGroup: { paddingVertical: 4 },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  menuBorder: { borderTopWidth: 1, borderTopColor: THEME.colors.bg },
  menuLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  menuText: { fontSize: 14, fontWeight: '700', color: THEME.colors.obsidian },
});
