import React, { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { riderApi, formatNaira } from '../../services/api';
import {
  DEFAULT_LAGOS_HUB,
  formatDistanceLabel,
  formatEtaLabel,
  geocodeAddress,
  type LngLat,
  type RouteSummary,
} from '../../services/mapbox';
import {
  pickRiderImage,
  uploadImageToSupabase,
  type PickedImage,
} from '../../services/mediaUpload';
import {
  ActionButton,
  DeliveryMapView,
  HeaderBar,
  StateResultView,
  SummaryHero,
  SurfaceCard,
} from '../../shared/components';
import { useRiderStore } from '../../store/useRiderStore';
import { isValidDeliveryPin, sanitizeDeliveryPin } from '../../utils/validation';
import { THEME } from '../../shared/theme';
import type { DeliveryAssignment } from '../../types/rider';
import { AppColors } from '../../shared/theme';

interface ActiveDeliveryProps {
  delivery: DeliveryAssignment;
  token: string;
  onUpdated: (updated: DeliveryAssignment) => void;
  onBack: () => void;
}

export function getDeliveryDisplay(delivery: DeliveryAssignment) {
  const addr = delivery.order?.deliveryAddress;
  const city = addr?.cityOrLga || addr?.cityOrLGA || '';
  const dropoffAddress = addr
    ? [addr.streetAddress, city, addr.state].filter(Boolean).join(', ')
    : 'Customer delivery address';
  return {
    orderNumber: delivery.orderId.slice(0, 8).toUpperCase(),
    payout: delivery.riderFee,
    orderTotal: delivery.order?.total ?? 0,
    pickupName:
      delivery.pickupName ||
      delivery.order?.courierHub ||
      'Shoply Express • Ikeja Dispatch Hub',
    pickupAddress:
      delivery.pickupAddress ||
      delivery.order?.courierHub ||
      'Ikeja Dispatch Hub, Lagos',
    customerName: addr?.fullName || 'Shoply Customer',
    customerPhone: addr?.phoneNumber || '',
    dropoffAddress,
    itemsCount: delivery.order?.items?.length ?? 1,
  };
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

  const handleAction = async (kind: 'accept' | 'reject') => {
    setLoading(true);
    try {
      const res =
        kind === 'accept'
          ? await riderApi.acceptDelivery(token, delivery.id)
          : await riderApi.rejectDelivery(token, delivery.id);
      onUpdated(res.delivery);
      if (kind === 'accept') {
        onNavigateToPickup();
      } else {
        onBack();
      }
    } catch (e: unknown) {
      Alert.alert('Error', e instanceof Error ? e.message : `Failed to ${kind}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="Assignment Details" onBack={onBack} rightText={`#${info.orderNumber}`} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <SummaryHero
          label="Estimated Rider Payout"
          value={formatNaira(info.payout)}
          subtitle={`Order Value: ${formatNaira(info.orderTotal)}`}
        />

        <SurfaceCard label="PICKUP LOCATION">
          <Text style={styles.placeTitle}>{info.pickupName}</Text>
          <Text style={styles.placeAddr}>{info.pickupAddress}</Text>
        </SurfaceCard>

        <SurfaceCard label="DROP-OFF LOCATION">
          <Text style={styles.placeTitle}>{info.customerName}</Text>
          <Text style={styles.placeAddr}>{info.dropoffAddress}</Text>
          {info.customerPhone ? (
            <Text style={styles.phoneText}>Tel: {info.customerPhone}</Text>
          ) : null}
        </SurfaceCard>

        <SurfaceCard label={`ITEMS (${info.itemsCount})`}>
          <Text style={styles.mutedText}>
            Handle with care. Verify order number #{info.orderNumber} at pickup.
          </Text>
        </SurfaceCard>
      </ScrollView>

      <View style={styles.footerRow}>
        <ActionButton
          title="Decline"
          variant="secondary"
          style={styles.flex1}
          onPress={() => handleAction('reject')}
          disabled={loading}
        />
        <ActionButton
          title="Accept Delivery"
          style={styles.flex2}
          onPress={() => handleAction('accept')}
          loading={loading}
        />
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
  const riderCoords = useRiderStore((s) => s.riderCoords);
  const origin: LngLat | null = riderCoords ? [riderCoords.lng, riderCoords.lat] : null;
  const [route, setRoute] = useState<RouteSummary | null>(null);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar
        title="Head to Pickup"
        onBack={onBack}
        rightText={route ? formatDistanceLabel(route.distanceKm) : 'Mapbox'}
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        <DeliveryMapView
          badgeText="LIVE ROUTE TO PICKUP"
          title={info.pickupName}
          subtitle={info.pickupAddress}
          origin={origin}
          destination={DEFAULT_LAGOS_HUB}
          height={330}
          navigationMode
          onRouteLoaded={setRoute}
        />

        <SurfaceCard label="IN-APP TURN-BY-TURN">
          <Text style={styles.placeTitle}>
            {route?.steps?.[0]?.instruction || `Proceed toward ${info.pickupName}`}
          </Text>
          <Text style={styles.mutedText}>
            {route ? `${formatDistanceLabel(route.distanceKm)} • ${formatEtaLabel(route.durationMinutes)}` : 'Calculating live Mapbox route...'}
          </Text>
        </SurfaceCard>
      </ScrollView>

      <View style={styles.footerCol}>
        <ActionButton title="I Have Arrived at Pickup" onPress={onArrived} />
        <ActionButton title="Report an Issue" variant="ghost" onPress={onReportIssue} />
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
        <SurfaceCard style={styles.centerCard}>
          <Ionicons name="location" size={36} color={THEME.colors.obsidian} />
          <Text style={styles.statusHeroTitle}>You are at {info.pickupName}</Text>
          <Text style={styles.statusHeroSub}>
            Show order #{info.orderNumber} to the merchant staff to collect the package.
          </Text>
        </SurfaceCard>

        <SurfaceCard label="PICKUP CHECKLIST">
          <Text style={styles.checkItem}>• Verify order number #{info.orderNumber}</Text>
          <Text style={styles.checkItem}>• Confirm {info.itemsCount} item(s) sealed</Text>
          <Text style={styles.checkItem}>• Check for fragile labels</Text>
        </SurfaceCard>
      </ScrollView>

      <View style={styles.footerCol}>
        <ActionButton title="Confirm Package Pickup" onPress={onProceedToConfirm} />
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
        <SurfaceCard label="ORDER SUMMARY">
          <Text style={styles.placeTitle}>Order #{info.orderNumber}</Text>
          <Text style={styles.mutedText}>
            {info.itemsCount} item(s) • {info.pickupName}
          </Text>
        </SurfaceCard>

        <SurfaceCard active={checked} onPress={() => setChecked(!checked)}>
          <View style={styles.checkRow}>
            <Ionicons
              name={checked ? 'checkbox' : 'square-outline'}
              size={22}
              color={checked ? THEME.colors.obsidian : THEME.colors.muted}
            />
            <Text style={styles.placeTitle}>I have collected and verified all items</Text>
          </View>
          <Text style={styles.mutedText}>Tap to confirm package seal is intact.</Text>
        </SurfaceCard>
      </ScrollView>

      <View style={styles.footerCol}>
        <ActionButton
          title="Start Delivery to Customer"
          onPress={handleConfirmPickup}
          loading={loading}
        />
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
  const [destCoords, setDestCoords] = useState<LngLat | null>(null);
  const [route, setRoute] = useState<RouteSummary | null>(null);
  const riderCoords = useRiderStore((s) => s.riderCoords);
  const origin: LngLat | null = riderCoords ? [riderCoords.lng, riderCoords.lat] : null;
  const info = getDeliveryDisplay(delivery);

  useEffect(() => {
    let active = true;
    void geocodeAddress(info.dropoffAddress).then((coords) => {
      if (active && coords) setDestCoords(coords);
    });
    return () => {
      active = false;
    };
  }, [info.dropoffAddress]);

  const handleMarkArrived = async () => {
    if (delivery.status === 'in_transit') {
      onArrivedAtCustomer();
      return;
    }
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
      <HeaderBar
        title="In Transit"
        onBack={onBack}
        rightText={route ? formatEtaLabel(route.durationMinutes) : 'ETA --'}
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        <DeliveryMapView
          badgeText="EN ROUTE TO CUSTOMER"
          title={info.customerName}
          subtitle={info.dropoffAddress}
          origin={origin}
          destination={destCoords || DEFAULT_LAGOS_HUB}
          height={330}
          navigationMode
          onRouteLoaded={setRoute}
        />

        <SurfaceCard label="LIVE ROUTE STEPS">
          <Text style={styles.placeTitle}>
            {route?.steps?.[0]?.instruction || `Follow Mapbox route to ${info.customerName}`}
          </Text>
          <Text style={styles.mutedText}>
            {route ? `${formatDistanceLabel(route.distanceKm)} • ${formatEtaLabel(route.durationMinutes)}` : info.dropoffAddress}
          </Text>
        </SurfaceCard>

        <SurfaceCard label="CUSTOMER CONTACT">
          <Text style={styles.placeTitle}>{info.customerName}</Text>
          <Text style={styles.phoneText}>
            {info.customerPhone || 'Phone available on arrival'}
          </Text>
        </SurfaceCard>
      </ScrollView>

      <View style={styles.footerCol}>
        <ActionButton
          title="Arrived at Customer"
          onPress={handleMarkArrived}
          loading={loading}
        />
        <ActionButton title="Report Delivery Issue" variant="ghost" onPress={onReportIssue} />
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
        <SurfaceCard style={styles.centerCard}>
          <Ionicons name="home" size={36} color={THEME.colors.obsidian} />
          <Text style={styles.statusHeroTitle}>Arrived at {info.customerName}</Text>
          <Text style={styles.statusHeroSub}>{info.dropoffAddress}</Text>
        </SurfaceCard>

        <SurfaceCard label="HANDOVER INSTRUCTIONS">
          <Text style={styles.mutedText}>
            Meet the customer and ask for their 4-digit delivery PIN to complete this order.
          </Text>
        </SurfaceCard>
      </ScrollView>

      <View style={styles.footerCol}>
        <ActionButton title="Enter Customer PIN" onPress={onEnterPin} />
        <ActionButton
          title="Customer Unreachable / Issue"
          variant="ghost"
          onPress={onReportIssue}
        />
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
  const [podPhoto, setPodPhoto] = useState<PickedImage | null>(null);
  const [loading, setLoading] = useState(false);
  const info = getDeliveryDisplay(delivery);

  const handleCapturePod = async () => {
    try {
      const picked = await pickRiderImage('camera');
      if (picked) setPodPhoto(picked);
    } catch (e: unknown) {
      Alert.alert('Camera Error', e instanceof Error ? e.message : 'Unable to open camera');
    }
  };

  const handleComplete = async () => {
    const cleanPin = pin.trim();
    if (!isValidDeliveryPin(cleanPin)) {
      Alert.alert('Invalid PIN', 'Please enter the 4-digit delivery PIN from the customer.');
      return;
    }
    setLoading(true);
    try {
      let podPath: string | undefined;
      if (podPhoto) {
        podPath = await uploadImageToSupabase({
          authToken: token,
          purpose: 'pod',
          docType: `pod-${delivery.id}`,
          uri: podPhoto.uri,
          contentType: podPhoto.contentType,
        });
      }
      const res = podPath
        ? await riderApi.completeDelivery(token, delivery.id, cleanPin, podPath)
        : await riderApi.completeDelivery(token, delivery.id, cleanPin);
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
        <SurfaceCard label="CUSTOMER VERIFICATION">
          <Text style={styles.placeTitle}>Enter 4-Digit PIN</Text>
          <Text style={styles.mutedText}>
            Ask {info.customerName} for the PIN shown on their Shoply order screen.
          </Text>
          <TextInput
            style={styles.pinInput}
            value={pin}
            onChangeText={(value) => setPin(sanitizeDeliveryPin(value))}
            keyboardType="number-pad"
            maxLength={4}
            placeholder="• • • •"
            placeholderTextColor={THEME.colors.muted}
          />
        </SurfaceCard>

        <SurfaceCard label="PROOF OF DELIVERY (OPTIONAL)" active={Boolean(podPhoto)}>
          <Text style={styles.mutedText}>
            {podPhoto
              ? 'Photo captured and ready to upload to Supabase Storage.'
              : 'Capture a handover photo for delivery verification.'}
          </Text>
          <View style={styles.podBtnWrap}>
            <ActionButton
              title={podPhoto ? 'Retake Handover Photo' : 'Take Handover Photo'}
              variant="secondary"
              onPress={() => void handleCapturePod()}
            />
          </View>
        </SurfaceCard>
      </ScrollView>

      <View style={styles.footerCol}>
        <ActionButton title="Complete Delivery" onPress={handleComplete} loading={loading} />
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
    <StateResultView
      variant="success"
      icon="checkmark"
      title="Delivery Completed!"
      subtitle={`Order #${info.orderNumber} has been handed over to ${info.customerName}.`}
      extra={<SummaryHero label="Earned" value={formatNaira(info.payout)} />}
      primaryLabel="Back to Home"
      onPrimary={onDone}
    />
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
        <SurfaceCard label="SELECT REASON">
          {reasons.map((r) => (
            <SurfaceCard
              key={r}
              active={selectedReason === r}
              onPress={() => setSelectedReason(r)}
              style={styles.reasonCard}
            >
              <Text style={styles.reasonText}>{r}</Text>
            </SurfaceCard>
          ))}
        </SurfaceCard>

        <SurfaceCard label="ADDITIONAL NOTES">
          <TextInput
            style={styles.textArea}
            value={notes}
            onChangeText={setNotes}
            multiline
            placeholder="Describe what happened..."
            placeholderTextColor={THEME.colors.muted}
          />
        </SurfaceCard>
      </ScrollView>

      <View style={styles.footerCol}>
        <ActionButton
          title="Submit Issue Report"
          variant="danger"
          onPress={handleSubmit}
          loading={loading}
        />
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
    <StateResultView
      variant="warning"
      icon="alert"
      title="Issue Reported"
      subtitle={`Support has been notified about Order #${info.orderNumber}. Please wait for dispatch guidance.`}
      primaryLabel="Return to Dashboard"
      onPrimary={onDone}
    />
  );
}

// 11. ReturnToHubScreen
export function ReturnToHubScreen({
  delivery,
  token,
  onUpdated,
  onBack,
  onReturned,
}: {
  delivery: DeliveryAssignment;
  token: string;
  onUpdated: (d: DeliveryAssignment) => void;
  onBack: () => void;
  onReturned: () => void;
}) {
  const info = getDeliveryDisplay(delivery);
  const [returnPin, setReturnPin] = useState('');
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    const pin = returnPin.trim();
    if (!/^\d{4}$/.test(pin)) {
      Alert.alert('Invalid PIN', 'Enter the 4-digit Hub Return PIN from dispatch staff.');
      return;
    }
    setLoading(true);
    try {
      const res = await riderApi.confirmHubReturn(token, delivery.id, pin);
      onUpdated(res.delivery);
      onReturned();
    } catch (e) {
      Alert.alert(
        'Handover Failed',
        e instanceof Error ? e.message : 'Unable to confirm return at hub.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="Return to Hub" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <SurfaceCard label="RETURN DESTINATION">
          <Text style={styles.placeTitle}>{info.pickupName}</Text>
          <Text style={styles.placeAddr}>{info.pickupAddress}</Text>
          <Text style={[styles.mutedText, { marginTop: 8 }]}>
            Bring Order #{info.orderNumber} back safely to the dispatch hub. Ask hub staff for the 4-digit Hub Return PIN upon physical handover.
          </Text>
        </SurfaceCard>

        <SurfaceCard label="HUB RETURN VERIFICATION PIN">
          <TextInput
            style={styles.pinInput}
            value={returnPin}
            onChangeText={(v) => setReturnPin(v.replace(/\D/g, '').slice(0, 4))}
            keyboardType="number-pad"
            maxLength={4}
            placeholder="0000"
            placeholderTextColor={THEME.colors.muted}
          />
        </SurfaceCard>
      </ScrollView>

      <View style={styles.footerCol}>
        <ActionButton
          title="Confirm Dropped Off at Hub"
          onPress={handleConfirm}
          loading={loading}
          disabled={loading || returnPin.trim().length !== 4}
        />
      </View>
    </SafeAreaView>
  );
}

// 12. HubReturnConfirmedScreen
export function HubReturnConfirmedScreen({
  delivery,
  onDone,
}: {
  delivery: DeliveryAssignment;
  onDone: () => void;
}) {
  const info = getDeliveryDisplay(delivery);
  return (
    <StateResultView
      variant="success"
      icon="checkmark-circle"
      title="Package Returned to Hub"
      subtitle={`Order #${info.orderNumber} handover at ${info.pickupName} has been confirmed.`}
      primaryLabel="Return to Dashboard"
      onPrimary={onDone}
    />
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.colors.bg },
  scroll: { padding: THEME.spacing.lg, gap: THEME.spacing.md },
  centerCard: { alignItems: 'center', paddingVertical: THEME.spacing.xl, gap: 8 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  placeTitle: { fontSize: 16, fontWeight: '700', color: THEME.colors.obsidian, marginBottom: 2 },
  placeAddr: { fontSize: 14, color: THEME.colors.textSecondary, lineHeight: 20 },
  phoneText: { fontSize: 13, fontWeight: '600', color: THEME.colors.obsidian, marginTop: 6 },
  mutedText: { fontSize: 13, color: THEME.colors.muted, lineHeight: 19 },
  mapPlaceholder: {
    backgroundColor: THEME.colors.obsidian,
    borderRadius: THEME.radius.lg,
    padding: 24,
    minHeight: 190,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapBadge: {
    backgroundColor: THEME.colors.lime,
    color: THEME.colors.obsidian,
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: THEME.radius.pill,
    marginBottom: 12,
  },
  mapTitle: { color: AppColors.white, fontSize: 18, fontWeight: '800', textAlign: 'center' },
  mapSub: { color: THEME.colors.lightText, fontSize: 13, textAlign: 'center', marginTop: 4 },
  statusHeroTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: THEME.colors.obsidian,
    textAlign: 'center',
  },
  statusHeroSub: {
    fontSize: 13,
    color: THEME.colors.muted,
    textAlign: 'center',
    marginTop: 4,
  },
  checkItem: { fontSize: 14, color: THEME.colors.obsidian, marginVertical: 3 },
  pinInput: {
    marginTop: 14,
    backgroundColor: THEME.colors.bg,
    borderRadius: THEME.radius.md,
    paddingVertical: 14,
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: 10,
    textAlign: 'center',
    color: THEME.colors.obsidian,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  reasonCard: { marginTop: 8, padding: 12, borderRadius: THEME.radius.sm },
  reasonText: { fontSize: 14, fontWeight: '600', color: THEME.colors.obsidian },
  textArea: {
    backgroundColor: THEME.colors.bg,
    borderRadius: THEME.radius.md,
    padding: 12,
    minHeight: 90,
    textAlignVertical: 'top',
    color: THEME.colors.obsidian,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    padding: THEME.spacing.lg,
    backgroundColor: THEME.colors.card,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.border,
  },
  footerCol: {
    gap: 8,
    padding: THEME.spacing.lg,
    backgroundColor: THEME.colors.card,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.border,
  },
  flex1: { flex: 1 },
  flex2: { flex: 2 },
  podBtnWrap: { marginTop: 12 },
});
