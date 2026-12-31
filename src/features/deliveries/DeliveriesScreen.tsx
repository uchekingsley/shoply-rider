import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { formatNaira } from '../../services/api';
import type { DeliveryAssignment, RiderProfile } from '../../types/rider';
import { AppColors } from '../../shared/theme';

interface DeliveriesScreenProps {
  profile: RiderProfile | null;
  deliveries: DeliveryAssignment[];
  refreshing: boolean;
  togglingAvailability?: boolean;
  onRefresh: () => void;
  onToggleOnline: (next: boolean) => void;
  onSelectDelivery: (delivery: DeliveryAssignment) => void;
}

export function DeliveriesScreen({
  profile,
  deliveries,
  refreshing,
  togglingAvailability = false,
  onRefresh,
  onToggleOnline,
  onSelectDelivery,
}: DeliveriesScreenProps) {
  const [tab, setTab] = useState<'active' | 'completed' | 'issues'>('active');
  const [search, setSearch] = useState('');

  const isIssueLike = (s: string) =>
    s === 'issue_reported' || s === 'rejected' || s === 'returning_to_hub' || s === 'returned_to_hub';

  const statusPriority = (s: string) => {
    if (s === 'in_transit') return 0;
    if (s === 'picked_up') return 1;
    if (s === 'accepted') return 2;
    return 3;
  };

  const activeDeliveries = deliveries
    .filter((d) => d.status !== 'delivered' && !isIssueLike(d.status))
    .sort((a, b) => {
      const pDiff = statusPriority(a.status) - statusPriority(b.status);
      if (pDiff !== 0) return pDiff;
      return new Date(a.assignedAt).getTime() - new Date(b.assignedAt).getTime();
    });
  const totalActivePayout = activeDeliveries.reduce((sum, d) => sum + (d.riderFee || 0), 0);
  const stopOrderMap = new Map<string, number>();
  activeDeliveries.forEach((d, idx) => stopOrderMap.set(d.id, idx + 1));

  const q = search.trim().toLowerCase();
  const baseList =
    tab === 'active'
      ? activeDeliveries
      : tab === 'issues'
        ? deliveries.filter((d) => isIssueLike(d.status))
        : deliveries.filter((d) => d.status === 'delivered');
  const filtered = baseList.filter((d) => {
    if (!q) return true;
    const addr = d.order?.deliveryAddress;
    const hay = `${d.orderId} ${addr?.fullName || ''} ${addr?.cityOrLga || addr?.cityOrLGA || ''} ${addr?.state || ''}`.toLowerCase();
    return hay.includes(q);
  });

  const isApproved = profile?.verificationStatus === 'approved';

  return (
    <View style={styles.root}>
      {/* Top Status Card */}
      <View style={styles.headerCard}>
        <View>
          <Text style={styles.headerLabel}>Rider Status</Text>
          <Text style={styles.headerTitle}>
            {profile?.isOnline ? 'Online & Ready' : 'Offline'}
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
        <View style={styles.pendingBanner}>
          <Text style={styles.pendingText}>
            Verification status: {profile?.verificationStatus ?? 'pending'}. An admin must approve your account before you can go online.
          </Text>
        </View>
      )}

      {/* Tabs */}
      <View style={styles.tabs}>
        <Pressable
          onPress={() => setTab('active')}
          style={[styles.tab, tab === 'active' && styles.tabActive]}
        >
          <Text style={[styles.tabText, tab === 'active' && styles.tabTextActive]}>
            Active ({activeDeliveries.length})
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setTab('completed')}
          style={[styles.tab, tab === 'completed' && styles.tabActive]}
        >
          <Text style={[styles.tabText, tab === 'completed' && styles.tabTextActive]}>
            Completed ({deliveries.filter((d) => d.status === 'delivered').length})
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setTab('issues')}
          style={[styles.tab, tab === 'issues' && styles.tabActive]}
        >
          <Text style={[styles.tabText, tab === 'issues' && styles.tabTextActive]}>
            Issues ({deliveries.filter((d) => isIssueLike(d.status)).length})
          </Text>
        </Pressable>
      </View>

      {tab === 'active' && activeDeliveries.length >= 2 && (
        <View style={styles.routeBanner}>
          <View>
            <Text style={styles.routeBannerTitle}>
              Active Route • {activeDeliveries.length} Stops
            </Text>
            <Text style={styles.routeBannerSub}>
              Complete stops in order — each stop credits separately after PIN check.
            </Text>
          </View>
          <Text style={styles.routeBannerPayout}>{formatNaira(totalActivePayout)}</Text>
        </View>
      )}

      <TextInput
        style={styles.searchInput}
        placeholder="Search by order ID, customer, or city..."
        placeholderTextColor={AppColors.muted}
        value={search}
        onChangeText={setSearch}
      />

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No {tab} deliveries</Text>
            <Text style={styles.emptySub}>Pull down to refresh your dispatch queue.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const stopNum = tab === 'active' ? stopOrderMap.get(item.id) : undefined;
          return (
            <Pressable style={styles.card} onPress={() => onSelectDelivery(item)}>
              <View style={styles.cardTop}>
                <View style={styles.cardTitleRow}>
                  {stopNum !== undefined && activeDeliveries.length >= 2 && (
                    <View style={styles.stopBadge}>
                      <Text style={styles.stopBadgeText}>Stop {stopNum}</Text>
                    </View>
                  )}
                  <Text style={styles.orderId}>{item.orderId}</Text>
                </View>
                <View style={styles.statusPill}>
                  <Text style={styles.statusText}>{item.status.replace(/_/g, ' ')}</Text>
                </View>
              </View>

              <Text style={styles.customerName}>
                {item.order?.deliveryAddress?.fullName || 'Shoply Customer'}
              </Text>
              <Text style={styles.address} numberOfLines={2}>
                {item.order?.deliveryAddress?.streetAddress},{' '}
                {item.order?.deliveryAddress?.cityOrLga || item.order?.deliveryAddress?.cityOrLGA},{' '}
                {item.order?.deliveryAddress?.state}
              </Text>

              <View style={styles.cardBottom}>
                <Text style={styles.fee}>Fee: {formatNaira(item.riderFee)}</Text>
                <Text style={styles.cta}>Open Details →</Text>
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: AppColors.bg, paddingHorizontal: 16, paddingTop: 12 },
  headerCard: {
    backgroundColor: AppColors.obsidian,
    borderRadius: 20,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  switchWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerLabel: { color: AppColors.textSubtle, fontSize: 12, fontWeight: '600' },
  headerTitle: { color: AppColors.white, fontSize: 18, fontWeight: '800', marginTop: 2 },
  pendingBanner: {
    backgroundColor: AppColors.warningBg,
    borderColor: AppColors.warningBorder,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  pendingText: { color: AppColors.warningText, fontSize: 12, fontWeight: '600' },
  tabs: {
    flexDirection: 'row',
    backgroundColor: AppColors.white,
    borderRadius: 14,
    padding: 4,
    marginBottom: 12,
  },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  tabActive: { backgroundColor: AppColors.lime },
  tabText: { fontSize: 13, fontWeight: '700', color: AppColors.mutedMedium },
  tabTextActive: { color: AppColors.obsidian },
  list: { paddingBottom: 24, gap: 12 },
  card: {
    backgroundColor: AppColors.white,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: AppColors.border,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderId: { fontSize: 15, fontWeight: '800', color: AppColors.obsidian },
  statusPill: {
    backgroundColor: AppColors.limeBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusText: { fontSize: 11, fontWeight: '700', color: AppColors.limeTextDark, textTransform: 'capitalize' },
  customerName: { fontSize: 14, fontWeight: '700', color: AppColors.obsidian, marginTop: 8 },
  address: { fontSize: 12, color: AppColors.mutedDark, marginTop: 2 },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: AppColors.neutralBg,
  },
  fee: { fontSize: 13, fontWeight: '800', color: AppColors.obsidian },
  cta: { fontSize: 12, fontWeight: '700', color: AppColors.limeText },
  empty: { paddingVertical: 48, alignItems: 'center' },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: AppColors.obsidian },
  emptySub: { fontSize: 12, color: AppColors.mutedMedium, marginTop: 4 },
  searchInput: {
    marginBottom: 8,
    backgroundColor: AppColors.white,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
    color: AppColors.obsidian,
    borderWidth: 1,
    borderColor: AppColors.border,
  },
  routeBanner: {
    backgroundColor: AppColors.obsidian,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  routeBannerTitle: { color: AppColors.lime, fontSize: 13, fontWeight: '800' },
  routeBannerSub: { color: AppColors.borderLight, fontSize: 11, marginTop: 2 },
  routeBannerPayout: { color: AppColors.white, fontSize: 16, fontWeight: '900' },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  stopBadge: {
    backgroundColor: AppColors.obsidian,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  stopBadgeText: { color: AppColors.lime, fontSize: 10, fontWeight: '800' },
});

