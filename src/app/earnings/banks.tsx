import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  AddBankAccountScreen,
  BankAccountsScreen,
  type BankAccount,
} from '../../features/earnings/EarningsFlowScreens';
import { riderApi } from '../../services/api';
import { FormField } from '../../shared/components';
import { THEME } from '../../shared/theme';
import { useRiderStore } from '../../store/useRiderStore';
import { AppColors } from '../../shared/theme';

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

  // OTP modal state for Set Default bank action
  const [defaultTarget, setDefaultTarget] = useState<BankAccount | null>(null);
  const [defaultOtp, setDefaultOtp] = useState('');
  const [defaultOtpSent, setDefaultOtpSent] = useState<string | null>(null);
  const [sendingDefaultOtp, setSendingDefaultOtp] = useState(false);
  const [confirmingDefault, setConfirmingDefault] = useState(false);

  const handleOpenDefaultModal = (acc: BankAccount) => {
    setDefaultTarget(acc);
    setDefaultOtp('');
    setDefaultOtpSent(null);
  };

  const handleSendDefaultOtp = async () => {
    if (!token || sendingDefaultOtp) return;
    setSendingDefaultOtp(true);
    try {
      const res = await riderApi.requestBankChangeOtp(token, 'set_default');
      setDefaultOtpSent(res.message || 'A 6-digit verification code has been sent to your email.');
    } catch (e: unknown) {
      Alert.alert(
        'OTP Error',
        e instanceof Error ? e.message : 'Unable to send verification code.'
      );
    } finally {
      setSendingDefaultOtp(false);
    }
  };

  const handleConfirmDefault = async () => {
    if (!defaultTarget || confirmingDefault) return;
    const cleanOtp = defaultOtp.replace(/\D/g, '');
    if (cleanOtp.length !== 6) {
      Alert.alert('Invalid Code', 'Enter the 6-digit verification code sent to your email.');
      return;
    }
    setConfirmingDefault(true);
    setBusyBankId(defaultTarget.id);
    try {
      await setDefaultBankOnServer(defaultTarget.id, cleanOtp);
      setDefaultTarget(null);
      setDefaultOtp('');
      setDefaultOtpSent(null);
    } catch (e: unknown) {
      Alert.alert('Bank Error', e instanceof Error ? e.message : 'Unable to set default bank');
    } finally {
      setConfirmingDefault(false);
      setBusyBankId(null);
    }
  };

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
        onRequestOtp={
          token && bankAccounts.length > 0
            ? async () => {
                const res = await riderApi.requestBankChangeOtp(token, 'add_bank');
                return res.message;
              }
            : undefined
        }
        onSave={async (bank, otpCode) => {
          setSaving(true);
          try {
            await saveBankToServer({
              bankCode: bank.bankCode || '058',
              bankName: bank.bankName,
              accountNumber: bank.accountNumber,
              accountName: bank.accountName,
              otpCode,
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
    <>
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
          handleOpenDefaultModal(acc);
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

      <Modal
        visible={Boolean(defaultTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!confirmingDefault) setDefaultTarget(null);
        }}
      >
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Confirm Default Bank</Text>
            <Text style={styles.modalSub}>
              {defaultTarget
                ? `Enter the 6-digit email code to set ${defaultTarget.bankName} (${defaultTarget.accountNumber}) as your default payout account.`
                : ''}
            </Text>

            <TouchableOpacity
              disabled={sendingDefaultOtp}
              style={[styles.otpBtn, sendingDefaultOtp && styles.disabled]}
              onPress={() => void handleSendDefaultOtp()}
            >
              {sendingDefaultOtp ? (
                <ActivityIndicator size="small" color={THEME.colors.obsidian} />
              ) : (
                <Text style={styles.otpBtnText}>
                  {defaultOtpSent ? 'Resend Code to Email' : 'Send Code to Email'}
                </Text>
              )}
            </TouchableOpacity>

            {defaultOtpSent ? <Text style={styles.sentText}>{defaultOtpSent}</Text> : null}

            <FormField
              label="6-Digit Email Code"
              value={defaultOtp}
              onChangeText={(v) => setDefaultOtp(v.replace(/\D/g, '').slice(0, 6))}
              keyboardType="number-pad"
              maxLength={6}
              placeholder="123456"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                disabled={confirmingDefault}
                style={[styles.cancelBtn, confirmingDefault && styles.disabled]}
                onPress={() => setDefaultTarget(null)}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                disabled={confirmingDefault}
                style={[styles.confirmBtn, confirmingDefault && styles.disabled]}
                onPress={() => void handleConfirmDefault()}
              >
                {confirmingDefault ? (
                  <ActivityIndicator size="small" color={THEME.colors.lime} />
                ) : (
                  <Text style={styles.confirmText}>Confirm</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: THEME.spacing.lg,
  },
  modalCard: {
    backgroundColor: THEME.colors.card,
    borderRadius: THEME.radius.lg,
    padding: THEME.spacing.lg,
    gap: 12,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: THEME.colors.obsidian },
  modalSub: { fontSize: 13, color: THEME.colors.muted },
  otpBtn: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: THEME.radius.sm,
    backgroundColor: THEME.colors.bg,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    alignItems: 'center',
  },
  otpBtnText: { fontSize: 13, fontWeight: '700', color: THEME.colors.obsidian },
  sentText: { fontSize: 12, fontWeight: '700', color: AppColors.successText },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.colors.bg,
    alignItems: 'center',
  },
  cancelText: { fontSize: 14, fontWeight: '700', color: THEME.colors.obsidian },
  confirmBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.colors.obsidian,
    alignItems: 'center',
  },
  confirmText: { fontSize: 14, fontWeight: '700', color: THEME.colors.lime },
  disabled: { opacity: 0.6 },
});
