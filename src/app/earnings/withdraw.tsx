import React, { useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import {
  WithdrawalConfirmScreen,
  WithdrawalDetailsScreen,
  WithdrawalScreen,
} from '../../features/earnings/EarningsFlowScreens';
import { useRiderStore } from '../../store/useRiderStore';

export default function WithdrawRoute() {
  const router = useRouter();
  const profile = useRiderStore((s) => s.profile);
  const walletBalance = useRiderStore((s) => s.walletBalance);
  const remainingDailyLimit = useRiderStore((s) => s.remainingDailyLimit);
  const withdrawnAmount = useRiderStore((s) => s.withdrawnAmount);
  const bankAccounts = useRiderStore((s) => s.bankAccounts);
  const selectedBankId = useRiderStore((s) => s.selectedBankId);
  const withdrawFromServer = useRiderStore((s) => s.withdrawFromServer);

  const selectedBank =
    bankAccounts.find((b) => b.id === selectedBankId) || bankAccounts[0];
  const availableBalance =
    walletBalance ??
    Math.max(0, (profile?.walletBalance ?? profile?.totalEarnings ?? 0) - withdrawnAmount);

  const [step, setStep] = useState<'form' | 'confirm' | 'done'>('form');
  const [amount, setAmount] = useState(0);
  const [reference, setReference] = useState('');
  // Stable per-attempt idempotency key so retries never create duplicate withdrawals
  const [attemptKey, setAttemptKey] = useState('');
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    if (!selectedBank || loading) return;
    setLoading(true);
    try {
      const ref = await withdrawFromServer(amount, selectedBank.id, attemptKey);
      setReference(ref);
      setStep('done');
    } catch (e: unknown) {
      Alert.alert('Withdrawal Failed', e instanceof Error ? e.message : 'Unable to withdraw');
    } finally {
      setLoading(false);
    }
  };

  if (step === 'confirm' && selectedBank) {
    return (
      <WithdrawalConfirmScreen
        amount={amount}
        bank={selectedBank}
        loading={loading}
        onBack={() => setStep('form')}
        onConfirm={() => void handleConfirm()}
      />
    );
  }

  if (step === 'done' && selectedBank) {
    return (
      <WithdrawalDetailsScreen
        amount={amount}
        bank={selectedBank}
        reference={reference}
        onDone={() => router.replace('/(tabs)/earnings')}
      />
    );
  }

  return (
    <WithdrawalScreen
      availableBalance={availableBalance}
      remainingDailyLimit={remainingDailyLimit}
      selectedBank={selectedBank}
      onBack={() => router.back()}
      onSelectBank={() => router.push('/earnings/banks')}
      onContinue={(amt) => {
        setAmount(amt);
        setAttemptKey(`wd-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);
        setStep('confirm');
      }}
    />
  );
}
