import React, { useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AddBankAccountScreen,
  BankAccountsScreen,
} from '../../features/earnings/EarningsFlowScreens';
import { riderApi } from '../../services/api';
import { useRiderStore } from '../../store/useRiderStore';

export default function BanksRoute() {
  const router = useRouter();
  const token = useRiderStore((s) => s.token);
  const bankAccounts = useRiderStore((s) => s.bankAccounts);
  const bankOptions = useRiderStore((s) => s.bankOptions);
  const selectedBankId = useRiderStore((s) => s.selectedBankId);
  const selectBank = useRiderStore((s) => s.selectBank);
  const saveBankToServer = useRiderStore((s) => s.saveBankToServer);
  const deleteBankFromServer = useRiderStore((s) => s.deleteBankFromServer);
  const setDefaultBankOnServer = useRiderStore((s) => s.setDefaultBankOnServer);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyBankId, setBusyBankId] = useState<string | null>(null);

  if (adding) {
    return (
      <AddBankAccountScreen
        banks={bankOptions}
        loading={saving}
        onBack={() => setAdding(false)}
        onResolveAccount={
          token
            ? async (bankCode, accountNumber) => {
                const res = await riderApi.resolveBankAccount(token, bankCode, accountNumber);
                return res.accountName || null;
              }
            : undefined
        }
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
      busyBankId={busyBankId}
      onBack={() => router.back()}
      onSelect={(acc) => {
        selectBank(acc.id);
        router.back();
      }}
      onSetDefault={(acc) => {
        if (busyBankId) return;
        setBusyBankId(acc.id);
        void setDefaultBankOnServer(acc.id)
          .catch((e: unknown) => {
            Alert.alert('Bank Error', e instanceof Error ? e.message : 'Unable to set default bank');
          })
          .finally(() => {
            setBusyBankId(null);
          });
      }}
      onDelete={(acc) => {
        Alert.alert(
          'Delete Bank Account',
          `Remove ${acc.bankName} (${acc.accountNumber})?`,
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Delete',
              style: 'destructive',
              onPress: () => {
                if (busyBankId) return;
                setBusyBankId(acc.id);
                void deleteBankFromServer(acc.id)
                  .catch((e: unknown) => {
                    Alert.alert(
                      'Bank Error',
                      e instanceof Error ? e.message : 'Unable to delete bank'
                    );
                  })
                  .finally(() => {
                    setBusyBankId(null);
                  });
              },
            },
          ]
        );
      }}
      onAddNew={() => setAdding(true)}
    />
  );
}
