# Rider Delivery Flow & API Reference

This document maps the actual rider delivery lifecycle, KYC onboarding, wallet/withdrawal flow, and exact REST endpoints implemented in [`src/services/api.ts`](../src/services/api.ts).

## Delivery State Machine

A rider assignment progresses through the following states:

```mermaid
stateDiagram-v2
  [*] --> assigned : Admin assigns order
  assigned --> accepted : POST /rider/deliveries/:id/accept
  assigned --> rejected : POST /rider/deliveries/:id/reject
  accepted --> picked_up : PATCH /status { "picked_up" }
  picked_up --> in_transit : PATCH /status { "in_transit" }
  in_transit --> delivered : POST /complete { pin, podPhotoPath? }

  accepted --> issue_reported : POST /issue { note }
  picked_up --> issue_reported : POST /issue { note }
  in_transit --> issue_reported : POST /issue { note }

  rejected --> [*]
  delivered --> [*]
```

- The TypeScript union `DeliveryStatus` in [`src/types/rider.ts`](../src/types/rider.ts) is:
  ```ts
  type DeliveryStatus =
    | 'assigned'
    | 'accepted'
    | 'rejected'
    | 'picked_up'
    | 'in_transit'
    | 'delivered'
    | 'issue_reported';
  ```
- Conceptually, the happy path completes the delivery via the **4-digit customer PIN** (`assigned` → `accepted` → `picked_up` → `in_transit` → completed, stored as `delivered` on `DeliveryAssignment`).
- Optional **Proof of Delivery (POD)** photos are captured via the camera on `DeliveryPinScreen`, uploaded directly to Supabase Storage using a signed URL (`purpose: 'pod'`, `docType: 'pod-<deliveryId>'`), and passed as `podPhotoPath` to `completeDelivery`.

### Active Delivery Screens

Implemented in [`src/features/deliveries/ActiveDeliveryScreens.tsx`](../src/features/deliveries/ActiveDeliveryScreens.tsx):

1. `AssignmentDetailsScreen` — Shows payout, pickup/drop-off, items; **Accept** / **Decline**.
2. `NavigationToPickupScreen` — Live Mapbox route using `delivery.pickupName` / `delivery.pickupAddress` / `delivery.order?.courierHub` (fallback: **Shoply Express • Ikeja Dispatch Hub**).
3. `ArrivedAtPickupScreen` — Pickup checklist and order number verification.
4. `PickupConfirmationScreen` — Calls `updateStatus(..., 'picked_up')`.
5. In-transit navigation — Calls `updateStatus(..., 'in_transit')` (skipped automatically when `delivery.status === 'in_transit'`) and tracks live GPS.
6. `CustomerArrivalScreen` — Handover instructions and button to enter PIN.
7. `DeliveryPinScreen` — Strict 4-digit customer PIN entry (`maxLength={4}`, `/^\d{4}$/`) + optional POD photo upload → `completeDelivery`.
8. `DeliverySuccessScreen` — Displays earned `riderFee`.
9. `ReportIssueScreen` — Calls `reportIssue` with reason/note.

### Adaptive Location Tracking & Offline Queue

- [`src/services/locationTracker.ts`](../src/services/locationTracker.ts) defines background task `SHOPLY_RIDER_BG_LOCATION` via `expo-task-manager`:
  - **Active delivery:** `timeInterval: 15000ms`, `distanceInterval: 30m`, `minSendMs: 12000ms`, `Location.Accuracy.High` (foreground).
  - **Idle / online:** `timeInterval: 60000ms`, `distanceInterval: 100m`, `minSendMs: 45000ms`, `Location.Accuracy.Balanced`.
- [`src/store/useRiderStore.ts`](../src/store/useRiderStore.ts) flushes queued offline actions (`update_status` and `complete_delivery`, preserving `podPhotoPath`) from [`src/shared/storage/offlineQueue.ts`](../src/shared/storage/offlineQueue.ts).

