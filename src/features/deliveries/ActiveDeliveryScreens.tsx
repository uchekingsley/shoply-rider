import React, { useState } from 'react';
import {
  ActivityIndicator,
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
import { riderApi, formatNaira } from '../../services/api';
import { DeliveryAssignment } from '../../types/rider';

const THEME = {
  obsidian: '#141414',
  lime: '#94C83D',
  bg: '#F4F5F2',
  card: '#FFFFFF',
  border: '#E5E7EB',
  muted: '#6B7280',
  danger: '#DC2626',
  warning: '#D97706',
  success: '#16A34A',
};

interface ActiveDeliveryProps {
  delivery: DeliveryAssignment;
  token: string;
  onUpdated: (updated: DeliveryAssignment) => void;
  onBack: () => void;
}

function getDeliveryDisplay(delivery: DeliveryAssignment) {
  const addr = delivery.order?.deliveryAddress;
  const city = addr?.cityOrLga || addr?.cityOrLGA || '';
  const dropoffAddress = addr
    ? [addr.streetAddress, city, addr.state].filter(Boolean).join(', ')
    : 'Customer delivery address';
  return {
    orderNumber: delivery.orderId.slice(0, 8).toUpperCase(),
    payout: delivery.riderFee,
    orderTotal: delivery.order?.total ?? 0,
    pickupName: 'Shoply Dispatch Hub',
    pickupAddress: 'Plot 14, Admiralty Way, Lekki Phase 1, Lagos',
    customerName: addr?.fullName || 'Shoply Customer',
    customerPhone: addr?.phoneNumber || '',
    dropoffAddress,
    itemsCount: delivery.order?.items?.length ?? 1,
  };
}

function HeaderBar({
  title,
  onBack,
  rightText,
}: {
  title: string;
  onBack?: () => void;
  rightText?: string;
}) {
  return (
    <View style={styles.header}>
      {onBack ? (
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backBtnText}>←</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.backBtnPlaceholder} />
      )}
      <Text style={styles.headerTitle}>{title}</Text>
      {rightText ? (
        <Text style={styles.headerRight}>{rightText}</Text>
      ) : (
        <View style={styles.backBtnPlaceholder} />
      )}
    </View>
  );
}

