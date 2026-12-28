export type VerificationStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export type DeliveryStatus =
  | 'assigned'
  | 'accepted'
  | 'rejected'
  | 'picked_up'
  | 'in_transit'
  | 'delivered'
  | 'issue_reported'
  | 'returning_to_hub'
  | 'returned_to_hub';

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
  vehicleModel?: string | null;
  city?: string | null;
  emergencyContact?: string | null;
  verificationStatus: VerificationStatus;
  rejectionReason?: string | null;
  idDocumentPath?: string | null;
  driversLicensePath?: string | null;
  vehicleInsurancePath?: string | null;
  selfiePath?: string | null;
  kycSubmittedAt?: string | null;
  isOnline: boolean;
  currentLat?: number | null;
  currentLng?: number | null;
  lastLocationAt?: string | null;
  totalEarnings: number;
  walletBalance?: number;
  createdAt: string;
}

export interface WalletTransactionRecord {
  id: string;
  riderId: string;
  type: 'earning' | 'bonus' | 'deduction' | 'withdrawal' | 'refund';
  amount: number;
  balanceAfter: number;
  title: string;
  reference: string;
  deliveryId?: string | null;
  status: 'completed' | 'processing' | 'failed';
  createdAt: string;
}

export interface BankOption {
  name: string;
  code: string;
}

export interface RiderBankRecord {
  id: string;
  riderId: string;
  bankCode: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  isDefault: boolean;
  createdAt: string;
}

export interface RiderPayoutRecord {
  id: string;
  riderId: string;
  bankAccountId?: string | null;
  bankName?: string | null;
  accountNumber?: string | null;
  accountNumberLast4?: string | null;
  amount: number;
  fee: number;
  netAmount?: number;
  status: 'requested' | 'processing' | 'success' | 'failed' | 'reversed' | 'rejected';
  reference: string;
  providerStatus?: string | null;
  rejectionReason?: string | null;
  failureReason?: string | null;
  processedAt?: string | null;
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
  courierHub?: string | null;
  deliveryAddress: DeliveryAddress;
  items: OrderItem[];
}

export interface DeliveryAssignment {
  id: string;
  orderId: string;
  riderId: string;
  status: DeliveryStatus;
  riderFee: number;
  pickupName?: string | null;
  pickupAddress?: string | null;
  expiresAt?: string | null;
  pinAttempts?: number;
  issueNote?: string | null;
  podPhotoPath?: string | null;
  assignedAt: string;
  acceptedAt?: string | null;
  deliveredAt?: string | null;
  order?: DeliveryOrder | null;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  category: 'order' | 'promo' | 'system' | string;
  isRead: boolean;
  createdAt: string;
}

