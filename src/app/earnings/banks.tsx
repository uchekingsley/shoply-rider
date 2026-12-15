import React, { useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AddBankAccountScreen,
  BankAccountsScreen,
} from '../../features/earnings/EarningsFlowScreens';
import { useRiderStore } from '../../store/useRiderStore';

export default function BanksRoute() {
  const router = useRouter();
  const bankAccounts = useRiderStore((s) => s.bankAccounts);
  const bankOptions = useRiderStore((s) => s.bankOptions);
  const selectedBankId = useRiderStore((s) => s.selectedBankId);
  const selectBank = useRiderStore((s) => s.selectBank);
  const saveBankToServer = useRiderStore((s) => s.saveBankToServer);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);

  if (adding) {
    return (
      <AddBankAccountScreen
        banks={bankOptions}
        loading={saving}
        onBack={() => setAdding(false)}
        onSave={async (bank) => {
          setSaving(true);
          try {
            await saveBankToServer({
              bankCode: bank.bankCode || '058',
              bankName: bank.bankName,
              accountNumber: bank.accountNumber,
              accountName: bank.accountName,
            });
            setAdding(false);
          } catch (e: unknown) {
            Alert.alert('Bank Error', e instanceof Error ? e.message : 'Unable to save bank');
          } finally {
            setSaving(false);
          }
        }}
      />
    );
  }

  return (
    <BankAccountsScreen
      accounts={bankAccounts}
      selectedId={selectedBankId ?? undefined}
      onBack={() => router.back()}
      onSelect={(acc) => {
        selectBank(acc.id);
        router.back();
      }}
      onAddNew={() => setAdding(true)}
    />
  );
}
