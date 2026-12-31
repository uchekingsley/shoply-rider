import React from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { formatNaira } from '../../services/api';
import { DEFAULT_LAGOS_HUB } from '../../services/mapbox';
import { DeliveryMapView } from '../../shared/components';
import { useRiderStore } from '../../store/useRiderStore';
import type { DeliveryAssignment, RiderProfile, RiderUser } from '../../types/rider';
import { AppColors } from '../../shared/theme';

interface HomeScreenProps {
  user: RiderUser | null;
  profile: RiderProfile | null;
  deliveries: DeliveryAssignment[];
  togglingAvailability?: boolean;
  onToggleOnline: (next: boolean) => void;
  onSelectDelivery: (delivery: DeliveryAssignment) => void;
  onOpenDeliveries: () => void;
}

export function HomeScreen({
  user,
  profile,
  deliveries,
  togglingAvailability = false,
  onToggleOnline,
  onSelectDelivery,
  onOpenDeliveries,
}: HomeScreenProps) {
  const isApproved = profile?.verificationStatus === 'approved';
  const riderCoords = useRiderStore((s) => s.riderCoords);
  const completedCount = deliveries.filter((d) => d.status === 'delivered').length;
  const activeDelivery = deliveries.find(
    (d) => d.status !== 'delivered' && d.status !== 'rejected'
  );
  const initials = (user?.fullName || 'SR')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.greeting}>Welcome back,</Text>
          <Text style={styles.name}>{user?.fullName || 'Shoply Rider'}</Text>
        </View>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
      </View>

      <View style={styles.darkCard}>
        <View>
          <Text style={styles.darkLabel}>Availability Status</Text>
          <Text style={styles.darkTitle}>
            {profile?.isOnline ? 'Online & Accepting' : 'Offline'}
          </Text>
          <Text style={styles.darkSub}>
            {profile?.vehicleType || 'motorcycle'} • {profile?.plateNumber || 'No plate'}
          </Text>
        </View>
        <View style={styles.switchWrap}>
          {togglingAvailability ? (
            <ActivityIndicator size="small" color={AppColors.lime} />
          ) : null}
          <Switch
            value={Boolean(profile?.isOnline)}
            onValueChange={onToggleOnline}
            disabled={!isApproved || togglingAvailability}
            trackColor={{ false: AppColors.textDark, true: AppColors.lime }}
            thumbColor={AppColors.white}
          />
        </View>
      </View>

      {!isApproved && (
        <View style={styles.warnBanner}>
          <Text style={styles.warnText}>
            Verification: {profile?.verificationStatus ?? 'pending'}. Admin approval is required before going online.
          </Text>
        </View>
      )}

      <View style={styles.kpiRow}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Total Earnings</Text>
          <Text style={styles.kpiValue}>{formatNaira(profile?.totalEarnings ?? 0)}</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Completed Trips</Text>
          <Text style={styles.kpiValue}>{completedCount}</Text>
        </View>
      </View>

      {profile?.isOnline && (
        <DeliveryMapView
          badgeText="LIVE RIDER RADAR"
          title="You are visible to dispatch"
          subtitle="Live GPS active inside Shoply Rider"
          origin={riderCoords ? [riderCoords.lng, riderCoords.lat] : DEFAULT_LAGOS_HUB}
          height={190}
        />
      )}

      {activeDelivery ? (
        <Pressable
          style={styles.assignCard}
          onPress={() => onSelectDelivery(activeDelivery)}
        >
          <View style={styles.assignTop}>
            <View style={styles.pill}>
              <Text style={styles.pillText}>{activeDelivery.status.replace('_', ' ')}</Text>
            </View>
            <Text style={styles.fee}>{formatNaira(activeDelivery.riderFee)}</Text>
          </View>
          <Text style={styles.assignOrder}>{activeDelivery.orderId}</Text>
          <Text style={styles.assignAddr} numberOfLines={2}>
            Drop-off: {activeDelivery.order?.deliveryAddress?.streetAddress},{' '}
            {activeDelivery.order?.deliveryAddress?.state}
          </Text>
          <View style={styles.ctaBtn}>
            <Text style={styles.ctaText}>Open Active Delivery →</Text>
          </View>
        </Pressable>
      ) : (
        <Pressable style={styles.emptyCard} onPress={onOpenDeliveries}>
          <Text style={styles.emptyTitle}>No active delivery right now</Text>
          <Text style={styles.emptySub}>Tap to view your delivery history or pull to refresh.</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: AppColors.bg },
  content: { padding: 16, gap: 14, paddingBottom: 24 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greeting: { fontSize: 12, color: AppColors.mutedMedium, fontWeight: '600' },
  name: { fontSize: 22, fontWeight: '800', color: AppColors.obsidian },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 999,
    backgroundColor: AppColors.obsidian,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: AppColors.lime, fontWeight: '800', fontSize: 15 },
  darkCard: {
    backgroundColor: AppColors.obsidian,
    borderRadius: 20,
    padding: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  switchWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  darkLabel: { color: AppColors.textSubtle, fontSize: 11, fontWeight: '600' },
  darkTitle: { color: AppColors.white, fontSize: 18, fontWeight: '800', marginTop: 2 },
  darkSub: { color: AppColors.lime, fontSize: 11, fontWeight: '600', marginTop: 4, textTransform: 'capitalize' },
  warnBanner: {
    backgroundColor: AppColors.warningBg,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: AppColors.warningBorder,
  },
  warnText: { color: AppColors.warningText, fontSize: 12, fontWeight: '600' },
  kpiRow: { flexDirection: 'row', gap: 10 },
  kpiCard: {
    flex: 1,
    backgroundColor: AppColors.white,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: AppColors.border,
  },
  kpiLabel: { fontSize: 12, color: AppColors.mutedMedium, fontWeight: '600' },
  kpiValue: { fontSize: 22, fontWeight: '800', color: AppColors.obsidian, marginTop: 4 },
  assignCard: {
    backgroundColor: AppColors.white,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1.5,
    borderColor: AppColors.lime,
    gap: 6,
  },
  assignTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pill: { backgroundColor: AppColors.limeBg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  pillText: { fontSize: 11, fontWeight: '700', color: AppColors.limeTextDark, textTransform: 'capitalize' },
  fee: { fontSize: 15, fontWeight: '800', color: AppColors.obsidian },
  assignOrder: { fontSize: 16, fontWeight: '800', color: AppColors.obsidian, marginTop: 4 },
  assignAddr: { fontSize: 12, color: AppColors.mutedDark },
  ctaBtn: {
    marginTop: 8,
    backgroundColor: AppColors.lime,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  ctaText: { color: AppColors.obsidian, fontSize: 13, fontWeight: '800' },
  emptyCard: {
    backgroundColor: AppColors.white,
    borderRadius: 18,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: AppColors.border,
  },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: AppColors.obsidian },
  emptySub: { fontSize: 12, color: AppColors.mutedMedium, marginTop: 4, textAlign: 'center' },
});

