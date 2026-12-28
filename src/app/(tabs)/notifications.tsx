import React, { useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import {
  NotificationDetailsScreen,
  NotificationsScreen,
} from '../../features/notifications/NotificationsScreen';
import { useRiderStore } from '../../store/useRiderStore';
import type { DeliveryAssignment } from '../../types/rider';

export default function NotificationsTabRoute() {
  const router = useRouter();
  const notifications = useRiderStore((s) => s.notifications);
  const unreadCount = useRiderStore((s) => s.unreadCount);
  const markNotificationRead = useRiderStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useRiderStore((s) => s.markAllNotificationsRead);
  const [selected, setSelected] = useState<DeliveryAssignment | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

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
      notifications={notifications}
      unreadCount={unreadCount}
      markingAll={markingAll}
      onMarkRead={(id) => {
        void markNotificationRead(id).catch((err) => {
          Alert.alert(
            'Error',
            err instanceof Error ? err.message : 'Unable to mark notification as read.'
          );
        });
      }}
      onMarkAllRead={() => {
        if (markingAll) return;
        setMarkingAll(true);
        void markAllNotificationsRead()
          .catch((err) => {
            Alert.alert(
              'Error',
              err instanceof Error ? err.message : 'Unable to mark notifications as read.'
            );
          })
          .finally(() => {
            setMarkingAll(false);
          });
      }}
    />
  );
}
