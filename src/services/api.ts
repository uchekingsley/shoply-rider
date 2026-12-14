import type { DeliveryAssignment, RiderProfile, RiderUser } from '../types/rider';

const API_BASE = (
  process.env.EXPO_PUBLIC_API_URL || 'https://shoply-api-7wre.onrender.com/api'
).replace(/\/+$/, '');

export function formatNaira(amount: number): string {
  return `₦${Number(amount || 0).toLocaleString('en-NG')}`;
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const riderApi = {
  async login(
    identifier: string,
    password: string
  ): Promise<{ accessToken: string; user: RiderUser }> {
    const data = await apiFetch<{ accessToken: string; user: RiderUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });
    if (data.user.role !== 'rider') {
      throw new Error('This account is not registered as a Shoply Rider.');
    }
    return data;
  },

  registerRider(payload: {
    firstName: string;
    lastName: string;
    email?: string;
    phoneNumber?: string;
    password: string;
    vehicleType: string;
    plateNumber?: string;
  }) {
    return apiFetch<{
      accessToken: string;
      user: RiderUser;
      riderProfile: RiderProfile;
    }>('/rider/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getMe(token: string) {
    return apiFetch<{ user: RiderUser; riderProfile: RiderProfile }>(
      '/rider/me',
      {},
      token
    );
  },

  toggleAvailability(token: string, isOnline: boolean) {
    return apiFetch<{ riderProfile: RiderProfile }>(
      '/rider/availability',
      { method: 'PATCH', body: JSON.stringify({ isOnline }) },
      token
    );
  },

  listDeliveries(token: string) {
    return apiFetch<{ deliveries: DeliveryAssignment[] }>('/rider/deliveries', {}, token);
  },

  acceptDelivery(token: string, deliveryId: string) {
    return apiFetch<{ delivery: DeliveryAssignment }>(
      `/rider/deliveries/${deliveryId}/accept`,
      { method: 'POST' },
      token
    );
  },

  rejectDelivery(token: string, deliveryId: string) {
    return apiFetch<{ delivery: DeliveryAssignment }>(
      `/rider/deliveries/${deliveryId}/reject`,
      { method: 'POST' },
      token
    );
  },

  updateStatus(token: string, deliveryId: string, status: 'picked_up' | 'in_transit') {
    return apiFetch<{ delivery: DeliveryAssignment }>(
      `/rider/deliveries/${deliveryId}/status`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      token
    );
  },

  completeDelivery(token: string, deliveryId: string, pin: string) {
    return apiFetch<{ delivery: DeliveryAssignment }>(
      `/rider/deliveries/${deliveryId}/complete`,
      { method: 'POST', body: JSON.stringify({ pin }) },
      token
    );
  },

  reportIssue(token: string, deliveryId: string, note: string) {
    return apiFetch<{ delivery: DeliveryAssignment }>(
      `/rider/deliveries/${deliveryId}/issue`,
      { method: 'POST', body: JSON.stringify({ note }) },
      token
    );
  },
};

