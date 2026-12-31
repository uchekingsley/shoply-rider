import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { riderApi } from './api';
import { getSecureItem } from '../shared/storage/secureStorage';
import { AppColors } from '../shared/theme';

export const RIDER_BG_LOCATION_TASK = 'SHOPLY_RIDER_BG_LOCATION';
const TOKEN_KEY = 'shoply_rider_jwt';

let foregroundSubscription: Location.LocationSubscription | null = null;
let lastSentAt = 0;

export function getTrackingConfig(hasActiveDelivery: boolean) {
  return hasActiveDelivery
    ? { timeInterval: 15000, distanceInterval: 30, minSendMs: 12000 }
    : { timeInterval: 60000, distanceInterval: 100, minSendMs: 45000 };
}

TaskManager.defineTask(RIDER_BG_LOCATION_TASK, async ({ data, error }) => {
  if (error || !data) return;
  const payload = data as { locations?: Location.LocationObject[] };
  const latest = payload.locations?.[payload.locations.length - 1];
  if (!latest) return;

  const token = await getSecureItem(TOKEN_KEY);
  if (!token) return;

  try {
    await riderApi.updateLocation(token, latest.coords.latitude, latest.coords.longitude);
  } catch {
    // Next tick will retry
  }
});

export async function startAdaptiveLocationTracking({
  token,
  hasActiveDelivery,
  onCoords,
}: {
  token: string;
  hasActiveDelivery: boolean;
  onCoords?: (coords: { lat: number; lng: number }) => void;
}): Promise<boolean> {
  const fg = await Location.requestForegroundPermissionsAsync();
  if (!fg.granted) {
    return false;
  }

  await stopLocationTracking();

  const cfg = getTrackingConfig(hasActiveDelivery);
  foregroundSubscription = await Location.watchPositionAsync(
    {
      accuracy: hasActiveDelivery ? Location.Accuracy.High : Location.Accuracy.Balanced,
      timeInterval: cfg.timeInterval,
      distanceInterval: cfg.distanceInterval,
    },
    async (loc) => {
      const lat = loc.coords.latitude;
      const lng = loc.coords.longitude;
      onCoords?.({ lat, lng });

      const now = Date.now();
      if (now - lastSentAt < cfg.minSendMs) return;
      lastSentAt = now;

      try {
        await riderApi.updateLocation(token, lat, lng);
      } catch {
        // Ignore transient offline drop
      }
    }
  );

  // Start background updates only if already permitted or user grants Always
  try {
    const bg = await Location.getBackgroundPermissionsAsync();
    if (bg.granted) {
      const started = await Location.hasStartedLocationUpdatesAsync(RIDER_BG_LOCATION_TASK);
      if (!started) {
        await Location.startLocationUpdatesAsync(RIDER_BG_LOCATION_TASK, {
          accuracy: Location.Accuracy.Balanced,
          timeInterval: cfg.timeInterval,
          distanceInterval: cfg.distanceInterval,
          foregroundService: {
            notificationTitle: 'Shoply Rider Online',
            notificationBody: 'Sharing live delivery location while on shift.',
            notificationColor: AppColors.lime,
          },
        });
      }
    }
  } catch {
    // Background task optional in simulator/web
  }

  return true;
}

export async function stopLocationTracking(): Promise<void> {
  if (foregroundSubscription) {
    foregroundSubscription.remove();
    foregroundSubscription = null;
  }
  try {
    const running = await Location.hasStartedLocationUpdatesAsync(RIDER_BG_LOCATION_TASK);
    if (running) {
      await Location.stopLocationUpdatesAsync(RIDER_BG_LOCATION_TASK);
    }
  } catch {
    // Ignore when not supported
  }
}

