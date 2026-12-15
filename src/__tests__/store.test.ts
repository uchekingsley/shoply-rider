jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn().mockResolvedValue(undefined),
  removeItem: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn().mockResolvedValue(null),
  setItemAsync: jest.fn().mockResolvedValue(undefined),
  deleteItemAsync: jest.fn().mockResolvedValue(undefined),
}));

import { useRiderStore } from '../store/useRiderStore';

describe('useRiderStore', () => {
  it('manages bank accounts and withdrawal ledger cleanly', () => {
    const store = useRiderStore.getState();

    store.addBankAccount({
      id: 'b1',
      bankName: 'GTBank',
      accountNumber: '0123456789',
      accountName: 'Tunde Ade',
    });

    expect(useRiderStore.getState().bankAccounts).toHaveLength(1);
    expect(useRiderStore.getState().selectedBankId).toBe('b1');

    const ref = store.recordWithdrawal(3000, useRiderStore.getState().bankAccounts[0]);
    expect(ref).toMatch(/^WD-/);
    expect(useRiderStore.getState().withdrawnAmount).toBe(3000);
    expect(useRiderStore.getState().customTransactions[0].type).toBe('withdrawal');
    expect(useRiderStore.getState().customTransactions[0].amount).toBe(3000);
  });
});

