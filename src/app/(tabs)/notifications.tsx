import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import {
  NotificationDetailsScreen,
  NotificationsScreen,
} from '../../features/notifications/NotificationsScreen';
import { useRiderStore } from '../../store/useRiderStore';
import type { DeliveryAssignment } from '../../types/rider';

export default function NotificationsTabRoute() {
  const router = useRouter();
  const deliveries = useRiderStore((s) => s.deliveries);
  const [selected, setSelected] = useState<DeliveryAssignment | null>(null);

  if (selected) {
    return (
      <NotificationDetailsScreen
        delivery={selected}
        onBack={() => setSelected(null)}
        onOpenDelivery={() => {
          const id = selected.id;
          setSelected(null);
          router.push(`/delivery/${id}`);
        }}
      />
    );
  }

  return (
    <NotificationsScreen
      deliveries={deliveries}
      onSelectDelivery={setSelected}
    />
  );
}
