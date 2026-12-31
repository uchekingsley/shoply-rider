import React from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { DAILY_WITHDRAWAL_LIMIT_NGN, formatNaira } from '../../services/api';
import { ActionButton, SurfaceCard } from '../../shared/components';
import { THEME } from '../../shared/theme';
import type { DeliveryAssignment, RiderPayoutRecord, RiderProfile } from '../../types/rider';
import { AppColors } from '../../shared/theme';

interface EarningsScreenProps {
  profile: RiderProfile | null;
  deliveries: DeliveryAssignment[];
  availableBalance?: number;
  pendingEarnings?: number;
  reservedWithdrawals?: number;
  remainingDailyLimit?: number;
  payouts?: RiderPayoutRecord[];
  refreshing?: boolean;
  onRefresh?: () => void;
  onWithdraw?: () => void;
  onViewTransactions?: () => void;
  onManageBanks?: () => void;
}

const PAYOUT_STATUS_META: Record<
  RiderPayoutRecord['status'],
  { label: string; bg: string; fg: string }
> = {
  requested: { label: 'Awaiting Approval', bg: AppColors.warningBg, fg: AppColors.warningText },
  processing: { label: 'Processing', bg: AppColors.infoBg, fg: AppColors.infoText },
  success: { label: 'Paid', bg: AppColors.successPillBg, fg: AppColors.successText },
  failed: { label: 'Failed', bg: AppColors.dangerSoft, fg: AppColors.dangerTextDark },
  reversed: { label: 'Reversed', bg: AppColors.purpleBg, fg: AppColors.purpleText },
  rejected: { label: 'Rejected', bg: AppColors.neutralBg, fg: AppColors.textSecondary },
};

function formatShortDate(value?: string | null, fallback = '—'): string {
  if (!value) return fallback;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? fallback : d.toLocaleDateString('en-NG');
}

export function EarningsScreen({
  profile,
  deliveries,
  availableBalance,
  pendingEarnings = 0,
  reservedWithdrawals = 0,
  remainingDailyLimit = DAILY_WITHDRAWAL_LIMIT_NGN,
  payouts = [],
  refreshing = false,
  onRefresh,
  onWithdraw,
  onViewTransactions,
  onManageBanks,
}: EarningsScreenProps) {
  const completed = deliveries.filter((d) => d.status === 'delivered');
  const balance = availableBalance ?? profile?.totalEarnings ?? 0;

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        ) : undefined
      }
    >
      <Text style={styles.pageTitle}>Earnings &amp; Payouts</Text>

      <SurfaceCard dark>
        <Text style={styles.heroLabel}>Available Balance</Text>
        <Text style={styles.heroValue}>{formatNaira(balance)}</Text>
        <Text style={styles.heroSub}>{completed.length} completed deliveries</Text>

        <View style={styles.breakdownRow}>
          <View style={styles.breakdownCell}>
            <Text style={styles.breakdownLabel}>Pending</Text>
            <Text style={styles.breakdownVal}>{formatNaira(pendingEarnings)}</Text>
          </View>
          <View style={styles.breakdownCell}>
            <Text style={styles.breakdownLabel}>Reserved</Text>
            <Text style={styles.breakdownVal}>{formatNaira(reservedWithdrawals)}</Text>
          </View>
          <View style={styles.breakdownCell}>
            <Text style={styles.breakdownLabel}>Daily Left</Text>
            <Text style={styles.breakdownVal}>{formatNaira(remainingDailyLimit)}</Text>
          </View>
        </View>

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

      <SurfaceCard label="WITHDRAWAL PAYOUTS">
        {payouts.length === 0 ? (
          <Text style={styles.empty}>No withdrawal requests yet.</Text>
        ) : (
          payouts.slice(0, 10).map((p) => {
            const meta = PAYOUT_STATUS_META[p.status] || {
              label: p.status,
              bg: AppColors.neutralBg,
              fg: AppColors.textSecondary,
            };
            const net =
              typeof p.netAmount === 'number' ? p.netAmount : Math.max(p.amount - p.fee, 0);
            const reason = p.rejectionReason || p.failureReason;
            return (
              <View key={p.id} style={styles.payoutRow}>
                <View style={styles.payoutTop}>
                  <View style={styles.flex1}>
                    <Text style={styles.txTitle}>
                      {p.bankName || 'Bank Payout'}
                      {p.accountNumber ? ` (${p.accountNumber})` : ''}
                    </Text>
                    <Text style={styles.txSub}>
                      {p.reference} • {formatShortDate(p.createdAt)}
                    </Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: meta.bg }]}>
                    <Text style={[styles.statusText, { color: meta.fg }]}>{meta.label}</Text>
                  </View>
                </View>
                <View style={styles.payoutBottom}>
                  <Text style={styles.txSub}>
                    Gross {formatNaira(p.amount)} • Fee {formatNaira(p.fee)}
                  </Text>
                  <Text style={styles.payoutNet}>Net {formatNaira(net)}</Text>
                </View>
                {reason ? <Text style={styles.reasonText}>{reason}</Text> : null}
              </View>
            );
          })
        )}
      </SurfaceCard>

      <SurfaceCard label="RECENT TRIP PAYOUTS">
        {completed.length === 0 ? (
          <Text style={styles.empty}>No completed trip payouts yet.</Text>
        ) : (
          completed.map((d) => (
            <View key={d.id} style={styles.txRow}>
              <View>
                <Text style={styles.txTitle}>Order {d.orderId}</Text>
                <Text style={styles.txSub}>
                  {formatShortDate(d.deliveredAt, 'Completed')}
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
  heroLabel: { color: AppColors.textSubtle, fontSize: 12, fontWeight: '600' },
  heroValue: { color: THEME.colors.lime, fontSize: 32, fontWeight: '800', marginTop: 4 },
  heroSub: { color: THEME.colors.lightText, fontSize: 12, marginTop: 2 },
  breakdownRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  breakdownCell: { flex: 1 },
  breakdownLabel: { color: AppColors.textSubtle, fontSize: 11, fontWeight: '600' },
  breakdownVal: { color: AppColors.white, fontSize: 13, fontWeight: '800', marginTop: 2 },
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
  payoutRow: {
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.bg,
    gap: 4,
  },
  payoutTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  payoutBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  flex1: { flex: 1 },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: THEME.radius.pill,
  },
  statusText: { fontSize: 11, fontWeight: '700' },
  payoutNet: { fontSize: 13, fontWeight: '800', color: THEME.colors.obsidian },
  reasonText: { fontSize: 11, color: THEME.colors.danger, marginTop: 2 },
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
