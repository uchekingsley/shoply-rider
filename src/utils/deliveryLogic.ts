import type { DeliveryAssignment, RiderProfile } from '../types/rider';
import { parseUtcTimestamp } from './formatters';

export type DeliveryStage =
  | 'assignment'
  | 'nav_pickup'
  | 'arrived_pickup'
  | 'confirm_pickup'
  | 'in_transit'
  | 'arrived_customer'
  | 'pin'
  | 'success'
  | 'report_issue'
  | 'issue_submitted'
  | 'return_to_hub'
  | 'hub_returned';

export function isIssueLikeStatus(status: string): boolean {
  return (
    status === 'issue_reported' ||
    status === 'rejected' ||
    status === 'returning_to_hub' ||
    status === 'returned_to_hub'
  );
}

export function getDeliveryStatusPriority(status: string): number {
  if (status === 'in_transit') return 0;
  if (status === 'picked_up') return 1;
  if (status === 'accepted') return 2;
  return 3;
}

export function sortActiveDeliveries(deliveries: DeliveryAssignment[]): DeliveryAssignment[] {
  return deliveries
    .filter((d) => d.status !== 'delivered' && !isIssueLikeStatus(d.status))
    .sort((a, b) => {
      const pDiff = getDeliveryStatusPriority(a.status) - getDeliveryStatusPriority(b.status);
      if (pDiff !== 0) return pDiff;
      const aTime = parseUtcTimestamp(a.assignedAt) ?? 0;
      const bTime = parseUtcTimestamp(b.assignedAt) ?? 0;
      return aTime - bTime;
    });
}

export function buildDeliveryQueues(deliveries: DeliveryAssignment[]) {
  const activeDeliveries = sortActiveDeliveries(deliveries);
  const completedDeliveries = deliveries.filter((d) => d.status === 'delivered');
  const issueDeliveries = deliveries.filter((d) => isIssueLikeStatus(d.status));
  const totalActivePayout = activeDeliveries.reduce((sum, d) => sum + (d.riderFee || 0), 0);

  const stopOrderMap = new Map<string, number>();
  activeDeliveries.forEach((d, idx) => stopOrderMap.set(d.id, idx + 1));

  return {
    activeDeliveries,
    completedDeliveries,
    issueDeliveries,
    totalActivePayout,
    stopOrderMap,
  };
}

export function filterDeliveries(
  deliveries: DeliveryAssignment[],
  search: string
): DeliveryAssignment[] {
  const q = search.trim().toLowerCase();
  if (!q) return deliveries;
  return deliveries.filter((d) => {
    const addr = d.order?.deliveryAddress;
    const hay = `${d.orderId} ${addr?.fullName || ''} ${addr?.cityOrLga || addr?.cityOrLGA || ''} ${addr?.state || ''}`.toLowerCase();
    return hay.includes(q);
  });
}

export function findPendingOffer(
  deliveries: DeliveryAssignment[],
  profile: RiderProfile | null,
  dismissedOfferIds: string[]
): DeliveryAssignment | null {
  if (!profile?.isOnline || profile?.verificationStatus !== 'approved') return null;
  return (
    deliveries.find((d) => {
      if (d.status !== 'assigned' || dismissedOfferIds.includes(d.id)) return false;
      const expiresMs = parseUtcTimestamp(d.expiresAt);
      if (expiresMs !== null && expiresMs <= Date.now()) return false;
      return true;
    }) || null
  );
}

export function getInitialDeliveryStage(delivery?: DeliveryAssignment): DeliveryStage {
  if (!delivery) return 'assignment';
  switch (delivery.status) {
    case 'accepted':
      return 'nav_pickup';
    case 'picked_up':
    case 'in_transit':
      return 'in_transit';
    case 'delivered':
      return 'success';
    case 'issue_reported':
      return 'issue_submitted';
    case 'returning_to_hub':
      return 'return_to_hub';
    case 'returned_to_hub':
      return 'hub_returned';
    default:
      return 'assignment';
  }
}

export function getDeliveryDisplay(delivery: DeliveryAssignment) {
  const addr = delivery.order?.deliveryAddress;
  const city = addr?.cityOrLga || addr?.cityOrLGA || '';
  const dropoffAddress = addr
    ? [addr.streetAddress, city, addr.state].filter(Boolean).join(', ')
    : 'Customer delivery address';
  return {
    orderNumber: delivery.orderId.slice(0, 8).toUpperCase(),
    payout: delivery.riderFee,
    orderTotal: delivery.order?.total ?? 0,
    pickupName:
      delivery.pickupName ||
      delivery.order?.courierHub ||
      'Shoply Express • Ikeja Dispatch Hub',
    pickupAddress:
      delivery.pickupAddress ||
      delivery.order?.courierHub ||
      'Ikeja Dispatch Hub, Lagos',
    customerName: addr?.fullName || 'Shoply Customer',
    customerPhone: addr?.phoneNumber || '',
    dropoffAddress,
    itemsCount: delivery.order?.items?.length ?? 1,
  };
}
