import { useEffect, useRef } from 'react';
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
 * 1) Push notification registration (once per token) + foreground receipt & tap listeners
 * 2) Silent foreground polling every 5 seconds
 * 3) Full refresh whenever the app resumes to the foreground
 */
export function useRiderRealtimeSync({
  token,
  refreshData,
  syncDeliveries,
  onOpenDelivery,
}: UseRiderRealtimeSyncParams): void {
  const refreshRef = useRef(refreshData);
  const syncRef = useRef(syncDeliveries);
  const openDeliveryRef = useRef(onOpenDelivery);

  useEffect(() => {
    refreshRef.current = refreshData;
    syncRef.current = syncDeliveries;
    openDeliveryRef.current = onOpenDelivery;
  }, [refreshData, syncDeliveries, onOpenDelivery]);

  // Register device push token strictly once per authenticated session token
  useEffect(() => {
    if (!token) return;
    void registerRiderPushNotifications(token);
  }, [token]);

  // Foreground notification receipt + tap deep-link listeners
  useEffect(() => {
    if (!token) return;

    const receivedSub = Notifications.addNotificationReceivedListener(() => {
      void syncRef.current();
    });

    const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
      void refreshRef.current();
      const deliveryId = extractDeliveryIdFromNotification(response);
      if (deliveryId) {
        openDeliveryRef.current(deliveryId);
      }
    });

    return () => {
      receivedSub.remove();
      responseSub.remove();
    };
  }, [token]);

  // Real-time foreground polling + instant refresh on app resume
  useEffect(() => {
    if (!token) return;

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void refreshRef.current();
      }
    });

    const interval = setInterval(() => {
      if (AppState.currentState === 'active') {
        void syncRef.current();
      }
    }, REALTIME_POLL_MS);

    return () => {
      appStateSub.remove();
      clearInterval(interval);
    };
  }, [token]);
}
