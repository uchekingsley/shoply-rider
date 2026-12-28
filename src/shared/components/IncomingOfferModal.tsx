import React, { useEffect, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { formatNaira, riderApi } from '../../services/api';
import { getDeliveryDisplay } from '../../features/deliveries/ActiveDeliveryScreens';
import { ActionButton } from './ActionButton';
import { SurfaceCard } from './SurfaceCard';
import { THEME } from '../theme';
import type { DeliveryAssignment } from '../../types/rider';

interface IncomingOfferModalProps {
  delivery: DeliveryAssignment | null;
  token: string | null;
  onAccepted: (updated: DeliveryAssignment) => void;
  onDeclined: (updated: DeliveryAssignment) => void;
  onDismiss: () => void;
}

function computeRemainingSeconds(expiresAt?: string | null): number {
  if (!expiresAt) return 45;
  const target = new Date(expiresAt).getTime();
  if (!Number.isFinite(target)) return 45;
  return Math.max(0, Math.ceil((target - Date.now()) / 1000));
}

export function IncomingOfferModal({
  delivery,
  token,
  onAccepted,
  onDeclined,
  onDismiss,
}: IncomingOfferModalProps) {
  const [secondsLeft, setSecondsLeft] = useState(() =>
    computeRemainingSeconds(delivery?.expiresAt)
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!delivery) return;
    setSecondsLeft(computeRemainingSeconds(delivery.expiresAt));
    const timer = setInterval(() => {
      if (delivery.expiresAt) {
        const next = computeRemainingSeconds(delivery.expiresAt);
        setSecondsLeft(next);
        if (next <= 0) {
          clearInterval(timer);
        }
      } else {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [delivery?.id, delivery?.expiresAt]);

  if (!delivery || !token) return null;

  const info = getDeliveryDisplay(delivery);

  const handleAction = async (kind: 'accept' | 'reject') => {
    setLoading(true);
    try {
      const res =
        kind === 'accept'
          ? await riderApi.acceptDelivery(token, delivery.id)
          : await riderApi.rejectDelivery(token, delivery.id);
      if (kind === 'accept') {
        onAccepted(res.delivery);
      } else {
        onDeclined(res.delivery);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onDismiss}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.topRow}>
            <Text style={styles.badge}>NEW DISPATCH OFFER</Text>
            <Text style={styles.timer}>{secondsLeft}s</Text>
          </View>

          <Text style={styles.payout}>{formatNaira(info.payout)}</Text>
          <Text style={styles.orderMeta}>Order #{info.orderNumber} • {info.itemsCount} item(s)</Text>

          <SurfaceCard label="PICKUP">
            <Text style={styles.placeTitle}>{info.pickupName}</Text>
            <Text style={styles.placeSub}>{info.pickupAddress}</Text>
          </SurfaceCard>

          <SurfaceCard label="DROP-OFF">
            <Text style={styles.placeTitle}>{info.customerName}</Text>
            <Text style={styles.placeSub}>{info.dropoffAddress}</Text>
          </SurfaceCard>

          <View style={styles.btnRow}>
            <ActionButton
              title="Decline"
              variant="secondary"
              style={styles.flex1}
              onPress={() => void handleAction('reject')}
              disabled={loading}
            />
            <ActionButton
              title="Accept Offer"
              style={styles.flex2}
              onPress={() => void handleAction('accept')}
              loading={loading}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(20, 20, 20, 0.72)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: THEME.colors.bg,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 12,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: {
    backgroundColor: THEME.colors.lime,
    color: THEME.colors.obsidian,
    fontSize: 11,
    fontWeight: '900',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: THEME.radius.pill,
  },
  timer: { fontSize: 16, fontWeight: '900', color: THEME.colors.obsidian },
  payout: { fontSize: 32, fontWeight: '900', color: THEME.colors.obsidian },
  orderMeta: { fontSize: 13, color: THEME.colors.muted, marginBottom: 4 },
  placeTitle: { fontSize: 14, fontWeight: '700', color: THEME.colors.obsidian },
  placeSub: { fontSize: 12, color: THEME.colors.muted, marginTop: 2 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 6 },
  flex1: { flex: 1 },
  flex2: { flex: 2 },
});

