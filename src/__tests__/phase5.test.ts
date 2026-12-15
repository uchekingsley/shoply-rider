import { riderApi } from '../services/api';
import { useRiderStore } from '../store/useRiderStore';

describe('Phase 5: Wallet Ledger, Banks & Idempotent Withdrawals', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    useRiderStore.setState({
      token: null,
      walletBalance: null,
      walletTransactions: [],
      bankAccounts: [],
      selectedBankId: null,
    });
  });

  it('saves bank account to server and sends Idempotency-Key on withdrawal', async () => {
    useRiderStore.setState({ token: 'jwt-rider', walletBalance: 5000 });

    const addBankSpy = jest.spyOn(riderApi, 'addRiderBank').mockResolvedValue({
      bankAccount: {
        id: 'bnk-1',
        riderId: 'u1',
        bankCode: '058',
        bankName: 'GTBank',
        accountNumber: '0123456789',
        accountName: 'Tunde Ade',
        isDefault: true,
        createdAt: '2026-12-15T12:00:00Z',
      },
    });

    const withdrawSpy = jest.spyOn(riderApi, 'withdraw').mockResolvedValue({
      payout: {
        id: 'pay-1',
        riderId: 'u1',
        bankAccountId: 'bnk-1',
        bankName: 'GTBank',
        accountNumber: '0123456789',
        amount: 2000,
        fee: 0,
        status: 'processing',
        reference: 'WD-123456',
        createdAt: '2026-12-15T12:01:00Z',
      },
      walletBalance: 3000,
      transaction: {
        id: 'rtx-1',
        riderId: 'u1',
        type: 'withdrawal',
        amount: 2000,
        balanceAfter: 3000,
        title: 'Withdrawal to GTBank',
        reference: 'WD-123456',
        status: 'processing',
        createdAt: '2026-12-15T12:01:00Z',
      },
    });

    const saved = await useRiderStore.getState().saveBankToServer({
      bankCode: '058',
      bankName: 'GTBank',
      accountNumber: '0123456789',
      accountName: 'Tunde Ade',
    });

    expect(addBankSpy).toHaveBeenCalledTimes(1);
    expect(saved.id).toBe('bnk-1');
    expect(useRiderStore.getState().selectedBankId).toBe('bnk-1');

    const ref = await useRiderStore.getState().withdrawFromServer(2000, 'bnk-1');
    expect(ref).toBe('WD-123456');
    expect(withdrawSpy).toHaveBeenCalledWith(
      'jwt-rider',
      { amount: 2000, bankAccountId: 'bnk-1' },
      expect.stringMatching(/^wd-/)
    );
    expect(useRiderStore.getState().walletBalance).toBe(3000);
    expect(useRiderStore.getState().walletTransactions[0].reference).toBe('WD-123456');
  });
});

