import {
  computeRemainingSeconds,
  formatDateTime,
  formatShortDate,
  parseUtcTimestamp,
} from '../utils/formatters';
import {
  buildDeliveryQueues,
  filterDeliveries,
  findPendingOffer,
  getInitialDeliveryStage,
} from '../utils/deliveryLogic';
import {
  computeExactWithdrawalFees,
  computeWithdrawalBreakdown,
  getPayoutStatusMeta,
  mapRiderTransactions,
  parseWithdrawalInput,
  validateWithdrawalAmount,
} from '../utils/earningsLogic';
import type { DeliveryAssignment, RiderProfile } from '../types/rider';

function makeDelivery(overrides: Partial<DeliveryAssignment> = {}): DeliveryAssignment {
  return {
    id: 'del-1',
    orderId: 'ORD-1001',
    riderId: 'r-1',
    status: 'assigned',
    riderFee: 1500,
    assignedAt: '2026-12-30T10:00:00Z',
    ...overrides,
  };
}

describe('formatters', () => {
  it('parses naive ISO timestamps as UTC', () => {
    expect(parseUtcTimestamp('2026-12-30T10:00:00')).toBe(
      parseUtcTimestamp('2026-12-30T10:00:00Z')
    );
    expect(parseUtcTimestamp('2026-12-30T10:00:00+0000')).toBe(
      parseUtcTimestamp('2026-12-30T10:00:00Z')
    );
    expect(parseUtcTimestamp('   ')).toBeNull();
    expect(parseUtcTimestamp(null)).toBeNull();
  });

  it('computes remaining seconds safely', () => {
    expect(computeRemainingSeconds(null, 45)).toBe(45);
    expect(computeRemainingSeconds('2020-01-01T00:00:00Z')).toBe(0);
  });

  it('formats naive UTC ISO strings identically to Z-suffixed strings and uses fallback for invalid dates', () => {
    expect(formatShortDate('2026-12-30T23:30:00')).toBe(
      formatShortDate('2026-12-30T23:30:00Z')
    );
    expect(formatDateTime('2026-12-30T10:00:00')).toBe(
      formatDateTime('2026-12-30T10:00:00Z')
    );
    expect(formatShortDate('not-a-date', '—')).toBe('—');
    expect(formatShortDate('   ', '—')).toBe('—');
    expect(formatDateTime(undefined, 'N/A')).toBe('N/A');
  });
});

describe('deliveryLogic', () => {
  it('orders active deliveries by status priority then assignedAt and computes route totals', () => {
    const deliveries = [
      makeDelivery({ id: 'd-assigned', status: 'assigned', riderFee: 1000, assignedAt: '2026-12-30T09:00:00Z' }),
      makeDelivery({ id: 'd-transit', status: 'in_transit', riderFee: 1500, assignedAt: '2026-12-30T10:00:00Z' }),
      makeDelivery({ id: 'd-accepted', status: 'accepted', riderFee: 1200, assignedAt: '2026-12-30T09:30:00Z' }),
      makeDelivery({ id: 'd-done', status: 'delivered', riderFee: 2000 }),
      makeDelivery({ id: 'd-issue', status: 'issue_reported', riderFee: 1000 }),
    ];

    const queues = buildDeliveryQueues(deliveries);
    expect(queues.activeDeliveries.map((d) => d.id)).toEqual([
      'd-transit',
      'd-accepted',
      'd-assigned',
    ]);
    expect(queues.stopOrderMap.get('d-transit')).toBe(1);
    expect(queues.stopOrderMap.get('d-assigned')).toBe(3);
    expect(queues.totalActivePayout).toBe(3700);
    expect(queues.completedDeliveries).toHaveLength(1);
    expect(queues.issueDeliveries).toHaveLength(1);
  });

  it('handles empty list and malformed assignedAt gracefully', () => {
    const empty = buildDeliveryQueues([]);
    expect(empty.activeDeliveries).toEqual([]);
    expect(empty.completedDeliveries).toEqual([]);
    expect(empty.issueDeliveries).toEqual([]);
    expect(empty.totalActivePayout).toBe(0);
    expect(empty.stopOrderMap.size).toBe(0);

    const malformed = [
      makeDelivery({ id: 'd-bad', status: 'accepted', assignedAt: 'invalid-date' }),
      makeDelivery({ id: 'd-ok', status: 'accepted', assignedAt: '2026-12-30T10:00:00Z' }),
    ];
    expect(buildDeliveryQueues(malformed).activeDeliveries.map((d) => d.id)).toEqual([
      'd-bad',
      'd-ok',
    ]);
  });

  it('filters deliveries by orderId or area and ignores expired offers', () => {
    const freshExpiry = new Date(Date.now() + 60_000).toISOString();
    const expired = makeDelivery({ id: 'd-exp', expiresAt: '2020-01-01T00:00:00Z' });
    const fresh = makeDelivery({
      id: 'd-fresh',
      orderId: 'ORD-LEKKI',
      expiresAt: freshExpiry,
    });
    const profile = {
      verificationStatus: 'approved',
      isOnline: true,
    } as RiderProfile;

    expect(findPendingOffer([expired, fresh], profile, [])?.id).toBe('d-fresh');
    expect(findPendingOffer([fresh], profile, ['d-fresh'])).toBeNull();
    expect(filterDeliveries([expired, fresh], 'lekki').map((d) => d.id)).toEqual(['d-fresh']);
  });

  it('maps initial stages cleanly', () => {
    expect(getInitialDeliveryStage(makeDelivery({ status: 'accepted' }))).toBe('nav_pickup');
    expect(getInitialDeliveryStage(makeDelivery({ status: 'in_transit' }))).toBe('in_transit');
    expect(getInitialDeliveryStage(makeDelivery({ status: 'delivered' }))).toBe('success');
    expect(getInitialDeliveryStage(undefined)).toBe('assignment');
  });
});

