import React, { useEffect, useState } from 'react';
import { Alert, Modal, StyleSheet, Text, View } from 'react-native';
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
  onStale?: () => void;
}

export function parseUtcTimestamp(value?: string | null): number | null {
  if (!value) return null;
  const trimmed = value.trim();
  // Treat naive ISO strings from backend as UTC so UTC+1 (Nigeria) doesn't shift expiry by 1 hour
  const hasTz = /[zZ]|[+-]\d{2}:\d{2}$/.test(trimmed);
  const normalized = hasTz ? trimmed : `${trimmed}Z`;
  const ms = new Date(normalized).getTime();
  return Number.isFinite(ms) ? ms : null;
}

function computeRemainingSeconds(expiresAt?: string | null): number {
  const target = parseUtcTimestamp(expiresAt);
  if (target === null) return 45;
  return Math.max(0, Math.ceil((target - Date.now()) / 1000));
}

export function IncomingOfferModal({
  delivery,
  token,
  onAccepted,
  onDeclined,
  onDismiss,
  onStale,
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
    if (loading) return;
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
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : `Unable to ${kind} delivery offer. Please try again.`;
      const isStale = /expired|state|not found/i.test(message);
      Alert.alert(kind === 'accept' ? 'Cannot Accept Order' : 'Cannot Decline Order', message);
      if (isStale) {
        onDismiss();
        onStale?.();
      }
    } finally {
      setLoading(false);
    }
  };

  const isExpired = Boolean(delivery.expiresAt) && secondsLeft <= 0;

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onDismiss}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.topRow}>
            <Text style={styles.badge}>
              {isExpired ? 'OFFER EXPIRED' : 'NEW DISPATCH OFFER'}
            </Text>
            <Text style={styles.timer}>{secondsLeft}s</Text>
          </View>

          <Text style={styles.payout}>{formatNaira(info.payout)}</Text>
          <Text style={styles.orderMeta}>
            Order #{info.orderNumber} • {info.itemsCount} item(s)
          </Text>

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
              title={isExpired ? 'Expired' : 'Accept Offer'}
              style={styles.flex2}
              onPress={() => void handleAction('accept')}
              loading={loading}
              disabled={loading || isExpired}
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
