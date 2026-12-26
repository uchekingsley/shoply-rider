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
2. `NavigationToPickupScreen` — Live Mapbox turn-by-turn route to `DEFAULT_LAGOS_HUB`.
3. `ArrivedAtPickupScreen` — Pickup checklist and order number verification.
4. `PickupConfirmationScreen` — Calls `updateStatus(..., 'picked_up')`.
5. In-transit navigation — Calls `updateStatus(..., 'in_transit')` and tracks live GPS.
6. `CustomerArrivalScreen` — Handover instructions and button to enter PIN.
7. `DeliveryPinScreen` — 4-digit customer PIN entry + optional POD photo upload → `completeDelivery`.
8. `DeliverySuccessScreen` — Displays earned `riderFee`.
9. `ReportIssueScreen` — Calls `reportIssue` with reason/note.

### Adaptive Location Tracking & Offline Queue

- [`src/services/locationTracker.ts`](../src/services/locationTracker.ts) defines background task `SHOPLY_RIDER_BG_LOCATION` via `expo-task-manager`:
  - **Active delivery:** `timeInterval: 15000ms`, `distanceInterval: 30m`, `minSendMs: 12000ms`, `Location.Accuracy.High` (foreground).
  - **Idle / online:** `timeInterval: 60000ms`, `distanceInterval: 100m`, `minSendMs: 45000ms`, `Location.Accuracy.Balanced`.
- [`src/store/useRiderStore.ts`](../src/store/useRiderStore.ts) supports flushing queued offline actions (`update_status` and `complete_delivery`) from [`src/shared/storage/offlineQueue.ts`](../src/shared/storage/offlineQueue.ts).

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

### Rider Profile, Availability & KYC

| Method | Path | Function | Auth |
| :--- | :--- | :--- | :--- |
| `POST` | `/rider/register` | `registerRider(payload)` | No |
| `GET` | `/rider/me` | `getMe(token)` | Yes |
| `PATCH` | `/rider/availability` | `toggleAvailability(token, isOnline)` | Yes |
| `PATCH` | `/rider/location` | `updateLocation(token, lat, lng)` | Yes |
| `POST` | `/rider/device-token` | `registerDeviceToken(token, expoPushToken)` | Yes |
| `POST` | `/rider/uploads/sign` | `signUpload(token, { purpose, docType, contentType })` | Yes |
| `PATCH` | `/rider/kyc` | `submitKyc(token, payload)` | Yes |
| `PATCH` | `/rider/vehicle` | `updateVehicle(token, { vehicleType?, plateNumber? })` | Yes |
| `POST` | `/rider/support-tickets` | `createSupportTicket(token, payload)` | Yes |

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
| `GET` | `/rider/wallet` | `getWallet(token)` | Yes |
| `GET` | `/rider/banks/list` | `listSupportedBanks(token)` | Yes |
| `GET` | `/rider/banks` | `listRiderBanks(token)` | Yes |
| `POST` | `/rider/banks` | `addRiderBank(token, payload)` | Yes |
| `POST` | `/rider/withdrawals` | `withdraw(token, { amount, bankAccountId }, idempotencyKey)` | Yes + `Idempotency-Key` header |

## KYC Onboarding Flow

Implemented in [`src/features/kyc/KycScreens.tsx`](../src/features/kyc/KycScreens.tsx) and [`src/app/(auth)/register.tsx`](../src/app/(auth)/register.tsx):

1. `RegisterScreen` — Collects first name, last name, email, phone number, and password.
2. `PhoneVerifyScreen` — OTP input UI (**currently a stub**, see note below).
3. `PersonalInfoScreen` — City and emergency contact.
4. `VehicleInfoScreen` — Vehicle type, plate number, and vehicle model.
5. `DocumentVerifyScreen` — Picks/captures four documents via [`src/services/mediaUpload.ts`](../src/services/mediaUpload.ts):
   - `license` (`driversLicensePath`) — Library
   - `nin` (`idDocumentPath`) — Library
   - `insurance` (`vehicleInsurancePath`) — Library
   - `selfie` (`selfiePath`) — Camera
6. `ReviewApplicationScreen`:
   - Calls `POST /rider/register` to create the account and receive `accessToken`.
   - Uploads each selected document to Supabase Storage via `POST /rider/uploads/sign` + `PUT <uploadUrl>`.
   - Calls `PATCH /rider/kyc` with the returned storage paths.

`VerificationStatus` values in [`src/types/rider.ts`](../src/types/rider.ts): `'pending' | 'approved' | 'rejected' | 'suspended'`.

> **Known Stub — `PhoneVerifyScreen`:** In [`src/features/kyc/KycScreens.tsx`](../src/features/kyc/KycScreens.tsx), `PhoneVerifyScreen` renders a 4-digit OTP input, but pressing **Verify & Continue** invokes `onNext` directly without calling any backend OTP verification endpoint.

## Vehicle Types

The ecosystem supports four vehicle types: **`motorcycle`**, **`bicycle`**, **`car`**, and **`van`**.

| Screen / File | Options Exposed |
| :--- | :--- |
| `VehicleDetailsScreen` ([`src/features/profile/ProfileFlowScreens.tsx`](../src/features/profile/ProfileFlowScreens.tsx)) | `motorcycle`, `bicycle`, `car`, `van` |
| `KycDraft` / `VehicleInfoScreen` ([`src/features/kyc/KycScreens.tsx`](../src/features/kyc/KycScreens.tsx)) | `motorcycle`, `bicycle`, `van` |
| `AuthScreen` ([`src/features/auth/AuthScreen.tsx`](../src/features/auth/AuthScreen.tsx)) | `motorcycle`, `bicycle`, `van` |

## Wallets & Withdrawals

- Wallet data is fetched via `GET /rider/wallet`, returning `walletBalance`, `totalEarnings`, `transactions`, and `payouts`.
- Supported banks come from `GET /rider/banks/list`; rider-saved banks are managed via `GET /rider/banks` and `POST /rider/banks`.
- `WithdrawalScreen` enforces a minimum withdrawal of **₦500**, prevents exceeding `availableBalance`, and requires a selected bank account.
- Withdrawals are triggered by `withdrawFromServer` in [`src/store/useRiderStore.ts`](../src/store/useRiderStore.ts), which generates a unique `Idempotency-Key` header per request:
  ```ts
  const idempotencyKey = `wd-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  ```
  This prevents duplicate debits if a request is retried on a flaky mobile network.
- Transaction types (`WalletTransactionRecord['type']`): `'earning' | 'bonus' | 'deduction' | 'withdrawal' | 'refund'`.
- Payout statuses (`RiderPayoutRecord['status']`): `'processing' | 'success' | 'failed' | 'reversed'`.