// 1. AssignmentDetailsScreen
export function AssignmentDetailsScreen({
  delivery,
  token,
  onUpdated,
  onBack,
  onNavigateToPickup,
}: ActiveDeliveryProps & { onNavigateToPickup: () => void }) {
  const [loading, setLoading] = useState(false);
  const info = getDeliveryDisplay(delivery);

  const handleAccept = async () => {
    setLoading(true);
    try {
      const res = await riderApi.acceptDelivery(token, delivery.id);
      onUpdated(res.delivery);
      onNavigateToPickup();
    } catch (e: unknown) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to accept');
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    setLoading(true);
    try {
      const res = await riderApi.rejectDelivery(token, delivery.id);
      onUpdated(res.delivery);
      onBack();
    } catch (e: unknown) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to reject');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="Assignment Details" onBack={onBack} rightText={`#${info.orderNumber}`} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.payoutBanner}>
          <Text style={styles.payoutLabel}>Estimated Rider Payout</Text>
          <Text style={styles.payoutValue}>{formatNaira(info.payout)}</Text>
          <Text style={styles.payoutSub}>Order Value: {formatNaira(info.orderTotal)}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>PICKUP LOCATION</Text>
          <Text style={styles.placeTitle}>{info.pickupName}</Text>
          <Text style={styles.placeAddr}>{info.pickupAddress}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>DROP-OFF LOCATION</Text>
          <Text style={styles.placeTitle}>{info.customerName}</Text>
          <Text style={styles.placeAddr}>{info.dropoffAddress}</Text>
          {info.customerPhone ? (
            <Text style={styles.phoneText}>Tel: {info.customerPhone}</Text>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>ITEMS ({info.itemsCount})</Text>
          <Text style={styles.mutedText}>
            Handle with care. Verify order number #{info.orderNumber} at pickup.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footerRow}>
        <TouchableOpacity
          style={[styles.secondaryBtn, styles.flex1]}
          onPress={handleReject}
          disabled={loading}
        >
          <Text style={styles.secondaryBtnText}>Decline</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.primaryBtn, styles.flex2]}
          onPress={handleAccept}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={THEME.obsidian} />
          ) : (
            <Text style={styles.primaryBtnText}>Accept Delivery</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// 2. NavigationToPickupScreen
export function NavigationToPickupScreen({
  delivery,
  onBack,
  onArrived,
  onReportIssue,
}: {
  delivery: DeliveryAssignment;
  onBack: () => void;
  onArrived: () => void;
  onReportIssue: () => void;
}) {
  const info = getDeliveryDisplay(delivery);
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="Head to Pickup" onBack={onBack} rightText="1.8 km" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.mapPlaceholder}>
          <Text style={styles.mapBadge}>LIVE ROUTE TO PICKUP</Text>
          <Text style={styles.mapTitle}>{info.pickupName}</Text>
          <Text style={styles.mapSub}>{info.pickupAddress}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>NEXT TURN</Text>
          <Text style={styles.placeTitle}>Head north toward {info.pickupName}</Text>
          <Text style={styles.mutedText}>Estimated arrival: 6 mins</Text>
        </View>
      </ScrollView>

      <View style={styles.footerCol}>
        <TouchableOpacity style={styles.primaryBtn} onPress={onArrived}>
          <Text style={styles.primaryBtnText}>I Have Arrived at Pickup</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.ghostBtn} onPress={onReportIssue}>
          <Text style={styles.ghostDangerText}>Report an Issue</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// 3. ArrivedAtPickupScreen
export function ArrivedAtPickupScreen({
  delivery,
  onBack,
  onProceedToConfirm,
}: {
  delivery: DeliveryAssignment;
  onBack: () => void;
  onProceedToConfirm: () => void;
}) {
  const info = getDeliveryDisplay(delivery);
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="Arrived at Pickup" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.statusHero}>
          <Text style={styles.statusHeroIcon}>📍</Text>
          <Text style={styles.statusHeroTitle}>You are at {info.pickupName}</Text>
          <Text style={styles.statusHeroSub}>
            Show order #{info.orderNumber} to the merchant staff to collect the package.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>PICKUP CHECKLIST</Text>
          <Text style={styles.checkItem}>• Verify order number #{info.orderNumber}</Text>
          <Text style={styles.checkItem}>• Confirm {info.itemsCount} item(s) sealed</Text>
          <Text style={styles.checkItem}>• Check for fragile labels</Text>
        </View>
      </ScrollView>

      <View style={styles.footerCol}>
        <TouchableOpacity style={styles.primaryBtn} onPress={onProceedToConfirm}>
          <Text style={styles.primaryBtnText}>Confirm Package Pickup</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// 4. PickupConfirmationScreen
export function PickupConfirmationScreen({
  delivery,
  token,
  onUpdated,
  onBack,
  onStartTransit,
}: ActiveDeliveryProps & { onStartTransit: () => void }) {
  const [checked, setChecked] = useState(false);
  const [loading, setLoading] = useState(false);
  const info = getDeliveryDisplay(delivery);

  const handleConfirmPickup = async () => {
    if (!checked) {
      Alert.alert('Checklist', 'Please confirm you have inspected and collected the package.');
      return;
    }
    setLoading(true);
    try {
      const res = await riderApi.updateStatus(token, delivery.id, 'picked_up');
      onUpdated(res.delivery);
      onStartTransit();
    } catch (e: unknown) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to update status');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="Confirm Pickup" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>ORDER SUMMARY</Text>
          <Text style={styles.placeTitle}>Order #{info.orderNumber}</Text>
          <Text style={styles.mutedText}>{info.itemsCount} item(s) • {info.pickupName}</Text>
        </View>

        <TouchableOpacity
          style={[styles.card, checked && styles.cardActive]}
          onPress={() => setChecked(!checked)}
        >
          <Text style={styles.placeTitle}>
            {checked ? '☑' : '☐'} I have collected and verified all items
          </Text>
          <Text style={styles.mutedText}>Tap to confirm package seal is intact.</Text>
        </TouchableOpacity>
      </ScrollView>

      <View style={styles.footerCol}>
        <TouchableOpacity style={styles.primaryBtn} onPress={handleConfirmPickup} disabled={loading}>
          {loading ? (
            <ActivityIndicator color={THEME.obsidian} />
          ) : (
            <Text style={styles.primaryBtnText}>Start Delivery to Customer</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// 5. InTransitScreen
export function InTransitScreen({
  delivery,
  token,
  onUpdated,
  onBack,
  onArrivedAtCustomer,
  onReportIssue,
}: ActiveDeliveryProps & { onArrivedAtCustomer: () => void; onReportIssue: () => void }) {
  const [loading, setLoading] = useState(false);
  const info = getDeliveryDisplay(delivery);

  const handleMarkArrived = async () => {
    setLoading(true);
    try {
      const res = await riderApi.updateStatus(token, delivery.id, 'in_transit');
      onUpdated(res.delivery);
      onArrivedAtCustomer();
    } catch (e: unknown) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to update status');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="In Transit" onBack={onBack} rightText="ETA 9m" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.mapPlaceholder}>
          <Text style={styles.mapBadge}>EN ROUTE TO CUSTOMER</Text>
          <Text style={styles.mapTitle}>{info.customerName}</Text>
          <Text style={styles.mapSub}>{info.dropoffAddress}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>CUSTOMER CONTACT</Text>
          <Text style={styles.placeTitle}>{info.customerName}</Text>
          <Text style={styles.phoneText}>{info.customerPhone || 'Phone available on arrival'}</Text>
        </View>
      </ScrollView>

      <View style={styles.footerCol}>
        <TouchableOpacity style={styles.primaryBtn} onPress={handleMarkArrived} disabled={loading}>
          {loading ? (
            <ActivityIndicator color={THEME.obsidian} />
          ) : (
            <Text style={styles.primaryBtnText}>Arrived at Customer</Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity style={styles.ghostBtn} onPress={onReportIssue}>
          <Text style={styles.ghostDangerText}>Report Delivery Issue</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// 6. CustomerArrivalScreen
export function CustomerArrivalScreen({
  delivery,
  onBack,
  onEnterPin,
  onReportIssue,
}: {
  delivery: DeliveryAssignment;
  onBack: () => void;
  onEnterPin: () => void;
  onReportIssue: () => void;
}) {
  const info = getDeliveryDisplay(delivery);
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="Customer Arrival" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.statusHero}>
          <Text style={styles.statusHeroIcon}>🏠</Text>
          <Text style={styles.statusHeroTitle}>Arrived at {info.customerName}</Text>
          <Text style={styles.statusHeroSub}>{info.dropoffAddress}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>HANDOVER INSTRUCTIONS</Text>
          <Text style={styles.mutedText}>
            Meet the customer and ask for their 4-digit delivery PIN to complete this order.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footerCol}>
        <TouchableOpacity style={styles.primaryBtn} onPress={onEnterPin}>
          <Text style={styles.primaryBtnText}>Enter Customer PIN</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.ghostBtn} onPress={onReportIssue}>
          <Text style={styles.ghostDangerText}>Customer Unreachable / Issue</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// 7. DeliveryPinScreen
export function DeliveryPinScreen({
  delivery,
  token,
  onUpdated,
  onBack,
  onSuccess,
}: ActiveDeliveryProps & { onSuccess: () => void }) {
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const info = getDeliveryDisplay(delivery);

  const handleComplete = async () => {
    if (pin.trim().length < 4) {
      Alert.alert('Invalid PIN', 'Please enter the 4-digit delivery PIN from the customer.');
      return;
    }
    setLoading(true);
    try {
      const res = await riderApi.completeDelivery(token, delivery.id, pin.trim());
      onUpdated(res.delivery);
      onSuccess();
    } catch (e: unknown) {
      Alert.alert('Verification Failed', e instanceof Error ? e.message : 'Incorrect PIN');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="Verify Delivery PIN" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>CUSTOMER VERIFICATION</Text>
          <Text style={styles.placeTitle}>Enter 4-Digit PIN</Text>
          <Text style={styles.mutedText}>
            Ask {info.customerName} for the PIN shown on their Shoply order screen.
          </Text>
          <TextInput
            style={styles.pinInput}
            value={pin}
            onChangeText={setPin}
            keyboardType="number-pad"
            maxLength={6}
            placeholder="• • • •"
            placeholderTextColor={THEME.muted}
          />
        </View>
      </ScrollView>

      <View style={styles.footerCol}>
        <TouchableOpacity style={styles.primaryBtn} onPress={handleComplete} disabled={loading}>
          {loading ? (
            <ActivityIndicator color={THEME.obsidian} />
          ) : (
            <Text style={styles.primaryBtnText}>Complete Delivery</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// 8. DeliverySuccessScreen
export function DeliverySuccessScreen({
  delivery,
  onDone,
}: {
  delivery: DeliveryAssignment;
  onDone: () => void;
}) {
  const info = getDeliveryDisplay(delivery);
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.centerContainer}>
        <View style={styles.successCircle}>
          <Text style={styles.successCheck}>✓</Text>
        </View>
        <Text style={styles.successTitle}>Delivery Completed!</Text>
        <Text style={styles.successSub}>
          Order #{info.orderNumber} has been handed over to {info.customerName}.
        </Text>
        <View style={styles.payoutBanner}>
          <Text style={styles.payoutLabel}>Earned</Text>
          <Text style={styles.payoutValue}>{formatNaira(info.payout)}</Text>
        </View>
        <TouchableOpacity style={[styles.primaryBtn, styles.fullWidth]} onPress={onDone}>
          <Text style={styles.primaryBtnText}>Back to Home</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// 9. ReportIssueScreen
export function ReportIssueScreen({
  delivery,
  token,
  onUpdated,
  onBack,
  onSubmitted,
}: ActiveDeliveryProps & { onSubmitted: () => void }) {
  const [selectedReason, setSelectedReason] = useState('Customer unreachable');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const reasons = [
    'Customer unreachable',
    'Wrong delivery address',
    'Package damaged',
    'Merchant delay',
    'Vehicle breakdown',
  ];

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const note = notes.trim() ? `${selectedReason}: ${notes.trim()}` : selectedReason;
      const res = await riderApi.reportIssue(token, delivery.id, note);
      onUpdated(res.delivery);
      onSubmitted();
    } catch (e: unknown) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to submit issue');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="Report Issue" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>SELECT REASON</Text>
          {reasons.map((r) => (
            <TouchableOpacity
              key={r}
              style={[styles.reasonRow, selectedReason === r && styles.reasonRowActive]}
              onPress={() => setSelectedReason(r)}
            >
              <Text style={styles.reasonText}>{r}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>ADDITIONAL NOTES</Text>
          <TextInput
            style={styles.textArea}
            value={notes}
            onChangeText={setNotes}
            multiline
            placeholder="Describe what happened..."
            placeholderTextColor={THEME.muted}
          />
        </View>
      </ScrollView>

      <View style={styles.footerCol}>
        <TouchableOpacity style={styles.dangerBtn} onPress={handleSubmit} disabled={loading}>
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.dangerBtnText}>Submit Issue Report</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// 10. IssueSubmittedScreen
export function IssueSubmittedScreen({
  delivery,
  onDone,
}: {
  delivery: DeliveryAssignment;
  onDone: () => void;
}) {
  const info = getDeliveryDisplay(delivery);
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.centerContainer}>
        <View style={styles.warningCircle}>
          <Text style={styles.warningIcon}>!</Text>
        </View>
        <Text style={styles.successTitle}>Issue Reported</Text>
        <Text style={styles.successSub}>
          Support has been notified about Order #{info.orderNumber}. Please wait for dispatch
          guidance.
        </Text>
        <TouchableOpacity style={[styles.primaryBtn, styles.fullWidth]} onPress={onDone}>
          <Text style={styles.primaryBtnText}>Return to Dashboard</Text>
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
  headerRight: { fontSize: 13, fontWeight: '700', color: THEME.muted },
  scroll: { padding: 16, gap: 12 },
  payoutBanner: {
    backgroundColor: THEME.obsidian,
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
  },
  payoutLabel: { color: '#9CA3AF', fontSize: 12, fontWeight: '600' },
  payoutValue: { color: THEME.lime, fontSize: 28, fontWeight: '900', marginVertical: 4 },
  payoutSub: { color: '#D1D5DB', fontSize: 12 },
  card: {
    backgroundColor: THEME.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  cardActive: { borderColor: THEME.lime, borderWidth: 2 },
  sectionLabel: { fontSize: 11, fontWeight: '800', color: THEME.muted, marginBottom: 6 },
  placeTitle: { fontSize: 16, fontWeight: '700', color: THEME.obsidian, marginBottom: 4 },
  placeAddr: { fontSize: 14, color: '#374151', lineHeight: 20 },
  phoneText: { fontSize: 13, fontWeight: '600', color: THEME.obsidian, marginTop: 6 },
  mutedText: { fontSize: 13, color: THEME.muted, lineHeight: 19 },
  mapPlaceholder: {
    backgroundColor: THEME.obsidian,
    borderRadius: 18,
    padding: 24,
    minHeight: 190,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapBadge: {
    backgroundColor: THEME.lime,
    color: THEME.obsidian,
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 12,
  },
  mapTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '800', textAlign: 'center' },
  mapSub: { color: '#D1D5DB', fontSize: 13, textAlign: 'center', marginTop: 4 },
  statusHero: {
    backgroundColor: THEME.card,
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.border,
  },
  statusHeroIcon: { fontSize: 36, marginBottom: 10 },
  statusHeroTitle: { fontSize: 18, fontWeight: '800', color: THEME.obsidian, textAlign: 'center' },
  statusHeroSub: { fontSize: 13, color: THEME.muted, textAlign: 'center', marginTop: 6 },
  checkItem: { fontSize: 14, color: THEME.obsidian, marginVertical: 3 },
  pinInput: {
    marginTop: 14,
    backgroundColor: THEME.bg,
    borderRadius: 12,
    paddingVertical: 14,
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: 10,
    textAlign: 'center',
    color: THEME.obsidian,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  reasonRow: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: THEME.border,
    marginTop: 8,
  },
  reasonRowActive: { borderColor: THEME.obsidian, backgroundColor: '#EEF6DF' },
  reasonText: { fontSize: 14, fontWeight: '600', color: THEME.obsidian },
  textArea: {
    backgroundColor: THEME.bg,
    borderRadius: 12,
    padding: 12,
    minHeight: 90,
    textAlignVertical: 'top',
    color: THEME.obsidian,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    backgroundColor: THEME.card,
    borderTopWidth: 1,
    borderTopColor: THEME.border,
  },
  footerCol: {
    gap: 8,
    padding: 16,
    backgroundColor: THEME.card,
    borderTopWidth: 1,
    borderTopColor: THEME.border,
  },
  flex1: { flex: 1 },
  flex2: { flex: 2 },
  primaryBtn: {
    backgroundColor: THEME.lime,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  primaryBtnText: { color: THEME.obsidian, fontSize: 15, fontWeight: '800' },
  secondaryBtn: {
    backgroundColor: THEME.bg,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.border,
  },
  secondaryBtnText: { color: THEME.obsidian, fontSize: 15, fontWeight: '700' },
  dangerBtn: {
    backgroundColor: THEME.danger,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  dangerBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  ghostBtn: { paddingVertical: 10, alignItems: 'center' },
  ghostDangerText: { color: THEME.danger, fontSize: 14, fontWeight: '700' },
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
  warningCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  warningIcon: { fontSize: 34, fontWeight: '900', color: THEME.warning },
  successTitle: { fontSize: 22, fontWeight: '900', color: THEME.obsidian },
  successSub: { fontSize: 14, color: THEME.muted, textAlign: 'center', lineHeight: 20 },
  fullWidth: { width: '100%' },
});