## Exact API Endpoints (`src/services/api.ts`)

All paths below are relative to `EXPO_PUBLIC_API_URL` (default: `https://shoply-api-7wre.onrender.com/api`). Authenticated endpoints send `Authorization: Bearer <jwt>`.

### Authentication & Account

| Method | Path | Function | Auth |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/login` | `login(identifier, password)` | No (rejects if `user.role !== 'rider'`) |
| `POST` | `/auth/forgot-password` | `forgotPassword(identifier)` | No |
| `POST` | `/auth/verify-reset-code` | `verifyResetCode(identifier, code)` | No |
| `POST` | `/auth/reset-password` | `resetPassword(identifier, code, newPassword)` | No |
| `POST` | `/auth/change-password` | `changePassword(token, currentPassword, newPassword)` | Yes |
| `PATCH` | `/auth/me` | `updatePersonalProfile(token, payload)` | Yes |

### Rider Profile, Availability, Notifications & KYC

| Method | Path | Function | Auth |
| :--- | :--- | :--- | :--- |
| `POST` | `/rider/register` | `registerRider(payload)` *(includes `city`, `emergencyContact`, `vehicleModel`)* | No |
| `GET` | `/rider/me` | `getMe(token)` | Yes |
| `PATCH` | `/rider/availability` | `toggleAvailability(token, isOnline)` | Yes |
| `PATCH` | `/rider/location` | `updateLocation(token, lat, lng)` | Yes |
| `POST` | `/rider/device-token` | `registerDeviceToken(token, expoPushToken)` | Yes |
| `POST` | `/rider/uploads/sign` | `signUpload(token, { purpose, docType, contentType })` | Yes |
| `PATCH` | `/rider/kyc` | `submitKyc(token, payload)` | Yes |
| `PATCH` | `/rider/vehicle` | `updateVehicle(token, { vehicleType?, plateNumber?, vehicleModel? })` | Yes |
| `POST` | `/rider/support-tickets` | `createSupportTicket(token, payload)` | Yes |
| `GET` | `/notifications` | `notificationApi.listNotifications(token)` | Yes |
| `PATCH` | `/notifications/:id/read` | `notificationApi.markNotificationRead(token, id)` | Yes |
| `PATCH` | `/notifications/read-all` | `notificationApi.markAllNotificationsRead(token)` | Yes |

### Deliveries

| Method | Path | Function | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/rider/deliveries` | `listDeliveries(token)` | Yes |
| `GET` | `/rider/deliveries/:deliveryId` | `getDelivery(token, deliveryId)` | Yes |
| `POST` | `/rider/deliveries/:deliveryId/accept` | `acceptDelivery(token, deliveryId)` | Yes |
| `POST` | `/rider/deliveries/:deliveryId/reject` | `rejectDelivery(token, deliveryId)` | Yes |
| `PATCH` | `/rider/deliveries/:deliveryId/status` | `updateStatus(token, deliveryId, 'picked_up' \| 'in_transit')` | Yes |
| `POST` | `/rider/deliveries/:deliveryId/complete` | `completeDelivery(token, deliveryId, pin, podPhotoPath?)` | Yes |
| `POST` | `/rider/deliveries/:deliveryId/issue` | `reportIssue(token, deliveryId, note)` | Yes |

### Wallet, Banks & Withdrawals