describe('earningsLogic', () => {
  it('parses withdrawal input by stripping non-digits', () => {
    expect(parseWithdrawalInput('₦5,000')).toBe(5000);
    expect(parseWithdrawalInput('abc')).toBe(0);
    expect(parseWithdrawalInput('12500')).toBe(12500);
  });

  it('computes Paystack transfer fee tiers and validates withdrawal amounts', () => {
    expect(computeWithdrawalBreakdown(300)).toEqual({ amount: 300, fee: 0, netAmount: 300 });
    expect(computeExactWithdrawalFees(5000)).toEqual({ amount: 5000, fee: 10, netAmount: 4990 });
    expect(computeExactWithdrawalFees(10000)).toEqual({ amount: 10000, fee: 25, netAmount: 9975 });

    expect(validateWithdrawalAmount(400, 10000, 50000, true).ok).toBe(false);
    expect(validateWithdrawalAmount(6000, 5000, 50000, true).ok).toBe(false);
    expect(validateWithdrawalAmount(5000, 10000, 3000, true).ok).toBe(false);
    expect(validateWithdrawalAmount(5000, 10000, 50000, false).ok).toBe(false);
    expect(validateWithdrawalAmount(5000, 10000, 50000, true)).toEqual({ ok: true });
  });

  it('maps payout statuses and links withdrawal transactions to payout lifecycle', () => {
    expect(getPayoutStatusMeta('requested').label).toBe('Awaiting Approval');
    const mapped = mapRiderTransactions(
      [
        {
          id: 'tx-1',
          riderId: 'r-1',
          type: 'withdrawal',
          amount: 5000,
          balanceAfter: 1000,
          title: 'Withdrawal',
          reference: 'WD-1',
          status: 'processing',
          createdAt: '2026-12-30T10:00:00Z',
        },
        {
          id: 'tx-2',
          riderId: 'r-1',
          type: 'deduction',
          amount: 200,
          balanceAfter: 800,
          title: 'Adjustment',
          reference: 'ADJ-1',
          status: 'completed',
          createdAt: '2026-12-30T10:00:00Z',
        },
      ],
      [
        {
          id: 'p-1',
          riderId: 'r-1',
          amount: 5000,
          fee: 10,
          status: 'requested',
          reference: 'WD-1',
          createdAt: '2026-12-30T10:00:00Z',
        },
      ],
      [],
      []
    );
    expect(mapped[0].status).toBe('Awaiting Approval');
    expect(mapped[1].type).toBe('withdrawal');
  });
});
