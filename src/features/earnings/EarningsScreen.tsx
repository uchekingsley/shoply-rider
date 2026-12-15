import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { formatNaira } from '../../services/api';
import { ActionButton, SurfaceCard } from '../../shared/components';
import { THEME } from '../../shared/theme';
import type { DeliveryAssignment, RiderProfile } from '../../types/rider';

interface EarningsScreenProps {
  profile: RiderProfile | null;
  deliveries: DeliveryAssignment[];
  availableBalance?: number;
  onWithdraw?: () => void;
  onViewTransactions?: () => void;
  onManageBanks?: () => void;
}

export function EarningsScreen({
  profile,
  deliveries,
  availableBalance,
  onWithdraw,
  onViewTransactions,
  onManageBanks,
}: EarningsScreenProps) {
  const completed = deliveries.filter((d) => d.status === 'delivered');
  const balance = availableBalance ?? profile?.totalEarnings ?? 0;

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.pageTitle}>Earnings &amp; Payouts</Text>

      <SurfaceCard dark>
        <Text style={styles.heroLabel}>Available Balance</Text>
        <Text style={styles.heroValue}>{formatNaira(balance)}</Text>
        <Text style={styles.heroSub}>{completed.length} completed deliveries</Text>
        {onWithdraw ? (
          <ActionButton title="Withdraw to Bank" onPress={onWithdraw} style={styles.withdrawBtn} />
        ) : null}
      </SurfaceCard>

      {(onViewTransactions || onManageBanks) && (
        <View style={styles.quickRow}>
          {onViewTransactions ? (
            <TouchableOpacity style={styles.quickBtn} onPress={onViewTransactions}>
              <Text style={styles.quickBtnText}>All Transactions</Text>
            </TouchableOpacity>
          ) : null}
          {onManageBanks ? (
            <TouchableOpacity style={styles.quickBtn} onPress={onManageBanks}>
              <Text style={styles.quickBtnText}>Bank Accounts</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      )}

      <SurfaceCard label="RECENT TRIP PAYOUTS">
        {completed.length === 0 ? (
          <Text style={styles.empty}>No completed trip payouts yet.</Text>
        ) : (
          completed.map((d) => (
            <View key={d.id} style={styles.txRow}>
              <View>
                <Text style={styles.txTitle}>Order {d.orderId}</Text>
                <Text style={styles.txSub}>
                  {d.deliveredAt ? new Date(d.deliveredAt).toLocaleDateString() : 'Completed'}
                </Text>
              </View>
              <Text style={styles.txAmount}>+{formatNaira(d.riderFee)}</Text>
            </View>
          ))
        )}
      </SurfaceCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: THEME.colors.bg },
  content: { padding: THEME.spacing.lg, gap: 14, paddingBottom: 28 },
  pageTitle: { fontSize: 22, fontWeight: '800', color: THEME.colors.obsidian },
  heroLabel: { color: '#A3A3A3', fontSize: 12, fontWeight: '600' },
  heroValue: { color: THEME.colors.lime, fontSize: 32, fontWeight: '800', marginTop: 4 },
  heroSub: { color: THEME.colors.lightText, fontSize: 12, marginTop: 2 },
  withdrawBtn: { marginTop: 14 },
  quickRow: { flexDirection: 'row', gap: 10 },
  quickBtn: {
    flex: 1,
    backgroundColor: THEME.colors.card,
    borderRadius: THEME.radius.md,
    paddingVertical: 13,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  quickBtnText: { fontSize: 13, fontWeight: '700', color: THEME.colors.obsidian },
  empty: { fontSize: 12, color: THEME.colors.muted },
  txRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.bg,
  },
  txTitle: { fontSize: 13, fontWeight: '700', color: THEME.colors.obsidian },
  txSub: { fontSize: 11, color: THEME.colors.muted },
  txAmount: { fontSize: 14, fontWeight: '800', color: THEME.colors.success },
});