| Method | Path | Function | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/rider/wallet` | `getWallet(token)` *(stores `walletBalance`, `totalEarnings`, `transactions`, and `payouts`)* | Yes |
| `GET` | `/rider/banks/list` | `listSupportedBanks(token)` | Yes |
| `GET` | `/rider/banks/resolve` | `resolveBankAccount(token, bankCode, accountNumber)` | Yes |
| `GET` | `/rider/banks` | `listRiderBanks(token)` | Yes |
| `POST` | `/rider/banks` | `addRiderBank(token, payload)` | Yes |
| `PATCH` | `/rider/banks/:bankId/default` | `setDefaultBank(token, bankId)` | Yes |
| `DELETE` | `/rider/banks/:bankId` | `deleteBank(token, bankId)` | Yes |
| `POST` | `/rider/withdrawals` | `withdraw(token, { amount, bankAccountId }, idempotencyKey)` | Yes + `Idempotency-Key` header |

## KYC Onboarding Flow

Implemented in [`src/features/kyc/KycScreens.tsx`](../src/features/kyc/KycScreens.tsx) and [`src/app/(auth)/register.tsx`](../src/app/(auth)/register.tsx):

1. `RegisterScreen` — Collects first name, last name, email, phone number, and password (advances directly to `PersonalInfoScreen`).
2. `PersonalInfoScreen` — City and emergency contact.
3. `VehicleInfoScreen` — Vehicle type (`motorcycle`, `bicycle`, `car`, `van`), plate number, and vehicle model.
4. `DocumentVerifyScreen` — Picks/captures four documents via [`src/services/mediaUpload.ts`](../src/services/mediaUpload.ts):
   - `license` (`driversLicensePath`) — Library
   - `nin` (`idDocumentPath`) — Library
   - `insurance` (`vehicleInsurancePath`) — Library
   - `selfie` (`selfiePath`) — Camera
5. `ReviewApplicationScreen`:
   - Calls `POST /rider/register` with `city`, `emergencyContact`, and `vehicleModel` to create the account and receive `accessToken`.
   - Uploads each selected document to Supabase Storage via `POST /rider/uploads/sign` + `PUT <uploadUrl>`.
   - Calls `PATCH /rider/kyc` with the returned storage paths.

`VerificationStatus` values in [`src/types/rider.ts`](../src/types/rider.ts): `'pending' | 'approved' | 'rejected' | 'suspended'`. Rejected/suspended riders see `profile.rejectionReason` on `AccountRestrictedScreen`.

> **Deferred Stub — `PhoneVerifyScreen`:** `PhoneVerifyScreen` remains in [`src/features/kyc/KycScreens.tsx`](../src/features/kyc/KycScreens.tsx) for future SMS OTP work, but is currently **skipped** in `src/app/(auth)/register.tsx` until backend phone OTP verification endpoints are added.

## Vehicle Types

The ecosystem supports four vehicle types: **`motorcycle`**, **`bicycle`**, **`car`**, and **`van`** (exposed consistently across `VehicleDetailsScreen`, `VehicleInfoScreen`, and `AuthScreen`).

## Wallets & Withdrawals

- Wallet data is fetched via `GET /rider/wallet`, returning `walletBalance`, `totalEarnings`, `transactions`, and `payouts` (all stored in `useRiderStore`).
- Supported banks come from `GET /rider/banks/list` (searchable full list, no 6-bank truncation); `AddBankAccountScreen` resolves account holder names live via `GET /rider/banks/resolve` once 10 digits are entered.
- Saved bank accounts support **Set Default** (`PATCH /rider/banks/:id/default`) and **Delete** (`DELETE /rider/banks/:id`).
- `WithdrawalScreen` enforces a minimum withdrawal of **₦500**, prevents exceeding `availableBalance`, and requires a selected bank account.
- Withdrawals are triggered by `withdrawFromServer` in [`src/store/useRiderStore.ts`](../src/store/useRiderStore.ts) with an `Idempotency-Key` header.
- Incoming delivery offer countdowns in `IncomingOfferModal` read `delivery.expiresAt` (falling back to `45s` if absent).
- Transaction types (`WalletTransactionRecord['type']`): `'earning' | 'bonus' | 'deduction' | 'withdrawal' | 'refund'`.
- Payout statuses (`RiderPayoutRecord['status']`): `'processing' | 'success' | 'failed' | 'reversed'`.
