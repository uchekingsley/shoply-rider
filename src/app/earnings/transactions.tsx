import React, { useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  TransactionDetailsScreen,
  TransactionHistoryScreen,
  type RiderTransaction,
} from '../../features/earnings/EarningsFlowScreens';
import { useRiderStore } from '../../store/useRiderStore';

export default function TransactionsRoute() {
  const router = useRouter();
  const deliveries = useRiderStore((s) => s.deliveries);
  const walletTransactions = useRiderStore((s) => s.walletTransactions);
  const customTransactions = useRiderStore((s) => s.customTransactions);
  const [selectedTx, setSelectedTx] = useState<RiderTransaction | null>(null);

  const transactions = useMemo<RiderTransaction[]>(() => {
    if (walletTransactions.length > 0) {
      return walletTransactions.map((t) => ({
        id: t.id,
        title: t.title,
        date: new Date(t.createdAt).toLocaleDateString('en-NG'),
        amount: t.amount,
        type: t.type === 'withdrawal' ? 'withdrawal' : t.type === 'refund' ? 'refund' : 'earning',
        status:
          t.status === 'processing'
            ? 'Processing'
            : t.status === 'failed'
              ? 'Failed'
              : 'Completed',
        reference: t.reference,
      }));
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
  }, [walletTransactions, deliveries, customTransactions]);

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
