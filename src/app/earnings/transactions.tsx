import React, { useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  TransactionDetailsScreen,
  TransactionHistoryScreen,
  type RiderTransaction,
} from '../../features/earnings/EarningsFlowScreens';
import { useRiderStore } from '../../store/useRiderStore';
import type { RiderPayoutRecord } from '../../types/rider';

function formatShortDate(value?: string | null, fallback = '—'): string {
  if (!value) return fallback;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? fallback : d.toLocaleDateString('en-NG');
}

function mapTransactionStatus(
  txStatus: 'completed' | 'processing' | 'failed',
  payoutStatus?: RiderPayoutRecord['status']
): RiderTransaction['status'] {
  if (payoutStatus === 'requested') return 'Awaiting Approval';
  if (payoutStatus === 'processing') return 'Processing';
  if (payoutStatus === 'rejected') return 'Rejected';
  if (payoutStatus === 'reversed') return 'Reversed';
  if (payoutStatus === 'failed') return 'Failed';
  if (payoutStatus === 'success') return 'Completed';
  if (txStatus === 'processing') return 'Processing';
  if (txStatus === 'failed') return 'Failed';
  return 'Completed';
}

export default function TransactionsRoute() {
  const router = useRouter();
  const deliveries = useRiderStore((s) => s.deliveries);
  const walletTransactions = useRiderStore((s) => s.walletTransactions);
  const payouts = useRiderStore((s) => s.payouts);
  const customTransactions = useRiderStore((s) => s.customTransactions);
  const [selectedTx, setSelectedTx] = useState<RiderTransaction | null>(null);

  const transactions = useMemo<RiderTransaction[]>(() => {
    if (walletTransactions.length > 0) {
      const payoutByRef = new Map<string, RiderPayoutRecord>();
      for (const p of payouts) {
        payoutByRef.set(p.reference, p);
      }

      return walletTransactions.map((t) => {
        const linkedPayout = t.type === 'withdrawal' ? payoutByRef.get(t.reference) : undefined;
        return {
          id: t.id,
          title: t.title,
          date: formatShortDate(t.createdAt),
          amount: t.amount,
          type:
            t.type === 'withdrawal' || t.type === 'deduction'
              ? 'withdrawal'
              : t.type === 'refund'
                ? 'refund'
                : 'earning',
          status: mapTransactionStatus(t.status, linkedPayout?.status),
          reference: t.reference,
        };
      });
    }

    const tripTx: RiderTransaction[] = deliveries
      .filter((d) => d.status === 'delivered')
      .map((d) => ({
        id: d.id,
        title: `Delivery #${d.orderId.slice(0, 8).toUpperCase()}`,
        date: d.deliveredAt ? new Date(d.deliveredAt).toLocaleDateString('en-NG') : 'Completed',
        amount: d.riderFee,
        type: 'earning',
        status: 'Completed',
        reference: d.id.toUpperCase(),
      }));
    return [...customTransactions, ...tripTx];
  }, [walletTransactions, payouts, deliveries, customTransactions]);

  if (selectedTx) {
    return (
      <TransactionDetailsScreen
        transaction={selectedTx}
        onBack={() => setSelectedTx(null)}
      />
    );
  }

  return (
    <TransactionHistoryScreen
      transactions={transactions}
      onBack={() => router.back()}
      onSelectTransaction={setSelectedTx}
    />
  );
}
