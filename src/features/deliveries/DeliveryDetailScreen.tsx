import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { formatNaira, riderApi } from '../../services/api';
import { isValidDeliveryPin, sanitizeDeliveryPin } from '../../utils/validation';
import type { DeliveryAssignment } from '../../types/rider';
import { AppColors } from '../../shared/theme';

interface DeliveryDetailScreenProps {
  token: string;
  delivery: DeliveryAssignment;
  onBack: () => void;
  onUpdated: (updated: DeliveryAssignment) => void;
}

export function DeliveryDetailScreen({
  token,
  delivery,
  onBack,
  onUpdated,
}: DeliveryDetailScreenProps) {
  const [pin, setPin] = useState('');
  const [issueNote, setIssueNote] = useState('');
  const [showIssueBox, setShowIssueBox] = useState(false);
  const [busy, setBusy] = useState(false);

  const addr = delivery.order?.deliveryAddress;

  const runAction = async (fn: () => Promise<{ delivery: DeliveryAssignment }>) => {
    setBusy(true);
    try {
      const res = await fn();
      onUpdated(res.delivery);
    } catch (err) {
      Alert.alert('Action Failed', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Pressable onPress={onBack} style={styles.backBtn}>
        <Text style={styles.backText}>← Back to Deliveries</Text>
      </Pressable>

      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.orderId}>{delivery.orderId}</Text>
          <Text style={styles.status}>{delivery.status.replace('_', ' ')}</Text>
        </View>
        <Text style={styles.fee}>Rider Payout: {formatNaira(delivery.riderFee)}</Text>
      </View>

      {/* Customer & Address */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Customer &amp; Drop-Off</Text>
        <Text style={styles.bold}>{addr?.fullName || 'Customer'}</Text>
        <Text style={styles.muted}>
          {addr?.streetAddress}, {addr?.cityOrLga || addr?.cityOrLGA}, {addr?.state}
        </Text>
        {addr?.landmark ? <Text style={styles.muted}>Landmark: {addr.landmark}</Text> : null}

        {addr?.phoneNumber ? (
          <Pressable
            onPress={() => Linking.openURL(`tel:${addr.phoneNumber}`)}
            style={styles.callBtn}
          >
            <Text style={styles.callText}>Call Customer ({addr.phoneNumber})</Text>
          </Pressable>
        ) : null}
      </View>

      {/* Items */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Package Items</Text>
        {(delivery.order?.items || []).map((item, idx) => (
          <View key={`${item.productId}-${idx}`} style={styles.itemRow}>
            <Text style={styles.itemName}>
              {item.quantity}x {item.productName}
            </Text>
            <Text style={styles.itemSub}>{formatNaira(item.subtotal)}</Text>
          </View>
        ))}
      </View>

      {/* Workflow Actions */}
      {delivery.status === 'assigned' && (
        <View style={styles.actionRow}>
          <Pressable
            disabled={busy}
            onPress={() => runAction(() => riderApi.rejectDelivery(token, delivery.id))}
            style={[styles.btn, styles.btnDanger, busy && styles.btnBusy]}
          >
            {busy ? (
              <ActivityIndicator size="small" color={AppColors.dangerText} />
            ) : (
              <Text style={styles.btnDangerText}>Reject</Text>
            )}
          </Pressable>
          <Pressable
            disabled={busy}
            onPress={() => runAction(() => riderApi.acceptDelivery(token, delivery.id))}
            style={[styles.btn, styles.btnPrimary, busy && styles.btnBusy]}
          >
            {busy ? (
              <ActivityIndicator size="small" color={AppColors.obsidian} />
            ) : (
              <Text style={styles.btnPrimaryText}>Accept Delivery</Text>
            )}
          </Pressable>
        </View>
      )}

      {delivery.status === 'accepted' && (
        <Pressable
          disabled={busy}
          onPress={() => runAction(() => riderApi.updateStatus(token, delivery.id, 'picked_up'))}
          style={[styles.btn, styles.btnPrimary, busy && styles.btnBusy]}
        >
          {busy ? (
            <ActivityIndicator size="small" color={AppColors.obsidian} />
          ) : (
            <Text style={styles.btnPrimaryText}>Confirm Pickup</Text>
          )}
        </Pressable>
      )}

      {delivery.status === 'picked_up' && (
        <Pressable
          disabled={busy}
          onPress={() => runAction(() => riderApi.updateStatus(token, delivery.id, 'in_transit'))}
          style={[styles.btn, styles.btnPrimary, busy && styles.btnBusy]}
        >
          {busy ? (
            <ActivityIndicator size="small" color={AppColors.obsidian} />
          ) : (
            <Text style={styles.btnPrimaryText}>Start Transit</Text>
          )}
        </Pressable>
      )}

      {(delivery.status === 'in_transit' || delivery.status === 'picked_up') && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Customer Delivery PIN</Text>
          <Text style={styles.muted}>
            Ask the customer for their 4-digit PIN to complete delivery and credit your payout.
          </Text>
          <TextInput
            style={styles.pinInput}
            placeholder="Enter 4-digit PIN"
            keyboardType="number-pad"
            maxLength={4}
            value={pin}
            onChangeText={(value) => setPin(sanitizeDeliveryPin(value))}
          />
          <Pressable
            disabled={busy || !isValidDeliveryPin(pin)}
            onPress={() => {
              const cleanPin = pin.trim();
              if (!isValidDeliveryPin(cleanPin)) {
                Alert.alert('Invalid PIN', 'Please enter the 4-digit delivery PIN.');
                return;
              }
              void runAction(() => riderApi.completeDelivery(token, delivery.id, cleanPin));
            }}
            style={[
              styles.btn,
              styles.btnPrimary,
              !isValidDeliveryPin(pin) && { opacity: 0.5 },
              busy && styles.btnBusy,
            ]}
          >
            {busy ? (
              <ActivityIndicator size="small" color={AppColors.obsidian} />
            ) : (
              <Text style={styles.btnPrimaryText}>Verify PIN &amp; Complete</Text>
            )}
          </Pressable>
        </View>
      )}

      {delivery.status !== 'delivered' && delivery.status !== 'rejected' && (
        <View style={styles.card}>
          <Pressable onPress={() => setShowIssueBox((p) => !p)}>
            <Text style={styles.issueToggle}>
              {showIssueBox ? 'Hide Issue Form' : 'Report a Delivery Issue'}
            </Text>
          </Pressable>
          {showIssueBox && (
            <View style={{ gap: 10, marginTop: 10 }}>
              <TextInput
                style={styles.issueInput}
                placeholder="Describe issue (e.g. customer unreachable)..."
                value={issueNote}
                onChangeText={setIssueNote}
                multiline
              />
              <Pressable
                disabled={busy || !issueNote.trim()}
                onPress={() =>
                  runAction(() => riderApi.reportIssue(token, delivery.id, issueNote.trim()))
                }
                style={[styles.btn, styles.btnDark, busy && styles.btnBusy]}
              >
                {busy ? (
                  <ActivityIndicator size="small" color={AppColors.white} />
                ) : (
                  <Text style={styles.btnDarkText}>Submit Issue</Text>
                )}
              </Pressable>
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: AppColors.bg },
  content: { padding: 16, gap: 12, paddingBottom: 36 },
  backBtn: { paddingVertical: 6 },
  backText: { fontSize: 13, fontWeight: '700', color: AppColors.obsidian },
  card: {
    backgroundColor: AppColors.white,
    borderRadius: 18,
    padding: 16,
    gap: 6,
    borderWidth: 1,
    borderColor: AppColors.border,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderId: { fontSize: 18, fontWeight: '800', color: AppColors.obsidian },
  status: { fontSize: 12, fontWeight: '700', color: AppColors.limeText, textTransform: 'capitalize' },
  fee: { fontSize: 14, fontWeight: '700', color: AppColors.obsidian },
  sectionTitle: { fontSize: 13, fontWeight: '800', color: AppColors.obsidian, marginBottom: 2 },
  bold: { fontSize: 15, fontWeight: '700', color: AppColors.obsidian },
  muted: { fontSize: 12, color: AppColors.mutedDark },
  callBtn: {
    marginTop: 8,
    backgroundColor: AppColors.obsidian,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  callText: { color: AppColors.white, fontSize: 13, fontWeight: '700' },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  itemName: { fontSize: 13, color: AppColors.obsidian, flex: 1 },
  itemSub: { fontSize: 13, fontWeight: '700', color: AppColors.obsidian },
  actionRow: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1, paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  btnBusy: { opacity: 0.65 },
  btnPrimary: { backgroundColor: AppColors.lime },
  btnPrimaryText: { color: AppColors.obsidian, fontSize: 14, fontWeight: '800' },
  btnDanger: { backgroundColor: AppColors.dangerSoft },
  btnDangerText: { color: AppColors.dangerText, fontSize: 14, fontWeight: '800' },
  btnDark: { backgroundColor: AppColors.obsidian },
  btnDarkText: { color: AppColors.white, fontSize: 13, fontWeight: '700' },
  pinInput: {
    backgroundColor: AppColors.bg,
    borderRadius: 12,
    padding: 12,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 6,
    textAlign: 'center',
    marginVertical: 6,
  },
  issueToggle: { fontSize: 13, fontWeight: '700', color: AppColors.dangerText },
  issueInput: {
    backgroundColor: AppColors.bg,
    borderRadius: 12,
    padding: 12,
    minHeight: 70,
    textAlignVertical: 'top',
  },
});

