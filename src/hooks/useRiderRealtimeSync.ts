import { useEffect } from 'react';
import { AppState } from 'react-native';
import * as Notifications from 'expo-notifications';
import {
  extractDeliveryIdFromNotification,
  registerRiderPushNotifications,
} from '../services/pushNotifications';

const REALTIME_POLL_MS = 5000;

interface UseRiderRealtimeSyncParams {
  token: string | null;
  refreshData: () => Promise<void>;
  syncDeliveries: () => Promise<void>;
  onOpenDelivery: (deliveryId: string) => void;
}

/**
 * Keeps rider deliveries, approvals, and notifications synced in real time via:
 * 1) Push notification registration + foreground receipt listener + tap deep link
 * 2) Silent foreground polling every 5 seconds
 * 3) Full refresh whenever the app resumes to the foreground
 */
export function useRiderRealtimeSync({
  token,
  refreshData,
  syncDeliveries,
  onOpenDelivery,
}: UseRiderRealtimeSyncParams): void {
  useEffect(() => {
    if (!token) return;
    void registerRiderPushNotifications(token);

    const receivedSub = Notifications.addNotificationReceivedListener(() => {
      void syncDeliveries();
    });

    const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
      void refreshData();
      const deliveryId = extractDeliveryIdFromNotification(response);
      if (deliveryId) {
        onOpenDelivery(deliveryId);
      }
    });

    return () => {
      receivedSub.remove();
      responseSub.remove();
    };
  }, [token, syncDeliveries, refreshData, onOpenDelivery]);

  useEffect(() => {
    if (!token) return;

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void refreshData();
      }
    });

    const interval = setInterval(() => {
      if (AppState.currentState === 'active') {
        void syncDeliveries();
      }
    }, REALTIME_POLL_MS);

    return () => {
      appStateSub.remove();
      clearInterval(interval);
    };
  }, [token, syncDeliveries, refreshData]);
}
