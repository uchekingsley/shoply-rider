import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { formatNaira } from '../../services/api';
import type { DeliveryAssignment, RiderProfile } from '../../types/rider';

interface EarningsScreenProps {
  profile: RiderProfile | null;
  deliveries: DeliveryAssignment[];
}

export function EarningsScreen({ profile, deliveries }: EarningsScreenProps) {
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [amount, setAmount] = useState('');
  const [bankName, setBankName] = useState('GTBank');
  const [accountNumber, setAccountNumber] = useState('0123456789');

  const completed = deliveries.filter((d) => d.status === 'delivered');

  const handleWithdraw = () => {
    const val = Number(amount);
    if (!val || val <= 0 || val > (profile?.totalEarnings ?? 0)) {
      Alert.alert('Invalid Amount', 'Enter an amount within your available balance.');
      return;
    }
    Alert.alert(
      'Withdrawal Requested',
      `${formatNaira(val)} queued to ${bankName} (${accountNumber}).`
    );
    setShowWithdraw(false);
    setAmount('');
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.pageTitle}>Earnings &amp; Payouts</Text>

      <View style={styles.heroCard}>
        <Text style={styles.heroLabel}>Available Balance</Text>
        <Text style={styles.heroValue}>{formatNaira(profile?.totalEarnings ?? 0)}</Text>
        <Text style={styles.heroSub}>{completed.length} completed deliveries</Text>
        <Pressable
          onPress={() => setShowWithdraw((p) => !p)}
          style={styles.withdrawBtn}
        >
          <Text style={styles.withdrawText}>
            {showWithdraw ? 'Close Withdrawal' : 'Withdraw to Bank'}
          </Text>
        </Pressable>
      </View>

      {showWithdraw && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Request Bank Payout</Text>
          <TextInput
            style={styles.input}
            placeholder="Amount (₦)"
            keyboardType="number-pad"
            value={amount}
            onChangeText={setAmount}
          />
          <TextInput
            style={styles.input}
            placeholder="Bank Name"
            value={bankName}
            onChangeText={setBankName}
          />
          <TextInput
            style={styles.input}
            placeholder="10-Digit Account Number"
            keyboardType="number-pad"
            maxLength={10}
            value={accountNumber}
            onChangeText={setAccountNumber}
          />
          <Pressable onPress={handleWithdraw} style={styles.confirmBtn}>
            <Text style={styles.confirmText}>Confirm Payout</Text>
          </Pressable>
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Recent Trip Payouts</Text>
        {completed.length === 0 ? (
          <Text style={styles.empty}>No completed trip payouts yet.</Text>
        ) : (
          completed.map((d) => (
            <View key={d.id} style={styles.txRow}>
              <View>
                <Text style={styles.txTitle}>Order {d.orderId}</Text>
                <Text style={styles.txSub}>
                  {d.deliveredAt ? new Date(d.deliveredAt).toLocaleDateString() : 'Completed'}
                </Text>
              </View>
              <Text style={styles.txAmount}>+{formatNaira(d.riderFee)}</Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F4F5F2' },
  content: { padding: 16, gap: 14, paddingBottom: 28 },
  pageTitle: { fontSize: 22, fontWeight: '800', color: '#141414' },
  heroCard: { backgroundColor: '#141414', borderRadius: 22, padding: 20 },
  heroLabel: { color: '#A3A3A3', fontSize: 12, fontWeight: '600' },
  heroValue: { color: '#94C83D', fontSize: 32, fontWeight: '800', marginTop: 4 },
  heroSub: { color: '#D4D4D4', fontSize: 12, marginTop: 2 },
  withdrawBtn: {
    marginTop: 14,
    backgroundColor: '#94C83D',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  withdrawText: { color: '#141414', fontSize: 13, fontWeight: '800' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: '#141414' },
  input: { backgroundColor: '#F4F5F2', borderRadius: 12, padding: 12, fontSize: 14 },
  confirmBtn: {
    backgroundColor: '#141414',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  confirmText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  empty: { fontSize: 12, color: '#666' },
  txRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  txTitle: { fontSize: 13, fontWeight: '700', color: '#141414' },
  txSub: { fontSize: 11, color: '#666' },
  txAmount: { fontSize: 14, fontWeight: '800', color: '#4D7C0F' },
});

