import { create } from 'zustand';
import { ApiError, notificationApi, riderApi, setUnauthorizedHandler } from '../services/api';
import {
  deleteSecureItem,
  getSecureItem,
  setSecureItem,
} from '../shared/storage/secureStorage';
import {
  enqueueOfflineAction,
  getOfflineQueue,
  setOfflineQueue,
  type OfflineAction,
} from '../shared/storage/offlineQueue';
import type { BankAccount, RiderTransaction } from '../features/earnings/EarningsFlowScreens';
import type {
  AppNotification,
  BankOption,
  DeliveryAssignment,
  RiderPayoutRecord,
  RiderProfile,
  RiderUser,
  WalletTransactionRecord,
} from '../types/rider';

const TOKEN_KEY = 'shoply_rider_jwt';

interface RiderStoreState {
  hydrated: boolean;
  token: string | null;
  user: RiderUser | null;
  profile: RiderProfile | null;
  deliveries: DeliveryAssignment[];
  notifications: AppNotification[];
  unreadCount: number;
  refreshing: boolean;
  queuedActions: OfflineAction[];
  riderCoords: { lat: number; lng: number } | null;
  bankAccounts: BankAccount[];
  bankOptions: BankOption[];
  selectedBankId: string | null;
  walletBalance: number | null;
  pendingEarnings: number;
  reservedWithdrawals: number;
  remainingDailyLimit: number;
  walletTransactions: WalletTransactionRecord[];
  payouts: RiderPayoutRecord[];
  withdrawnAmount: number;
  customTransactions: RiderTransaction[];
  lastTicketSubject: string;

  bootstrapSession: () => Promise<void>;
  setSession: (
    token: string,
    user: RiderUser,
    profile: RiderProfile | null
  ) => Promise<void>;
  refreshData: () => Promise<void>;
  syncDeliveries: () => Promise<void>;
  toggleOnline: (next: boolean) => Promise<void>;
  setRiderCoords: (coords: { lat: number; lng: number }) => void;
  upsertDelivery: (updated: DeliveryAssignment) => void;
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  queueOfflineAction: (action: Omit<OfflineAction, 'id' | 'createdAt'>) => Promise<void>;
  flushOfflineActions: () => Promise<number>;
  addBankAccount: (bank: BankAccount) => void;
  saveBankToServer: (payload: {
    bankCode: string;
    bankName: string;
    accountNumber: string;
    accountName: string;
    otpCode?: string;
  }) => Promise<BankAccount>;
  deleteBankFromServer: (bankId: string) => Promise<void>;
  setDefaultBankOnServer: (bankId: string, otpCode?: string) => Promise<void>;
  withdrawFromServer: (
    amount: number,
    bankAccountId: string,
    idempotencyKey?: string
  ) => Promise<string>;
  selectBank: (bankId: string) => void;
  recordWithdrawal: (amount: number, bank: BankAccount) => string;
  setLastTicketSubject: (subject: string) => void;
  logout: () => Promise<void>;
}

let syncInFlight = false;

