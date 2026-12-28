import React, { useEffect } from 'react';
import { AppState } from 'react-native';
import * as Notifications from 'expo-notifications';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ErrorBoundary } from '../shared/components/ErrorBoundary';
import {
  startAdaptiveLocationTracking,
  stopLocationTracking,
} from '../services/locationTracker';
import {
  extractDeliveryIdFromNotification,
  registerRiderPushNotifications,
} from '../services/pushNotifications';
import { initSentry } from '../services/sentry';
import { useRiderStore } from '../store/useRiderStore';

initSentry();

const REALTIME_POLL_MS = 5000;

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();

  const hydrated = useRiderStore((s) => s.hydrated);
  const token = useRiderStore((s) => s.token);
  const profile = useRiderStore((s) => s.profile);
  const deliveries = useRiderStore((s) => s.deliveries);
  const bootstrapSession = useRiderStore((s) => s.bootstrapSession);
  const refreshData = useRiderStore((s) => s.refreshData);
  const syncDeliveries = useRiderStore((s) => s.syncDeliveries);
  const setRiderCoords = useRiderStore((s) => s.setRiderCoords);

  const hasActiveDelivery = deliveries.some(
    (d) => d.status === 'accepted' || d.status === 'picked_up' || d.status === 'in_transit'
  );

  useEffect(() => {
    void bootstrapSession();
  }, [bootstrapSession]);

  // Register push notifications & listen for both foreground delivery and tap deep links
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
        router.push(`/delivery/${deliveryId}`);
      }
    });
    return () => {
      receivedSub.remove();
      responseSub.remove();
    };
  }, [token, router, syncDeliveries, refreshData]);

  // Real-time foreground polling + instant refresh on app resume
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

  // Adaptive GPS tracking while online or actively delivering
  useEffect(() => {
    const shouldTrack = Boolean(
      token &&
        profile?.verificationStatus === 'approved' &&
        (profile?.isOnline || hasActiveDelivery)
    );

    if (!shouldTrack || !token) {
      void stopLocationTracking();
      return;
    }

    void startAdaptiveLocationTracking({
      token,
      hasActiveDelivery,
      onCoords: setRiderCoords,
    });

    return () => {
      void stopLocationTracking();
    };
  }, [token, profile?.verificationStatus, profile?.isOnline, hasActiveDelivery, setRiderCoords]);

  // Boot-gate routing
  useEffect(() => {
    if (!hydrated) return;

    const segs = segments as string[];
    const inAuthGroup = segs[0] === '(auth)';
    const authLeaf = segs[1];

    if (!token) {
      if (!inAuthGroup || authLeaf === 'verification-pending' || authLeaf === 'restricted') {
        router.replace('/(auth)/welcome');
      }
      return;
    }

    const status = profile?.verificationStatus;
    if (status === 'suspended') {
      if (authLeaf !== 'restricted') {
        router.replace('/(auth)/restricted');
      }
      return;
    }

    if (status === 'pending' || status === 'rejected') {
      if ((inAuthGroup || segs.length === 0) && authLeaf !== 'verification-pending') {
        router.replace('/(auth)/verification-pending');
      }
      return;
    }

    if (inAuthGroup || segs.length === 0) {
      router.replace('/(tabs)');
    }
  }, [hydrated, token, profile?.verificationStatus, segments, router]);

  return (
    <ErrorBoundary>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }} />
    </ErrorBoundary>
  );
}
