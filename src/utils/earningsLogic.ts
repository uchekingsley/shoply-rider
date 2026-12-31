import {
  calculatePaystackTransferFee,
  DAILY_WITHDRAWAL_LIMIT_NGN,
  formatNaira,
  MIN_WITHDRAWAL_NGN,
} from '../services/api';
import { AppColors } from '../shared/theme';
import type {
  DeliveryAssignment,
  RiderPayoutRecord,
  WalletTransactionRecord,
} from '../types/rider';
import { formatShortDate } from './formatters';

export interface PayoutStatusMeta {
  label: string;
  bg: string;
  fg: string;
}

export const PAYOUT_STATUS_META: Record<RiderPayoutRecord['status'], PayoutStatusMeta> = {
  requested: { label: 'Awaiting Approval', bg: AppColors.warningBg, fg: AppColors.warningText },
  processing: { label: 'Processing', bg: AppColors.infoBg, fg: AppColors.infoText },
  success: { label: 'Paid', bg: AppColors.successPillBg, fg: AppColors.successText },
  failed: { label: 'Failed', bg: AppColors.dangerSoft, fg: AppColors.dangerTextDark },
  reversed: { label: 'Reversed', bg: AppColors.purpleBg, fg: AppColors.purpleText },
  rejected: { label: 'Rejected', bg: AppColors.neutralBg, fg: AppColors.textSecondary },
};

export function getPayoutStatusMeta(status: RiderPayoutRecord['status']): PayoutStatusMeta {
  return (
    PAYOUT_STATUS_META[status] || {
      label: status,
      bg: AppColors.neutralBg,
      fg: AppColors.textSecondary,
    }
  );
}

function buildWithdrawalBreakdown(amount: number, enforceMin: boolean) {
  const safeAmount = Number.isFinite(amount) && amount > 0 ? Math.floor(amount) : 0;
  const shouldApplyFee = !enforceMin || safeAmount >= MIN_WITHDRAWAL_NGN;
  const fee = shouldApplyFee ? calculatePaystackTransferFee(safeAmount) : 0;
  const netAmount = Math.max(safeAmount - fee, 0);
  return { amount: safeAmount, fee, netAmount };
}

export function computeWithdrawalBreakdown(amount: number) {
  return buildWithdrawalBreakdown(amount, true);
}

export function computeExactWithdrawalFees(amount: number) {
  return buildWithdrawalBreakdown(amount, false);
}

export function parseWithdrawalInput(raw: string): number {
  return Math.floor(Number(raw.replace(/[^\d]/g, '')) || 0);
}

export function validateWithdrawalAmount(
  parsedAmount: number,
  availableBalance: number,
  remainingDailyLimit: number,
  hasSelectedBank: boolean
): { ok: true } | { ok: false; title: string; message: string } {
  if (!parsedAmount || parsedAmount < MIN_WITHDRAWAL_NGN) {
    return {
      ok: false,
      title: 'Minimum Withdrawal',
      message: `Minimum withdrawal is ${formatNaira(MIN_WITHDRAWAL_NGN)}.`,
    };
  }
  if (parsedAmount > availableBalance) {
    return {
      ok: false,
      title: 'Insufficient Balance',
      message: 'Amount exceeds available earnings.',
    };
  }
  if (parsedAmount > remainingDailyLimit) {
    return {
      ok: false,
      title: 'Daily Limit Exceeded',
      message: `Daily withdrawal limit is ${formatNaira(DAILY_WITHDRAWAL_LIMIT_NGN)}. Remaining today: ${formatNaira(remainingDailyLimit)}.`,
    };
  }
  if (!hasSelectedBank) {
    return {
      ok: false,
      title: 'Bank Account Required',
      message: 'Please select or add a bank account.',
    };
  }
  return { ok: true };
}

export type MappedTransactionStatus =
  | 'Completed'
  | 'Processing'
  | 'Awaiting Approval'
  | 'Failed'
  | 'Rejected'
  | 'Reversed';

export interface MappedTransaction {
  id: string;
  title: string;
  date: string;
  amount: number;
  type: 'earning' | 'withdrawal' | 'refund';
  status: MappedTransactionStatus;
  reference: string;
}

export function mapTransactionStatus(
  txStatus: 'completed' | 'processing' | 'failed',
  payoutStatus?: RiderPayoutRecord['status']
): MappedTransactionStatus {
  if (payoutStatus === 'requested') return 'Awaiting Approval';
  if (payoutStatus === 'processing') return 'Processing';
  if (payoutStatus === 'rejected') return 'Rejected';
  if (payoutStatus === 'reversed') return 'Reversed';
  if (payoutStatus === 'failed') return 'Failed';
  if (payoutStatus === 'success') return 'Completed';
  if (txStatus === 'processing') return 'Processing';
  if (txStatus === 'failed') return 'Failed';
  return 'Completed';
}

export function mapRiderTransactions(
  walletTransactions: WalletTransactionRecord[],
  payouts: RiderPayoutRecord[],
  deliveries: DeliveryAssignment[],
  customTransactions: MappedTransaction[]
): MappedTransaction[] {
  if (walletTransactions.length > 0) {
    const payoutByRef = new Map<string, RiderPayoutRecord>();
    for (const p of payouts) {
      payoutByRef.set(p.reference, p);
    }

    return walletTransactions.map((t) => {
      const linkedPayout = t.type === 'withdrawal' ? payoutByRef.get(t.reference) : undefined;
      return {
        id: t.id,
        title: t.title,
        date: formatShortDate(t.createdAt),
        amount: t.amount,
        type:
          t.type === 'withdrawal' || t.type === 'deduction'
            ? 'withdrawal'
            : t.type === 'refund'
              ? 'refund'
              : 'earning',
        status: mapTransactionStatus(t.status, linkedPayout?.status),
        reference: t.reference,
      };
    });
  }

  const tripTx: MappedTransaction[] = deliveries
    .filter((d) => d.status === 'delivered')
    .map((d) => ({
      id: d.id,
      title: `Delivery #${d.orderId.slice(0, 8).toUpperCase()}`,
      date: formatShortDate(d.deliveredAt, 'Completed'),
      amount: d.riderFee,
      type: 'earning',
      status: 'Completed',
      reference: d.id.toUpperCase(),
    }));
  return [...customTransactions, ...tripTx];
}
