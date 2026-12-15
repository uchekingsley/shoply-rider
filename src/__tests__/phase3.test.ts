jest.mock('@rnmapbox/maps', () => ({
  __esModule: true,
  UserTrackingMode: { FollowWithCourse: 'course', Follow: 'normal' },
  default: { setAccessToken: jest.fn() },
}));

jest.mock('expo-location', () => ({
  Accuracy: { High: 5, Balanced: 3 },
  requestForegroundPermissionsAsync: jest.fn().mockResolvedValue({ granted: true }),
  getBackgroundPermissionsAsync: jest.fn().mockResolvedValue({ granted: false }),
  watchPositionAsync: jest.fn().mockResolvedValue({ remove: jest.fn() }),
  hasStartedLocationUpdatesAsync: jest.fn().mockResolvedValue(false),
  stopLocationUpdatesAsync: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('expo-task-manager', () => ({
  defineTask: jest.fn(),
}));

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  getPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  requestPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  getExpoPushTokenAsync: jest.fn().mockResolvedValue({ data: 'ExponentPushToken[abc]' }),
  AndroidImportance: { MAX: 5 },
}));

import {
  fetchMapboxRoute,
  formatDistanceLabel,
  formatEtaLabel,
  geocodeAddress,
} from '../services/mapbox';
import { getTrackingConfig } from '../services/locationTracker';
import { extractDeliveryIdFromNotification } from '../services/pushNotifications';

describe('Phase 3: Mapbox, Adaptive GPS & Push helpers', () => {
  const originalFetch = globalThis.fetch;
  const originalToken = process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN = originalToken;
    jest.restoreAllMocks();
  });

  it('parses Mapbox Directions route and formats distance/ETA', async () => {
    process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN = 'pk.test_token';
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        routes: [
          {
            distance: 2450,
            duration: 540,
            geometry: {
              coordinates: [
                [3.47, 6.44],
                [3.48, 6.45],
              ],
            },
          },
        ],
      }),
    } as Response);

    const route = await fetchMapboxRoute([3.47, 6.44], [3.48, 6.45]);
    expect(route).toEqual({
      coordinates: [
        [3.47, 6.44],
        [3.48, 6.45],
      ],
      distanceKm: 2.5,
      durationMinutes: 9,
    });
    expect(formatDistanceLabel(0.75)).toBe('750 m');
    expect(formatDistanceLabel(route?.distanceKm)).toBe('2.5 km');
    expect(formatEtaLabel(route?.durationMinutes)).toBe('ETA 9m');
  });

  it('parses Mapbox turn-by-turn steps for in-app navigation', async () => {
    process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN = 'pk.test_token';
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        routes: [
          {
            distance: 1800,
            duration: 360,
            geometry: { coordinates: [[3.47, 6.44], [3.48, 6.45]] },
            legs: [
              {
                steps: [
                  {
                    distance: 350,
                    duration: 45,
                    name: 'Admiralty Way',
                    maneuver: { instruction: 'Turn right onto Admiralty Way' },
                  },
                ],
              },
            ],
          },
        ],
      }),
    } as Response);

    const route = await fetchMapboxRoute([3.47, 6.44], [3.48, 6.45]);
    expect(route?.steps?.[0]).toEqual({
      instruction: 'Turn right onto Admiralty Way',
      distanceMeters: 350,
      durationSeconds: 45,
      streetName: 'Admiralty Way',
    });
  });

  it('returns null from Mapbox helpers when token is missing', async () => {
    process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN = '';
    expect(await fetchMapboxRoute([3.47, 6.44], [3.48, 6.45])).toBeNull();
    expect(await geocodeAddress('Lekki Phase 1, Lagos')).toBeNull();
  });

  it('geocodes Nigerian address via Mapbox', async () => {
    process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN = 'pk.test_token';
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        features: [{ center: [3.3792, 6.5244] }],
      }),
    } as Response);

    const coords = await geocodeAddress('Allen Avenue, Ikeja');
    expect(coords).toEqual([3.3792, 6.5244]);
  });

  it('uses higher frequency GPS tracking during active delivery', () => {
    const active = getTrackingConfig(true);
    const idle = getTrackingConfig(false);
    expect(active.timeInterval).toBeLessThan(idle.timeInterval);
    expect(active.distanceInterval).toBeLessThan(idle.distanceInterval);
  });

  it('extracts deliveryId from push notification response safely', () => {
    const mockResponse = {
      notification: {
        request: {
          content: {
            data: { type: 'delivery_assigned', deliveryId: 'del-99' },
          },
        },
      },
    } as never;
    expect(extractDeliveryIdFromNotification(mockResponse)).toBe('del-99');
    expect(extractDeliveryIdFromNotification(null)).toBeNull();
  });
});