export const useRiderStore = create<RiderStoreState>((set, get) => {
  setUnauthorizedHandler(() => {
    void get().logout();
  });

  return {
    hydrated: false,
    token: null,
    user: null,
    profile: null,
    deliveries: [],
    notifications: [],
    unreadCount: 0,
    refreshing: false,
    queuedActions: [],
    riderCoords: null,
    bankAccounts: [],
    bankOptions: [],
    selectedBankId: null,
    walletBalance: null,
    pendingEarnings: 0,
    reservedWithdrawals: 0,
    remainingDailyLimit: 50000,
    walletTransactions: [],
    payouts: [],
    withdrawnAmount: 0,
    customTransactions: [],
    lastTicketSubject: '',

    bootstrapSession: async () => {
      let storedToken: string | null = null;
      let queued: OfflineAction[] = [];
      try {
        [storedToken, queued] = await Promise.all([
          getSecureItem(TOKEN_KEY),
          getOfflineQueue(),
        ]);
      } catch {
        set({ hydrated: true, queuedActions: [] });
        return;
      }
      if (!storedToken) {
        set({ hydrated: true, queuedActions: queued });
        return;
      }
      set({ token: storedToken, queuedActions: queued });
      try {
        const [meRes, delRes] = await Promise.all([
          riderApi.getMe(storedToken),
          riderApi.listDeliveries(storedToken),
        ]);
        set({
          user: meRes.user,
          profile: meRes.riderProfile,
          deliveries: delRes.deliveries,
          hydrated: true,
        });
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          await deleteSecureItem(TOKEN_KEY);
          set({
            token: null,
            user: null,
            profile: null,
            deliveries: [],
            hydrated: true,
          });
        } else {
          set({ hydrated: true });
        }
      }
    },

    setSession: async (token, user, profile) => {
      await setSecureItem(TOKEN_KEY, token);
      set({ token, user, profile, hydrated: true });
      await get().refreshData();
    },

    refreshData: async () => {
      const { token } = get();
      if (!token) return;
      set({ refreshing: true });
      try {
        await get().flushOfflineActions();
        const [meRes, delRes, walletRes, banksRes, supportedRes, notifRes] = await Promise.all([
          riderApi.getMe(token),
          riderApi.listDeliveries(token),
          riderApi.getWallet(token).catch(() => null),
          riderApi.listRiderBanks(token).catch(() => null),
          riderApi.listSupportedBanks(token).catch(() => null),
          notificationApi.listNotifications(token).catch(() => null),
        ]);
        const mappedBanks: BankAccount[] | undefined = banksRes?.bankAccounts.map((b) => ({
          id: b.id,
          bankCode: b.bankCode,
          bankName: b.bankName,
          accountNumber: b.accountNumber,
          accountName: b.accountName,
          isDefault: b.isDefault,
        }));
        set((state) => ({
          user: meRes.user,
          profile: meRes.riderProfile,
          deliveries: delRes.deliveries,
          notifications: notifRes?.notifications ?? state.notifications,
          unreadCount: notifRes?.unreadCount ?? state.unreadCount,
          walletBalance:
            walletRes?.availableBalance ??
            walletRes?.walletBalance ??
            meRes.riderProfile?.walletBalance ??
            state.walletBalance,
          pendingEarnings: walletRes?.pendingEarnings ?? state.pendingEarnings,
          reservedWithdrawals: walletRes?.reservedWithdrawals ?? state.reservedWithdrawals,
          remainingDailyLimit: walletRes?.remainingDailyLimit ?? state.remainingDailyLimit,
          walletTransactions: walletRes?.transactions ?? state.walletTransactions,
          payouts: walletRes?.payouts ?? state.payouts,
          bankAccounts: mappedBanks ?? state.bankAccounts,
          selectedBankId:
            state.selectedBankId ||
            mappedBanks?.find((b) => b.isDefault)?.id ||
            mappedBanks?.[0]?.id ||
            null,
          bankOptions: supportedRes?.banks ?? state.bankOptions,
        }));
      } finally {
        set({ refreshing: false });
      }
    },

    syncDeliveries: async () => {
      const { token } = get();
      if (!token) return;
      if (syncInFlight) return;
      syncInFlight = true;
      try {
        const [meRes, delRes, notifRes] = await Promise.all([
          riderApi.getMe(token).catch(() => null),
          riderApi.listDeliveries(token).catch(() => null),
          notificationApi.listNotifications(token).catch(() => null),
        ]);
        set((state) => ({
          ...(meRes ? { user: meRes.user, profile: meRes.riderProfile } : {}),
          ...(delRes ? { deliveries: delRes.deliveries } : {}),
          ...(notifRes
            ? { notifications: notifRes.notifications, unreadCount: notifRes.unreadCount }
            : {}),
        }));
      } finally {
        syncInFlight = false;
      }
    },

    toggleOnline: async (next) => {
      const { token } = get();
      if (!token) return;
      const res = await riderApi.toggleAvailability(token, next);
      set({ profile: res.riderProfile });
    },

    setRiderCoords: (coords) => set({ riderCoords: coords }),

    upsertDelivery: (updated) => {
      set((state) => ({
        deliveries: state.deliveries.some((d) => d.id === updated.id)
          ? state.deliveries.map((d) => (d.id === updated.id ? updated : d))
          : [updated, ...state.deliveries],
      }));
    },

    markNotificationRead: async (notificationId) => {
      const { token } = get();
      if (!token) return;
      const res = await notificationApi.markNotificationRead(token, notificationId);
      set((state) => {
        const notifications = state.notifications.map((n) =>
          n.id === notificationId ? { ...n, ...res.notification, isRead: true } : n
        );
        return {
          notifications,
          unreadCount: notifications.filter((n) => !n.isRead).length,
        };
      });
    },

    markAllNotificationsRead: async () => {
      const { token } = get();
      if (!token) return;
      await notificationApi.markAllNotificationsRead(token);
      set((state) => ({
        notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
        unreadCount: 0,
      }));
    },

    queueOfflineAction: async (action) => {
      const next = await enqueueOfflineAction(action);
      set({ queuedActions: next });
    },

    flushOfflineActions: async () => {
      const { token } = get();
      if (!token) return 0;
      const queue = await getOfflineQueue();
      if (queue.length === 0) return 0;

      const remaining: OfflineAction[] = [];
      let flushed = 0;

      for (const item of queue) {
        try {
          if (item.kind === 'update_status') {
            const res = await riderApi.updateStatus(token, item.deliveryId, item.status);
            get().upsertDelivery(res.delivery);
          } else if (item.kind === 'complete_delivery') {
            const res = await riderApi.completeDelivery(
              token,
              item.deliveryId,
              item.pin,
              item.podPhotoPath
            );
            get().upsertDelivery(res.delivery);
          }
          flushed += 1;
        } catch {
          remaining.push(item);
        }
      }

      await setOfflineQueue(remaining);
      set({ queuedActions: remaining });
      return flushed;
    },

    addBankAccount: (bank) => {
      set((state) => ({
        bankAccounts: [...state.bankAccounts, bank],
        selectedBankId: state.selectedBankId || bank.id,
      }));
    },

    saveBankToServer: async (payload) => {
      const { token } = get();
      if (!token) throw new Error('Not authenticated.');
      const res = await riderApi.addRiderBank(token, payload);
      const bank: BankAccount = {
        id: res.bankAccount.id,
        bankCode: res.bankAccount.bankCode,
        bankName: res.bankAccount.bankName,
        accountNumber: res.bankAccount.accountNumber,
        accountName: res.bankAccount.accountName,
        isDefault: res.bankAccount.isDefault,
      };
      set((state) => ({
        bankAccounts: [bank, ...state.bankAccounts.filter((b) => b.id !== bank.id)],
        selectedBankId: bank.id,
      }));
      return bank;
    },

    deleteBankFromServer: async (bankId) => {
      const { token } = get();
      if (!token) throw new Error('Not authenticated.');
      await riderApi.deleteBank(token, bankId);
      set((state) => {
        const remaining = state.bankAccounts.filter((b) => b.id !== bankId);
        const nextSelected =
          state.selectedBankId === bankId
            ? remaining.find((b) => b.isDefault)?.id || remaining[0]?.id || null
            : state.selectedBankId;
        return {
          bankAccounts: remaining,
          selectedBankId: nextSelected,
        };
      });
    },

    setDefaultBankOnServer: async (bankId, otpCode) => {
      const { token } = get();
      if (!token) throw new Error('Not authenticated.');
      await riderApi.setDefaultBank(token, bankId, otpCode);
      set((state) => ({
        bankAccounts: state.bankAccounts.map((b) => ({
          ...b,
          isDefault: b.id === bankId,
        })),
        selectedBankId: bankId,
      }));
    },

    withdrawFromServer: async (amount, bankAccountId, providedKey) => {
      const { token } = get();
      if (!token) throw new Error('Not authenticated.');
      const idempotencyKey =
        providedKey || `wd-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const res = await riderApi.withdraw(token, { amount, bankAccountId }, idempotencyKey);
      const tx = res.transaction;
      set((state) => {
        const alreadyRecorded = state.payouts.some((p) => p.id === res.payout.id);
        return {
          walletBalance: res.walletBalance,
          reservedWithdrawals: alreadyRecorded
            ? state.reservedWithdrawals
            : state.reservedWithdrawals + res.payout.amount,
          remainingDailyLimit: alreadyRecorded
            ? state.remainingDailyLimit
            : Math.max(0, state.remainingDailyLimit - res.payout.amount),
          walletTransactions: tx
            ? [tx, ...state.walletTransactions.filter((t) => t.id !== tx.id)]
            : state.walletTransactions,
          payouts: [res.payout, ...state.payouts.filter((p) => p.id !== res.payout.id)],
        };
      });
      return res.payout.reference;
    },

    selectBank: (bankId) => set({ selectedBankId: bankId }),

    recordWithdrawal: (amount, bank) => {
      const reference = `WD-${Date.now().toString().slice(-6)}`;
      const tx: RiderTransaction = {
        id: `tx-${Date.now()}`,
        title: `Withdrawal to ${bank.bankName}`,
        date: new Date().toLocaleDateString('en-NG'),
        amount,
        type: 'withdrawal',
        status: 'Processing',
        reference,
      };
      set((state) => ({
        withdrawnAmount: state.withdrawnAmount + amount,
        customTransactions: [tx, ...state.customTransactions],
      }));
      return reference;
    },

    setLastTicketSubject: (subject) => set({ lastTicketSubject: subject }),

    logout: async () => {
      await deleteSecureItem(TOKEN_KEY);
      set({
        token: null,
        user: null,
        profile: null,
        deliveries: [],
        notifications: [],
        unreadCount: 0,
        bankAccounts: [],
        selectedBankId: null,
        walletBalance: null,
        pendingEarnings: 0,
        reservedWithdrawals: 0,
        remainingDailyLimit: 50000,
        walletTransactions: [],
        payouts: [],
        withdrawnAmount: 0,
        customTransactions: [],
        refreshing: false,
      });
    },
  };
});

