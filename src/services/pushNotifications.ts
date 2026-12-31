import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { riderApi } from './api';
import { AppColors } from '../shared/theme';

export const DELIVERY_NOTIFICATION_CHANNEL = 'deliveries';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export function extractDeliveryIdFromNotification(
  response: Notifications.NotificationResponse | null | undefined
): string | null {
  const data = response?.notification?.request?.content?.data as
    | Record<string, unknown>
    | undefined;
  if (!data) return null;
  return typeof data.deliveryId === 'string' && data.deliveryId ? data.deliveryId : null;
}

export async function registerRiderPushNotifications(authToken: string): Promise<string | null> {
  if (Platform.OS === 'web') return null;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(DELIVERY_NOTIFICATION_CHANNEL, {
      name: 'Delivery Assignments',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: AppColors.lime,
      sound: 'default',
    });
  }

  const perms = await Notifications.getPermissionsAsync();
  let finalStatus = perms.status;
  if (finalStatus !== 'granted') {
    const req = await Notifications.requestPermissionsAsync();
    finalStatus = req.status;
  }
  if (finalStatus !== 'granted') {
    return null;
  }

  try {
    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId || Constants.easConfig?.projectId;
    const tokenRes = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );
    const expoPushToken = tokenRes.data;
    if (expoPushToken) {
      await riderApi.registerDeviceToken(authToken, expoPushToken);
      return expoPushToken;
    }
  } catch {
    // Simulator / unlinked EAS projectId gracefully returns null
  }
  return null;
}

