import React, { useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { HomeScreen } from '../../features/home/HomeScreen';
import {
  IncomingOfferModal,
  OfflineQueueBanner,
} from '../../shared/components';
import { parseUtcTimestamp } from '../../shared/components/IncomingOfferModal';
import { useRiderStore } from '../../store/useRiderStore';

export default function HomeTabRoute() {
  const router = useRouter();
  const token = useRiderStore((s) => s.token);
  const user = useRiderStore((s) => s.user);
  const profile = useRiderStore((s) => s.profile);
  const deliveries = useRiderStore((s) => s.deliveries);
  const queuedActions = useRiderStore((s) => s.queuedActions);
  const toggleOnline = useRiderStore((s) => s.toggleOnline);
  const upsertDelivery = useRiderStore((s) => s.upsertDelivery);
  const syncDeliveries = useRiderStore((s) => s.syncDeliveries);
  const flushOfflineActions = useRiderStore((s) => s.flushOfflineActions);

  const [dismissedOfferIds, setDismissedOfferIds] = useState<string[]>([]);
  const [togglingAvailability, setTogglingAvailability] = useState(false);

  const pendingOffer =
    profile?.isOnline && profile?.verificationStatus === 'approved'
      ? deliveries.find((d) => {
          if (d.status !== 'assigned' || dismissedOfferIds.includes(d.id)) return false;
          const expiresMs = parseUtcTimestamp(d.expiresAt);
          if (expiresMs !== null && expiresMs <= Date.now()) return false;
          return true;
        }) || null
      : null;

  const runToggle = async (next: boolean) => {
    if (togglingAvailability) return;
    setTogglingAvailability(true);
    try {
      await toggleOnline(next);
      if (next) {
        void syncDeliveries();
      }
    } catch (err) {
      Alert.alert('Cannot Change Status', err instanceof Error ? err.message : 'Failed');
    } finally {
      setTogglingAvailability(false);
    }
  };

  const handleToggle = async (next: boolean) => {
    if (togglingAvailability) return;
    if (next && !profile?.isOnline) {
      Alert.alert(
        'Location Sharing Notice',
        'Going online shares your GPS coordinates with Shoply dispatch so nearby orders can be assigned and customers can track active deliveries.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Go Online',
            onPress: () => {
              void runToggle(true);
            },
          },
        ]
      );
      return;
    }
    await runToggle(next);
  };

  return (
    <>
      <OfflineQueueBanner
        queuedCount={queuedActions.length}
        onSync={flushOfflineActions}
      />
      <HomeScreen
        user={user}
        profile={profile}
        deliveries={deliveries}
        togglingAvailability={togglingAvailability}
        onToggleOnline={(next) => void handleToggle(next)}
        onSelectDelivery={(d) => router.push(`/delivery/${d.id}`)}
        onOpenDeliveries={() => router.push('/(tabs)/deliveries')}
      />
      <IncomingOfferModal
        delivery={pendingOffer}
        token={token}
        onAccepted={(updated) => {
          upsertDelivery(updated);
          void syncDeliveries();
          router.push(`/delivery/${updated.id}`);
        }}
        onDeclined={(updated) => {
          upsertDelivery(updated);
          void syncDeliveries();
        }}
        onStale={() => {
          void syncDeliveries();
        }}
        onDismiss={() => {
          if (pendingOffer) {
            setDismissedOfferIds((prev) => [...prev, pendingOffer.id]);
          }
        }}
      />
    </>
  );
}
