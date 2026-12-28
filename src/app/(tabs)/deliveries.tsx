import React, { useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { DeliveriesScreen } from '../../features/deliveries/DeliveriesScreen';
import { useRiderStore } from '../../store/useRiderStore';

export default function DeliveriesTabRoute() {
  const router = useRouter();
  const profile = useRiderStore((s) => s.profile);
  const deliveries = useRiderStore((s) => s.deliveries);
  const refreshing = useRiderStore((s) => s.refreshing);
  const refreshData = useRiderStore((s) => s.refreshData);
  const toggleOnline = useRiderStore((s) => s.toggleOnline);
  const [togglingAvailability, setTogglingAvailability] = useState(false);

  const handleToggle = async (next: boolean) => {
    if (togglingAvailability) return;
    setTogglingAvailability(true);
    try {
      await toggleOnline(next);
    } catch (err) {
      Alert.alert('Cannot Change Status', err instanceof Error ? err.message : 'Failed');
    } finally {
      setTogglingAvailability(false);
    }
  };

  return (
    <DeliveriesScreen
      profile={profile}
      deliveries={deliveries}
      refreshing={refreshing}
      togglingAvailability={togglingAvailability}
      onRefresh={() => void refreshData()}
      onToggleOnline={(next) => void handleToggle(next)}
      onSelectDelivery={(d) => router.push(`/delivery/${d.id}`)}
    />
  );
}

