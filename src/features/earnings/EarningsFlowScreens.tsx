import React, { useState } from 'react';
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { formatNaira } from '../../services/api';

const THEME = {
  obsidian: '#141414',
  lime: '#94C83D',
  bg: '#F4F5F2',
  card: '#FFFFFF',
  border: '#E5E7EB',
  muted: '#6B7280',
  success: '#16A34A',
  danger: '#DC2626',
};

export interface RiderTransaction {
  id: string;
  title: string;
  date: string;
  amount: number;
  type: 'earning' | 'withdrawal';
  status: 'Completed' | 'Processing';
  reference: string;
}

export interface BankAccount {
  id: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  isDefault?: boolean;
}

function HeaderBar({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <View style={styles.header}>
      <TouchableOpacity onPress={onBack} style={styles.backBtn}>
        <Text style={styles.backBtnText}>←</Text>
      </TouchableOpacity>
      <Text style={styles.headerTitle}>{title}</Text>
      <View style={styles.backBtnPlaceholder} />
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
        {filtered.map((tx) => (
          <TouchableOpacity
            key={tx.id}
            style={styles.txRow}
            onPress={() => onSelectTransaction(tx)}
          >
            <View>
              <Text style={styles.txTitle}>{tx.title}</Text>
              <Text style={styles.txDate}>{tx.date} • {tx.status}</Text>
            </View>
            <Text style={[styles.txAmount, tx.type === 'withdrawal' && styles.txAmountOut]}>
              {tx.type === 'withdrawal' ? '-' : '+'}
              {formatNaira(tx.amount)}
            </Text>
          </TouchableOpacity>
        ))}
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
        <View style={styles.heroCard}>
          <Text style={styles.heroLabel}>{transaction.type.toUpperCase()}</Text>
          <Text style={styles.heroAmount}>
            {transaction.type === 'withdrawal' ? '-' : '+'}
            {formatNaira(transaction.amount)}
          </Text>
          <Text style={styles.heroStatus}>{transaction.status}</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Description</Text>
            <Text style={styles.detailVal}>{transaction.title}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Date</Text>
            <Text style={styles.detailVal}>{transaction.date}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Reference</Text>
            <Text style={styles.detailVal}>{transaction.reference}</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// 3. WithdrawalScreen
export function WithdrawalScreen({
  availableBalance,
  selectedBank,
  onBack,
  onSelectBank,
  onContinue,
}: {
  availableBalance: number;
  selectedBank?: BankAccount;
  onBack: () => void;
  onSelectBank: () => void;
  onContinue: (amount: number) => void;
}) {
  const [amountText, setAmountText] = useState('');

  const handleNext = () => {
    const amt = Number(amountText);
    if (!amt || amt < 500) {
      Alert.alert('Minimum Withdrawal', 'Minimum withdrawal is ₦500.');
      return;
    }
    if (amt > availableBalance) {
      Alert.alert('Insufficient Balance', 'Amount exceeds available earnings.');
      return;
    }
    if (!selectedBank) {
      Alert.alert('Bank Account Required', 'Please select or add a bank account.');
      return;
    }
    onContinue(amt);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="Withdraw Funds" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.heroCard}>
          <Text style={styles.heroLabel}>AVAILABLE BALANCE</Text>
          <Text style={styles.heroAmount}>{formatNaira(availableBalance)}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>AMOUNT TO WITHDRAW (₦)</Text>
          <TextInput
            style={styles.input}
            value={amountText}
            onChangeText={setAmountText}
            keyboardType="number-pad"
            placeholder="e.g. 5000"
            placeholderTextColor={THEME.muted}
          />
        </View>

        <TouchableOpacity style={styles.card} onPress={onSelectBank}>
          <Text style={styles.sectionLabel}>DESTINATION BANK</Text>
          <Text style={styles.txTitle}>
            {selectedBank ? selectedBank.bankName : 'Select Bank Account'}
          </Text>
          <Text style={styles.txDate}>
            {selectedBank
              ? `${selectedBank.accountNumber} • ${selectedBank.accountName}`
              : 'Tap to choose or add a bank account'}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.primaryBtn} onPress={handleNext}>
          <Text style={styles.primaryBtnText}>Continue</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// 4. BankAccountsScreen
export function BankAccountsScreen({
  accounts,
  selectedId,
  onBack,
  onSelect,
  onAddNew,
}: {
  accounts: BankAccount[];
  selectedId?: string;
  onBack: () => void;
  onSelect: (acc: BankAccount) => void;
  onAddNew: () => void;
}) {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="Bank Accounts" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {accounts.map((acc) => (
          <TouchableOpacity
            key={acc.id}
            style={[styles.card, selectedId === acc.id && styles.cardActive]}
            onPress={() => onSelect(acc)}
          >
            <Text style={styles.txTitle}>{acc.bankName}</Text>
            <Text style={styles.txDate}>
              {acc.accountNumber} • {acc.accountName}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <View style={styles.footer}>
        <TouchableOpacity style={styles.primaryBtn} onPress={onAddNew}>
          <Text style={styles.primaryBtnText}>+ Add Bank Account</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// 5. AddBankAccountScreen
export function AddBankAccountScreen({
  onBack,
  onSave,
}: {
  onBack: () => void;
  onSave: (acc: BankAccount) => void;
}) {
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');

  const handleSave = () => {
    if (!bankName.trim() || accountNumber.trim().length < 10 || !accountName.trim()) {
      Alert.alert('Incomplete Details', 'Please enter bank name, 10-digit account number, and name.');
      return;
    }
    onSave({
      id: `bank-${Date.now()}`,
      bankName: bankName.trim(),
      accountNumber: accountNumber.trim(),
      accountName: accountName.trim(),
    });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="Add Bank Account" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>BANK NAME</Text>
          <TextInput
            style={styles.input}
            value={bankName}
            onChangeText={setBankName}
            placeholder="e.g. GTBank, Access Bank"
            placeholderTextColor={THEME.muted}
          />
          <Text style={[styles.sectionLabel, styles.mt12]}>ACCOUNT NUMBER</Text>
          <TextInput
            style={styles.input}
            value={accountNumber}
            onChangeText={setAccountNumber}
            keyboardType="number-pad"
            maxLength={10}
            placeholder="0123456789"
            placeholderTextColor={THEME.muted}
          />
          <Text style={[styles.sectionLabel, styles.mt12]}>ACCOUNT NAME</Text>
          <TextInput
            style={styles.input}
            value={accountName}
            onChangeText={setAccountName}
            placeholder="Full account name"
            placeholderTextColor={THEME.muted}
          />
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <TouchableOpacity style={styles.primaryBtn} onPress={handleSave}>
          <Text style={styles.primaryBtnText}>Save Bank Account</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// 6. WithdrawalConfirmScreen
export function WithdrawalConfirmScreen({
  amount,
  bank,
  onBack,
  onConfirm,
}: {
  amount: number;
  bank: BankAccount;
  onBack: () => void;
  onConfirm: () => void;
}) {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="Confirm Withdrawal" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.heroCard}>
          <Text style={styles.heroLabel}>YOU ARE WITHDRAWING</Text>
          <Text style={styles.heroAmount}>{formatNaira(amount)}</Text>
        </View>
        <View style={styles.card}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Bank</Text>
            <Text style={styles.detailVal}>{bank.bankName}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Account Number</Text>
            <Text style={styles.detailVal}>{bank.accountNumber}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Account Name</Text>
            <Text style={styles.detailVal}>{bank.accountName}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Transfer Fee</Text>
            <Text style={styles.detailVal}>₦0.00</Text>
          </View>
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <TouchableOpacity style={styles.primaryBtn} onPress={onConfirm}>
          <Text style={styles.primaryBtnText}>Confirm & Withdraw</Text>
        </TouchableOpacity>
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
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.centerContainer}>
        <View style={styles.successCircle}>
          <Text style={styles.successCheck}>✓</Text>
        </View>
        <Text style={styles.successTitle}>Withdrawal Initiated</Text>
        <Text style={styles.successSub}>
          {formatNaira(amount)} is on its way to {bank.bankName} ({bank.accountNumber}).
        </Text>
        <Text style={styles.txDate}>Ref: {reference}</Text>
        <TouchableOpacity style={[styles.primaryBtn, styles.fullWidth]} onPress={onDone}>
          <Text style={styles.primaryBtnText}>Back to Earnings</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: THEME.card,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: THEME.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: { fontSize: 18, fontWeight: '700', color: THEME.obsidian },
  backBtnPlaceholder: { width: 36 },
  headerTitle: { fontSize: 16, fontWeight: '800', color: THEME.obsidian },
  filterRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 12 },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: THEME.card,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  filterPillActive: { backgroundColor: THEME.obsidian, borderColor: THEME.obsidian },
  filterText: { fontSize: 13, fontWeight: '600', color: THEME.muted },
  filterTextActive: { color: THEME.lime },
  scroll: { padding: 16, gap: 12 },
  txRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: THEME.card,
    padding: 15,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  txTitle: { fontSize: 15, fontWeight: '700', color: THEME.obsidian },
  txDate: { fontSize: 12, color: THEME.muted, marginTop: 3 },
  txAmount: { fontSize: 15, fontWeight: '800', color: THEME.success },
  txAmountOut: { color: THEME.danger },
  heroCard: {
    backgroundColor: THEME.obsidian,
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
  },
  heroLabel: { color: '#9CA3AF', fontSize: 11, fontWeight: '700' },
  heroAmount: { color: THEME.lime, fontSize: 30, fontWeight: '900', marginVertical: 6 },
  heroStatus: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  card: {
    backgroundColor: THEME.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  cardActive: { borderColor: THEME.lime, borderWidth: 2 },
  sectionLabel: { fontSize: 11, fontWeight: '800', color: THEME.muted, marginBottom: 6 },
  mt12: { marginTop: 12 },
  input: {
    backgroundColor: THEME.bg,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: THEME.obsidian,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: THEME.bg,
  },
  detailLabel: { fontSize: 13, color: THEME.muted },
  detailVal: { fontSize: 14, fontWeight: '700', color: THEME.obsidian },
  footer: {
    padding: 16,
    backgroundColor: THEME.card,
    borderTopWidth: 1,
    borderTopColor: THEME.border,
  },
  primaryBtn: {
    backgroundColor: THEME.lime,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  primaryBtnText: { color: THEME.obsidian, fontSize: 15, fontWeight: '800' },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 14 },
  successCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: THEME.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successCheck: { fontSize: 34, fontWeight: '900', color: THEME.obsidian },
  successTitle: { fontSize: 22, fontWeight: '900', color: THEME.obsidian },
  successSub: { fontSize: 14, color: THEME.muted, textAlign: 'center', lineHeight: 20 },
  fullWidth: { width: '100%' },
});

