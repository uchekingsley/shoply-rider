export type VerificationStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export type DeliveryStatus =
  | 'assigned'
  | 'accepted'
  | 'rejected'
  | 'picked_up'
  | 'in_transit'
  | 'delivered'
  | 'issue_reported';

export interface RiderUser {
  id: string;
  fullName: string;
  email?: string | null;
  phoneNumber?: string | null;
  role: string;
}

export interface RiderProfile {
  id: string;
  userId: string;
  fullName?: string | null;
  email?: string | null;
  phoneNumber?: string | null;
  vehicleType: string;
  plateNumber?: string | null;
  verificationStatus: VerificationStatus;
  isOnline: boolean;
  currentLat?: number | null;
  currentLng?: number | null;
  lastLocationAt?: string | null;
  totalEarnings: number;
  createdAt: string;
}

export interface DeliveryAddress {
  fullName: string;
  phoneNumber: string;
  state: string;
  cityOrLga?: string;
  cityOrLGA?: string;
  streetAddress: string;
  landmark?: string | null;
}

export interface OrderItem {
  productId: string;
  productName: string;
  variationName?: string | null;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface DeliveryOrder {
  id: string;
  status: string;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  deliveryAddress: DeliveryAddress;
  items: OrderItem[];
}

export interface DeliveryAssignment {
  id: string;
  orderId: string;
  riderId: string;
  status: DeliveryStatus;
  riderFee: number;
  issueNote?: string | null;
  assignedAt: string;
  acceptedAt?: string | null;
  deliveredAt?: string | null;
  order?: DeliveryOrder | null;
}

