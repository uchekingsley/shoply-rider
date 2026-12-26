import { create } from 'zustand';
import { ApiError, riderApi, setUnauthorizedHandler } from '../services/api';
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
  BankOption,
  DeliveryAssignment,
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
  refreshing: boolean;
  queuedActions: OfflineAction[];
  riderCoords: { lat: number; lng: number } | null;
  bankAccounts: BankAccount[];
  bankOptions: BankOption[];
  selectedBankId: string | null;
  walletBalance: number | null;
  walletTransactions: WalletTransactionRecord[];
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
  toggleOnline: (next: boolean) => Promise<void>;
  setRiderCoords: (coords: { lat: number; lng: number }) => void;
  upsertDelivery: (updated: DeliveryAssignment) => void;
  queueOfflineAction: (action: Omit<OfflineAction, 'id' | 'createdAt'>) => Promise<void>;
  flushOfflineActions: () => Promise<number>;
  addBankAccount: (bank: BankAccount) => void;
  saveBankToServer: (payload: {
    bankCode: string;
    bankName: string;
    accountNumber: string;
    accountName: string;
  }) => Promise<BankAccount>;
  withdrawFromServer: (amount: number, bankAccountId: string) => Promise<string>;
  selectBank: (bankId: string) => void;
  recordWithdrawal: (amount: number, bank: BankAccount) => string;
  setLastTicketSubject: (subject: string) => void;
  logout: () => Promise<void>;
}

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
    refreshing: false,
    queuedActions: [],
    riderCoords: null,
    bankAccounts: [],
    bankOptions: [],
    selectedBankId: null,
    walletBalance: null,
    walletTransactions: [],
    withdrawnAmount: 0,
    customTransactions: [],
    lastTicketSubject: '',

    bootstrapSession: async () => {
      const [storedToken, queued] = await Promise.all([
        getSecureItem(TOKEN_KEY),
        getOfflineQueue(),
      ]);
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
        const [meRes, delRes, walletRes, banksRes, supportedRes] = await Promise.all([
          riderApi.getMe(token),
          riderApi.listDeliveries(token),
          riderApi.getWallet(token).catch(() => null),
          riderApi.listRiderBanks(token).catch(() => null),
          riderApi.listSupportedBanks(token).catch(() => null),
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
          walletBalance: walletRes?.walletBalance ?? meRes.riderProfile?.walletBalance ?? state.walletBalance,
          walletTransactions: walletRes?.transactions ?? state.walletTransactions,
          bankAccounts: mappedBanks ?? state.bankAccounts,
          selectedBankId: state.selectedBankId || mappedBanks?.[0]?.id || null,
          bankOptions: supportedRes?.banks ?? state.bankOptions,
        }));
      } finally {
        set({ refreshing: false });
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
            const res = await riderApi.completeDelivery(token, item.deliveryId, item.pin);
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

    withdrawFromServer: async (amount, bankAccountId) => {
      const { token } = get();
      if (!token) throw new Error('Not authenticated.');
      const idempotencyKey = `wd-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const res = await riderApi.withdraw(token, { amount, bankAccountId }, idempotencyKey);
      set((state) => ({
        walletBalance: res.walletBalance,
        walletTransactions: [res.transaction, ...state.walletTransactions],
      }));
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
        refreshing: false,
      });
    },
  };
});

