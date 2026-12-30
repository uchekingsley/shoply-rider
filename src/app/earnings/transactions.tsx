import React, { useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  TransactionDetailsScreen,
  TransactionHistoryScreen,
  type RiderTransaction,
} from '../../features/earnings/EarningsFlowScreens';
import { useRiderStore } from '../../store/useRiderStore';
import { mapRiderTransactions } from '../../utils/earningsLogic';

export default function TransactionsRoute() {
  const router = useRouter();
  const deliveries = useRiderStore((s) => s.deliveries);
  const walletTransactions = useRiderStore((s) => s.walletTransactions);
  const payouts = useRiderStore((s) => s.payouts);
  const customTransactions = useRiderStore((s) => s.customTransactions);
  const [selectedTx, setSelectedTx] = useState<RiderTransaction | null>(null);

  const transactions = useMemo<RiderTransaction[]>(
    () => mapRiderTransactions(walletTransactions, payouts, deliveries, customTransactions),
    [walletTransactions, payouts, deliveries, customTransactions]
  );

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
