import React from 'react';
import { useRouter } from 'expo-router';
import { EarningsScreen } from '../../features/earnings/EarningsScreen';
import { useRiderStore } from '../../store/useRiderStore';

export default function EarningsTabRoute() {
  const router = useRouter();
  const profile = useRiderStore((s) => s.profile);
  const deliveries = useRiderStore((s) => s.deliveries);
  const walletBalance = useRiderStore((s) => s.walletBalance);
  const withdrawnAmount = useRiderStore((s) => s.withdrawnAmount);
  const available =
    walletBalance ??
    Math.max(0, (profile?.walletBalance ?? profile?.totalEarnings ?? 0) - withdrawnAmount);

  return (
    <EarningsScreen
      profile={profile}
      deliveries={deliveries}
      availableBalance={available}
      onWithdraw={() => router.push('/earnings/withdraw')}
      onViewTransactions={() => router.push('/earnings/transactions')}
      onManageBanks={() => router.push('/earnings/banks')}
    />
  );
}
