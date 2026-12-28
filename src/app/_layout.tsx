import React, { useEffect } from 'react';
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

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();

  const hydrated = useRiderStore((s) => s.hydrated);
  const token = useRiderStore((s) => s.token);
  const profile = useRiderStore((s) => s.profile);
  const deliveries = useRiderStore((s) => s.deliveries);
  const bootstrapSession = useRiderStore((s) => s.bootstrapSession);
  const setRiderCoords = useRiderStore((s) => s.setRiderCoords);

  const hasActiveDelivery = deliveries.some(
    (d) => d.status === 'accepted' || d.status === 'picked_up' || d.status === 'in_transit'
  );

  useEffect(() => {
    void bootstrapSession();
  }, [bootstrapSession]);

  // Register push notifications & listen for tap deep links into /delivery/[id]
  useEffect(() => {
    if (!token) return;
    void registerRiderPushNotifications(token);

    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const deliveryId = extractDeliveryIdFromNotification(response);
      if (deliveryId) {
        router.push(`/delivery/${deliveryId}`);
      }
    });
    return () => sub.remove();
  }, [token, router]);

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
