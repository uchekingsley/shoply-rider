import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  calculatePaystackTransferFee,
  DAILY_WITHDRAWAL_LIMIT_NGN,
  formatNaira,
  MIN_WITHDRAWAL_NGN,
} from '../../services/api';
import {
  ActionButton,
  FormField,
  HeaderBar,
  StateResultView,
  SummaryHero,
  SurfaceCard,
} from '../../shared/components';
import { THEME } from '../../shared/theme';
import { AppColors } from '../../shared/theme';

export interface RiderTransaction {
  id: string;
  title: string;
  date: string;
  amount: number;
  type: 'earning' | 'withdrawal' | 'refund';
  status:
    | 'Completed'
    | 'Processing'
    | 'Awaiting Approval'
    | 'Failed'
    | 'Rejected'
    | 'Reversed';
  reference: string;
}

export interface BankAccount {
  id: string;
  bankCode?: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  isDefault?: boolean;
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailVal}>{value}</Text>
    </View>
  );
}

// 1. TransactionHistoryScreen
export function TransactionHistoryScreen({
  transactions,
  onBack,
  onSelectTransaction,
}: {
  transactions: RiderTransaction[];
  onBack: () => void;
  onSelectTransaction: (tx: RiderTransaction) => void;
}) {
  const [filter, setFilter] = useState<'all' | 'earning' | 'withdrawal'>('all');
  const filtered = transactions.filter((t) => filter === 'all' || t.type === filter);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="Transaction History" onBack={onBack} />
      <View style={styles.filterRow}>
        {(['all', 'earning', 'withdrawal'] as const).map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.filterPill, filter === f && styles.filterPillActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
              {f === 'all' ? 'All' : f === 'earning' ? 'Earnings' : 'Withdrawals'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        {filtered.length === 0 ? (
          <SurfaceCard>
            <Text style={styles.txDate}>No transactions yet.</Text>
          </SurfaceCard>
        ) : (
          filtered.map((tx) => (
            <SurfaceCard key={tx.id} onPress={() => onSelectTransaction(tx)}>
              <View style={styles.txRowInner}>
                <View>
                  <Text style={styles.txTitle}>{tx.title}</Text>
                  <Text style={styles.txDate}>
                    {tx.date} • {tx.status}
                  </Text>
                </View>
                <Text style={[styles.txAmount, tx.type === 'withdrawal' && styles.txAmountOut]}>
                  {tx.type === 'withdrawal' ? '-' : '+'}
                  {formatNaira(tx.amount)}
                </Text>
              </View>
            </SurfaceCard>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// 2. TransactionDetailsScreen
export function TransactionDetailsScreen({
  transaction,
  onBack,
}: {
  transaction: RiderTransaction;
  onBack: () => void;
}) {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="Transaction Details" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <SummaryHero
          label={transaction.type}
          value={`${transaction.type === 'withdrawal' ? '-' : '+'}${formatNaira(transaction.amount)}`}
          subtitle={transaction.status}
        />
        <SurfaceCard>
          <DetailRow label="Description" value={transaction.title} />
          <DetailRow label="Date" value={transaction.date} />
          <DetailRow label="Reference" value={transaction.reference} />
        </SurfaceCard>
      </ScrollView>
    </SafeAreaView>
  );
}

// 3. WithdrawalScreen
export function WithdrawalScreen({
  availableBalance,
  remainingDailyLimit = DAILY_WITHDRAWAL_LIMIT_NGN,
  selectedBank,
  onBack,
  onSelectBank,
  onContinue,
}: {
  availableBalance: number;
  remainingDailyLimit?: number;
  selectedBank?: BankAccount;
  onBack: () => void;
  onSelectBank: () => void;
  onContinue: (amount: number) => void;
}) {
  const [amountText, setAmountText] = useState('');
  const parsedAmount = Math.floor(Number(amountText.replace(/[^\d]/g, '')) || 0);
  const fee = parsedAmount >= MIN_WITHDRAWAL_NGN ? calculatePaystackTransferFee(parsedAmount) : 0;
  const netAmount = Math.max(parsedAmount - fee, 0);

  const handleNext = () => {
    if (!parsedAmount || parsedAmount < MIN_WITHDRAWAL_NGN) {
      Alert.alert(
        'Minimum Withdrawal',
        `Minimum withdrawal is ${formatNaira(MIN_WITHDRAWAL_NGN)}.`
      );
      return;
    }
    if (parsedAmount > availableBalance) {
      Alert.alert('Insufficient Balance', 'Amount exceeds available earnings.');
      return;
    }
    if (parsedAmount > remainingDailyLimit) {
      Alert.alert(
        'Daily Limit Exceeded',
        `Daily withdrawal limit is ${formatNaira(DAILY_WITHDRAWAL_LIMIT_NGN)}. Remaining today: ${formatNaira(remainingDailyLimit)}.`
      );
      return;
    }
    if (!selectedBank) {
      Alert.alert('Bank Account Required', 'Please select or add a bank account.');
      return;
    }
    onContinue(parsedAmount);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="Withdraw Funds" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <SummaryHero
          label="Available Balance"
          value={formatNaira(availableBalance)}
          subtitle={`Daily limit remaining: ${formatNaira(remainingDailyLimit)} / ${formatNaira(DAILY_WITHDRAWAL_LIMIT_NGN)}`}
        />

        <SurfaceCard style={styles.formGap}>
          <FormField
            label={`Amount to Withdraw (min ${formatNaira(MIN_WITHDRAWAL_NGN)})`}
            value={amountText}
            onChangeText={(v) => setAmountText(v.replace(/\D/g, ''))}
            keyboardType="number-pad"
            placeholder="e.g. 5000"
          />
          {parsedAmount >= MIN_WITHDRAWAL_NGN ? (
            <View>
              <DetailRow label="Paystack Transfer Fee" value={formatNaira(fee)} />
              <DetailRow label="You Will Receive (Net)" value={formatNaira(netAmount)} />
            </View>
          ) : (
            <Text style={styles.txDate}>
              Paystack transfer fee tiers: ₦10 (up to ₦5,000), ₦25 (₦5,001–₦50,000).
            </Text>
          )}
        </SurfaceCard>

        <SurfaceCard label="DESTINATION BANK" onPress={onSelectBank}>
          <Text style={styles.txTitle}>
            {selectedBank ? selectedBank.bankName : 'Select Bank Account'}
          </Text>
          <Text style={styles.txDate}>
            {selectedBank
              ? `${selectedBank.accountNumber} • ${selectedBank.accountName}`
              : 'Tap to choose or add a bank account'}
          </Text>
        </SurfaceCard>
      </ScrollView>

      <View style={styles.footer}>
        <ActionButton title="Continue" onPress={handleNext} />
      </View>
    </SafeAreaView>
  );
}

// 4. BankAccountsScreen
export function BankAccountsScreen({
  accounts,
  selectedId,
  busyBankId = null,
  onBack,
  onSelect,
  onSetDefault,
  onDelete,
  onAddNew,
}: {
  accounts: BankAccount[];
  selectedId?: string;
  busyBankId?: string | null;
  onBack: () => void;
  onSelect: (acc: BankAccount) => void;
  onSetDefault?: (acc: BankAccount) => void;
  onDelete?: (acc: BankAccount) => void;
  onAddNew: () => void;
}) {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="Bank Accounts" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {accounts.length === 0 ? (
          <SurfaceCard>
            <Text style={styles.txDate}>No bank accounts saved yet.</Text>
          </SurfaceCard>
        ) : (
          accounts.map((acc) => {
            const isBusy = busyBankId === acc.id;
            return (
              <SurfaceCard key={acc.id} active={selectedId === acc.id} onPress={() => onSelect(acc)}>
                <View style={styles.bankHeaderRow}>
                  <View style={styles.flex1}>
                    <Text style={styles.txTitle}>{acc.bankName}</Text>
                    <Text style={styles.txDate}>
                      {acc.accountNumber} • {acc.accountName}
                    </Text>
                  </View>
                  {acc.isDefault ? (
                    <View style={styles.defaultBadge}>
                      <Text style={styles.defaultBadgeText}>Default</Text>
                    </View>
                  ) : null}
                </View>
                {(onSetDefault && !acc.isDefault) || onDelete ? (
                  <View style={styles.bankActionRow}>
                    {onSetDefault && !acc.isDefault ? (
                      <TouchableOpacity
                        disabled={isBusy}
                        style={[styles.bankActionBtn, isBusy && styles.bankActionDisabled]}
                        onPress={() => onSetDefault(acc)}
                      >
                        {isBusy ? (
                          <ActivityIndicator size="small" color={THEME.colors.obsidian} />
                        ) : (
                          <Text style={styles.bankActionText}>Set Default</Text>
                        )}
                      </TouchableOpacity>
                    ) : null}
                    {onDelete ? (
                      <TouchableOpacity
                        disabled={isBusy}
                        style={[
                          styles.bankActionBtn,
                          styles.bankDeleteBtn,
                          isBusy && styles.bankActionDisabled,
                        ]}
                        onPress={() => onDelete(acc)}
                      >
                        {isBusy ? (
                          <ActivityIndicator size="small" color={THEME.colors.danger} />
                        ) : (
                          <Text style={styles.bankDeleteText}>Delete</Text>
                        )}
                      </TouchableOpacity>
                    ) : null}
                  </View>
                ) : null}
              </SurfaceCard>
            );
          })
        )}
      </ScrollView>
      <View style={styles.footer}>
        <ActionButton title="+ Add Bank Account" onPress={onAddNew} />
      </View>
    </SafeAreaView>
  );
}

// 5. AddBankAccountScreen
export function AddBankAccountScreen({
  banks,
  loading = false,
  onBack,
  onResolveAccount,
  onRequestOtp,
  onSave,
}: {
  banks?: { name: string; code: string }[];
  loading?: boolean;
  onBack: () => void;
  onResolveAccount?: (bankCode: string, accountNumber: string) => Promise<string | null>;
  onRequestOtp?: () => Promise<string>;
  onSave: (acc: BankAccount, otpCode?: string) => void | Promise<void>;
}) {
  const [bankCode, setBankCode] = useState(banks?.[0]?.code || '058');
  const [bankName, setBankName] = useState(banks?.[0]?.name || '');
  const [bankSearch, setBankSearch] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [resolving, setResolving] = useState(false);
  const [verifiedName, setVerifiedName] = useState<string | null>(null);
  const [resolveError, setResolveError] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [otpSentMsg, setOtpSentMsg] = useState<string | null>(null);
  const [sendingOtp, setSendingOtp] = useState(false);

  const filteredBanks = (banks || []).filter((b) => {
    const q = bankSearch.trim().toLowerCase();
    if (!q) return true;
    return b.name.toLowerCase().includes(q) || b.code.toLowerCase().includes(q);
  });

  useEffect(() => {
    setVerifiedName(null);
    setResolveError(null);
    if (!onResolveAccount) return;
    const cleanNum = accountNumber.trim();
    if (!/^\d{10}$/.test(cleanNum) || !bankCode.trim()) return;

    let active = true;
    setResolving(true);
    void onResolveAccount(bankCode.trim(), cleanNum)
      .then((resolved) => {
        if (!active) return;
        if (resolved) {
          setAccountName(resolved);
          setVerifiedName(resolved);
        }
      })
      .catch((err) => {
        if (!active) return;
        setResolveError(
          err instanceof Error && err.message
            ? err.message
            : 'Could not verify this account number. Check bank and digits.'
        );
      })
      .finally(() => {
        if (active) setResolving(false);
      });

    return () => {
      active = false;
    };
  }, [bankCode, accountNumber, onResolveAccount]);

  const handleSendOtp = async () => {
    if (!onRequestOtp || sendingOtp) return;
    setSendingOtp(true);
    try {
      const msg = await onRequestOtp();
      setOtpSentMsg(msg || 'A 6-digit verification code was sent to your email.');
    } catch (err) {
      Alert.alert(
        'OTP Error',
        err instanceof Error ? err.message : 'Unable to send verification code.'
      );
    } finally {
      setSendingOtp(false);
    }
  };

  const handleSave = () => {
    if (resolving || loading) return;
    if (!bankName.trim() || accountNumber.trim().length < 10 || !accountName.trim()) {
      Alert.alert(
        'Incomplete Details',
        'Please enter bank name, 10-digit account number, and name.'
      );
      return;
    }
    const cleanOtp = otpCode.replace(/\D/g, '');
    if (onRequestOtp && cleanOtp.length !== 6) {
      Alert.alert(
        'Verification Code Required',
        'Tap "Send Code to Email" and enter the 6-digit verification code to save this bank account.'
      );
      return;
    }
    void onSave(
      {
        id: `bank-${Date.now()}`,
        bankCode: bankCode.trim() || '058',
        bankName: bankName.trim(),
        accountNumber: accountNumber.trim(),
        accountName: accountName.trim(),
      },
      cleanOtp || undefined
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="Add Bank Account" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {banks && banks.length > 0 ? (
          <SurfaceCard label="NIGERIAN BANKS" style={styles.formGap}>
            <FormField
              label="Filter Banks"
              value={bankSearch}
              onChangeText={setBankSearch}
              placeholder="Search banks..."
            />
            <ScrollView style={styles.bankListScroll} nestedScrollEnabled>
              <View style={styles.bankChipWrap}>
                {filteredBanks.map((b) => (
                  <TouchableOpacity
                    key={b.code}
                    style={[
                      styles.filterPill,
                      bankCode === b.code && styles.filterPillActive,
                    ]}
                    onPress={() => {
                      setBankCode(b.code);
                      setBankName(b.name);
                      setVerifiedName(null);
                      setResolveError(null);
                    }}
                  >
                    <Text
                      style={[
                        styles.filterText,
                        bankCode === b.code && styles.filterTextActive,
                      ]}
                    >
                      {b.name}
                    </Text>
                  </TouchableOpacity>
                ))}
                {filteredBanks.length === 0 ? (
                  <Text style={styles.txDate}>No matching banks.</Text>
                ) : null}
              </View>
            </ScrollView>
          </SurfaceCard>
        ) : null}
        <SurfaceCard style={styles.formGap}>
          <FormField
            label="Bank Name"
            value={bankName}
            onChangeText={setBankName}
            placeholder="e.g. GTBank, Access Bank"
          />
          <FormField
            label="Account Number"
            value={accountNumber}
            onChangeText={(v) => {
              setAccountNumber(v.replace(/\D/g, '').slice(0, 10));
              setVerifiedName(null);
              setResolveError(null);
            }}
            keyboardType="number-pad"
            maxLength={10}
            placeholder="0123456789"
          />
          {resolving ? (
            <View style={styles.resolvingRow}>
              <ActivityIndicator size="small" color={THEME.colors.obsidian} />
              <Text style={styles.txDate}>Verifying account name with bank...</Text>
            </View>
          ) : verifiedName ? (
            <View style={styles.verifiedRow}>
              <Text style={styles.verifiedText}>Verified: {verifiedName}</Text>
            </View>
          ) : resolveError ? (
            <Text style={styles.resolveErrorText}>{resolveError}</Text>
          ) : null}
          <FormField
            label="Account Name"
            value={accountName}
            onChangeText={(v) => {
              setAccountName(v);
              if (verifiedName && v.trim() !== verifiedName) {
                setVerifiedName(null);
              }
            }}
            placeholder="Full account name"
          />
        </SurfaceCard>

        {onRequestOtp ? (
          <SurfaceCard label="EMAIL SECURITY VERIFICATION" style={styles.formGap}>
            <Text style={styles.txDate}>
              For your protection, saving a payout bank account requires a 6-digit code sent to
              your registered email address.
            </Text>
            <TouchableOpacity
              disabled={sendingOtp}
              style={[styles.bankActionBtn, sendingOtp && styles.bankActionDisabled]}
              onPress={() => void handleSendOtp()}
            >
              {sendingOtp ? (
                <ActivityIndicator size="small" color={THEME.colors.obsidian} />
              ) : (
                <Text style={styles.bankActionText}>
                  {otpSentMsg ? 'Resend Code to Email' : 'Send Code to Email'}
                </Text>
              )}
            </TouchableOpacity>
            {otpSentMsg ? <Text style={styles.verifiedText}>{otpSentMsg}</Text> : null}
            <FormField
              label="6-Digit Email Code"
              value={otpCode}
              onChangeText={(v) => setOtpCode(v.replace(/\D/g, '').slice(0, 6))}
              keyboardType="number-pad"
              maxLength={6}
              placeholder="123456"
            />
          </SurfaceCard>
        ) : null}
      </ScrollView>
      <View style={styles.footer}>
        <ActionButton
          title="Save Bank Account"
          onPress={handleSave}
          loading={loading || resolving}
          disabled={resolving || loading}
        />
      </View>
    </SafeAreaView>
  );
}

// 6. WithdrawalConfirmScreen
export function WithdrawalConfirmScreen({
  amount,
  bank,
  loading = false,
  onBack,
  onConfirm,
}: {
  amount: number;
  bank: BankAccount;
  loading?: boolean;
  onBack: () => void;
  onConfirm: () => void;
}) {
  const fee = calculatePaystackTransferFee(amount);
  const netAmount = Math.max(amount - fee, 0);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="Confirm Withdrawal" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <SummaryHero
          label="You Will Receive (Net)"
          value={formatNaira(netAmount)}
          subtitle={`From ${formatNaira(amount)} wallet deduction`}
        />
        <SurfaceCard>
          <DetailRow label="Bank" value={bank.bankName} />
          <DetailRow label="Account Number" value={bank.accountNumber} />
          <DetailRow label="Account Name" value={bank.accountName} />
          <DetailRow label="Wallet Deduction" value={formatNaira(amount)} />
          <DetailRow label="Paystack Transfer Fee" value={formatNaira(fee)} />
          <DetailRow label="Net Amount Sent" value={formatNaira(netAmount)} />
        </SurfaceCard>
        <SurfaceCard>
          <Text style={styles.txDate}>
            Your funds are reserved immediately and reviewed by Shoply Finance before the Paystack
            bank transfer is sent.
          </Text>
        </SurfaceCard>
      </ScrollView>
      <View style={styles.footer}>
        <ActionButton
          title="Submit Withdrawal Request"
          onPress={onConfirm}
          loading={loading}
          disabled={loading}
        />
      </View>
    </SafeAreaView>
  );
}

// 7. WithdrawalDetailsScreen
export function WithdrawalDetailsScreen({
  amount,
  bank,
  reference,
  onDone,
}: {
  amount: number;
  bank: BankAccount;
  reference: string;
  onDone: () => void;
}) {
  const fee = calculatePaystackTransferFee(amount);
  const netAmount = Math.max(amount - fee, 0);

  return (
    <StateResultView
      variant="warning"
      icon="time-outline"
      title="Awaiting Admin Approval"
      subtitle={`Request for ${formatNaira(amount)} (net ${formatNaira(netAmount)} after ${formatNaira(fee)} fee) to ${bank.bankName} (${bank.accountNumber}) has been submitted and reserved.\nRef: ${reference}`}
      primaryLabel="Back to Earnings"
      onPrimary={onDone}
    />
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.colors.bg },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: THEME.spacing.lg,
    paddingTop: THEME.spacing.md,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.colors.card,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  filterPillActive: {
    backgroundColor: THEME.colors.obsidian,
    borderColor: THEME.colors.obsidian,
  },
  filterText: { fontSize: 13, fontWeight: '600', color: THEME.colors.muted },
  filterTextActive: { color: THEME.colors.lime },
  scroll: { padding: THEME.spacing.lg, gap: THEME.spacing.md },
  txRowInner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  txTitle: { fontSize: 15, fontWeight: '700', color: THEME.colors.obsidian },
  txDate: { fontSize: 12, color: THEME.colors.muted, marginTop: 3 },
  txAmount: { fontSize: 15, fontWeight: '800', color: THEME.colors.success },
  txAmountOut: { color: THEME.colors.danger },
  bankChipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  bankListScroll: { maxHeight: 160 },
  bankHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  flex1: { flex: 1 },
  defaultBadge: {
    backgroundColor: THEME.colors.lime,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: THEME.radius.pill,
  },
  defaultBadgeText: { fontSize: 10, fontWeight: '800', color: THEME.colors.obsidian },
  bankActionRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  bankActionBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: THEME.radius.sm,
    backgroundColor: THEME.colors.bg,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  bankActionDisabled: { opacity: 0.65 },
  bankActionText: { fontSize: 12, fontWeight: '700', color: THEME.colors.obsidian },
  bankDeleteBtn: { borderColor: AppColors.dangerBorderStrong, backgroundColor: AppColors.dangerBg },
  bankDeleteText: { fontSize: 12, fontWeight: '700', color: THEME.colors.danger },
  resolvingRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  verifiedRow: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: THEME.radius.sm,
    backgroundColor: AppColors.successBg,
    borderWidth: 1,
    borderColor: AppColors.successBorder,
  },
  verifiedText: { fontSize: 12, fontWeight: '700', color: AppColors.successText },
  resolveErrorText: { fontSize: 12, fontWeight: '600', color: THEME.colors.danger },
  formGap: { gap: THEME.spacing.md },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.bg,
  },
  detailLabel: { fontSize: 13, color: THEME.colors.muted },
  detailVal: { fontSize: 14, fontWeight: '700', color: THEME.colors.obsidian },
  footer: {
    padding: THEME.spacing.lg,
    backgroundColor: THEME.colors.card,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.border,
  },
});
