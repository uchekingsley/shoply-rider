import AsyncStorage from '@react-native-async-storage/async-storage';

const QUEUE_KEY = 'shoply_rider_offline_queue_v1';

export type OfflineAction =
  | {
      id: string;
      kind: 'update_status';
      deliveryId: string;
      status: 'picked_up' | 'in_transit';
      createdAt: string;
    }
  | {
      id: string;
      kind: 'complete_delivery';
      deliveryId: string;
      pin: string;
      podPhotoPath?: string;
      createdAt: string;
    };

export async function getOfflineQueue(): Promise<OfflineAction[]> {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function enqueueOfflineAction(
  action: Omit<OfflineAction, 'id' | 'createdAt'>
): Promise<OfflineAction[]> {
  const existing = await getOfflineQueue();
  const entry = {
    ...action,
    id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  } as OfflineAction;
  const next = [...existing, entry];
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(next));
  return next;
}

export async function setOfflineQueue(items: OfflineAction[]): Promise<void> {
  if (items.length === 0) {
    await AsyncStorage.removeItem(QUEUE_KEY);
    return;
  }
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(items));
}

