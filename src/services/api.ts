import type {
  AppNotification,
  BankOption,
  DeliveryAssignment,
  RiderBankRecord,
  RiderPayoutRecord,
  RiderProfile,
  RiderUser,
  WalletTransactionRecord,
} from '../types/rider';

const API_BASE = (
  process.env.EXPO_PUBLIC_API_URL || 'https://shoply-api-7wre.onrender.com/api'
).replace(/\/+$/, '');

let unauthorizedHandler: (() => void) | null = null;
let handlingUnauthorized = false;

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
  handlingUnauthorized = false;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function formatNaira(amount: number): string {
  return `₦${Number(amount || 0).toLocaleString('en-NG')}`;
}

export const MIN_WITHDRAWAL_NGN = 500;
export const DAILY_WITHDRAWAL_LIMIT_NGN = 50000;

/** Mirrors backend Paystack transfer fee tiers covered by the rider. */
export function calculatePaystackTransferFee(amount: number): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  if (amount <= 5000) return 10;
  if (amount <= 50000) return 25;
  return 50;
}

async function apiFetch<T>(
  path: string,
  options: RequestInit & { timeoutMs?: number } = {},
  token?: string | null
): Promise<T> {
  const {
    timeoutMs = 60000,
    signal: callerSignal,
    headers: optionHeaders,
    ...rest
  } = options;

  const controller = new AbortController();
  let timedOut = false;

  const onCallerAbort = () => controller.abort();
  if (callerSignal) {
    if (callerSignal.aborted) {
      controller.abort();
    } else {
      callerSignal.addEventListener('abort', onCallerAbort, { once: true });
    }
  }

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const headers: Record<string, string> = {
    ...(rest.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...((optionHeaders as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...rest,
      headers,
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      if (res.status === 401 && token && unauthorizedHandler && !handlingUnauthorized) {
        handlingUnauthorized = true;
        try {
          unauthorizedHandler();
        } finally {
          queueMicrotask(() => {
            handlingUnauthorized = false;
          });
        }
      }
      throw new ApiError(
        data?.error || `Request failed (${res.status})`,
        res.status
      );
    }

    return data as T;
  } catch (err: any) {
    if (err instanceof ApiError) throw err;
    if (err?.name === 'AbortError') {
      if (timedOut) {
        throw new ApiError(
          'Server is waking up or network is slow. Please try again.',
          408
        );
      }
      throw err;
    }
    if (typeof __DEV__ !== 'undefined' && __DEV__) {
      console.warn(`[API] Network error for ${API_BASE}${path}:`, err);
    }
    throw new ApiError(
      'Unable to reach Shoply server. Please check your internet connection and try again.',
      0
    );
  } finally {
    clearTimeout(timer);
    callerSignal?.removeEventListener('abort', onCallerAbort);
  }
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
    vehicleModel?: string;
    city?: string;
    emergencyContact?: string;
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

  updateLocation(token: string, lat: number, lng: number) {
    return apiFetch<{ riderProfile: RiderProfile }>(
      '/rider/location',
      { method: 'PATCH', body: JSON.stringify({ lat, lng }) },
      token
    );
  },

  registerDeviceToken(token: string, expoPushToken: string) {
    return apiFetch<{ message: string; expoPushToken: string }>(
      '/rider/device-token',
      { method: 'POST', body: JSON.stringify({ expoPushToken }) },
      token
    );
  },

  signUpload(
    token: string,
    payload: { purpose: 'kyc' | 'pod'; docType: string; contentType: string }
  ) {
    return apiFetch<{
      bucket: string;
      path: string;
      uploadUrl: string;
      token: string;
      contentType: string;
    }>(
      '/rider/uploads/sign',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },

  submitKyc(
    token: string,
    payload: {
      idDocumentPath?: string;
      driversLicensePath?: string;
      vehicleInsurancePath?: string;
      selfiePath?: string;
    }
  ) {
    return apiFetch<{ riderProfile: RiderProfile }>(
      '/rider/kyc',
      { method: 'PATCH', body: JSON.stringify(payload) },
      token
    );
  },

  listDeliveries(token: string) {
    return apiFetch<{ deliveries: DeliveryAssignment[] }>('/rider/deliveries', {}, token);
  },

  getDelivery(token: string, deliveryId: string) {
    return apiFetch<{ delivery: DeliveryAssignment }>(
      `/rider/deliveries/${deliveryId}`,
      {},
      token
    );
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

  completeDelivery(token: string, deliveryId: string, pin: string, podPhotoPath?: string) {
    return apiFetch<{ delivery: DeliveryAssignment }>(
      `/rider/deliveries/${deliveryId}/complete`,
      {
        method: 'POST',
        body: JSON.stringify({ pin, ...(podPhotoPath ? { podPhotoPath } : {}) }),
      },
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

  confirmHubReturn(token: string, deliveryId: string, returnPin: string) {
    return apiFetch<{ delivery: DeliveryAssignment }>(
      `/rider/deliveries/${deliveryId}/confirm-hub-return`,
      { method: 'POST', body: JSON.stringify({ returnPin }) },
      token
    );
  },

  getWallet(token: string) {
    return apiFetch<{
      currency?: string;
      walletBalance: number;
      availableBalance?: number;
      totalEarnings: number;
      pendingEarnings?: number;
      reservedWithdrawals?: number;
      remainingDailyLimit?: number;
      transactions: WalletTransactionRecord[];
      payouts: RiderPayoutRecord[];
    }>('/rider/wallet', {}, token);
  },

  requestBankChangeOtp(token: string, action: 'add_bank' | 'set_default' = 'add_bank') {
    return apiFetch<{ sent: boolean; action: string; message: string }>(
      '/rider/banks/request-otp',
      { method: 'POST', body: JSON.stringify({ action }) },
      token
    );
  },

  listSupportedBanks(token: string) {
    return apiFetch<{ banks: BankOption[] }>('/rider/banks/list', {}, token);
  },

  listRiderBanks(token: string) {
    return apiFetch<{ bankAccounts: RiderBankRecord[] }>('/rider/banks', {}, token);
  },

  addRiderBank(
    token: string,
    payload: {
      bankCode: string;
      bankName: string;
      accountNumber: string;
      accountName?: string;
      otpCode?: string;
    }
  ) {
    return apiFetch<{ bankAccount: RiderBankRecord }>(
      '/rider/banks',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },

  deleteBank(token: string, bankId: string) {
    return apiFetch<{ deleted?: boolean; message?: string }>(
      `/rider/banks/${bankId}`,
      { method: 'DELETE' },
      token
    );
  },

  setDefaultBank(token: string, bankId: string, otpCode?: string) {
    return apiFetch<{ bankAccount: RiderBankRecord }>(
      `/rider/banks/${bankId}/default`,
      {
        method: 'PATCH',
        ...(otpCode ? { body: JSON.stringify({ otpCode }) } : {}),
      },
      token
    );
  },

  resolveBankAccount(token: string, bankCode: string, accountNumber: string) {
    const params = new URLSearchParams({ bankCode, accountNumber });
    return apiFetch<{ accountName: string | null; accountNumber?: string; bankCode?: string }>(
      `/rider/banks/resolve?${params.toString()}`,
      { method: 'GET' },
      token
    );
  },

  withdraw(
    token: string,
    payload: { amount: number; bankAccountId: string },
    idempotencyKey: string
  ) {
    return apiFetch<{
      payout: RiderPayoutRecord;
      walletBalance: number;
      transaction?: WalletTransactionRecord;
    }>(
      '/rider/withdrawals',
      {
        method: 'POST',
        headers: { 'Idempotency-Key': idempotencyKey },
        body: JSON.stringify(payload),
      },
      token
    );
  },

  forgotPassword(identifier: string) {
    return apiFetch<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ identifier }),
    });
  },

  verifyResetCode(identifier: string, code: string) {
    return apiFetch<{ valid: boolean }>('/auth/verify-reset-code', {
      method: 'POST',
      body: JSON.stringify({ identifier, code }),
    });
  },

  resetPassword(identifier: string, code: string, newPassword: string) {
    return apiFetch<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ identifier, code, newPassword }),
    });
  },

  changePassword(token: string, currentPassword: string, newPassword: string) {
    return apiFetch<{ message: string }>(
      '/auth/change-password',
      {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      },
      token
    );
  },

  updatePersonalProfile(
    token: string,
    payload: { firstName?: string; lastName?: string; email?: string; phoneNumber?: string }
  ) {
    return apiFetch<{ user: RiderUser }>(
      '/auth/me',
      { method: 'PATCH', body: JSON.stringify(payload) },
      token
    );
  },

  updateVehicle(
    token: string,
    payload: { vehicleType?: string; plateNumber?: string; vehicleModel?: string }
  ) {
    return apiFetch<{ riderProfile: RiderProfile }>(
      '/rider/vehicle',
      { method: 'PATCH', body: JSON.stringify(payload) },
      token
    );
  },

  createSupportTicket(
    token: string,
    payload: { subject: string; message: string; deliveryId?: string }
  ) {
    return apiFetch<{ ticket: { id: string; subject: string; status: string } }>(
      '/rider/support-tickets',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },
};

export const notificationApi = {
  listNotifications(token: string) {
    return apiFetch<{ notifications: AppNotification[]; unreadCount: number }>(
      '/notifications',
      {},
      token
    );
  },

  markNotificationRead(token: string, notificationId: string) {
    return apiFetch<{ notification: AppNotification }>(
      `/notifications/${notificationId}/read`,
      { method: 'PATCH' },
      token
    );
  },

  markAllNotificationsRead(token: string) {
    return apiFetch<{ updated: boolean }>(
      '/notifications/read-all',
      { method: 'PATCH' },
      token
    );
  },
};
