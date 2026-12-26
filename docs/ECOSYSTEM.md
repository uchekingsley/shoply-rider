# Shoply Ecosystem Overview

All four Shoply applications communicate exclusively through the centralized **`shoply-api`** backend deployed at:

```text
https://shoply-api-7wre.onrender.com/api
```

In `shoply-rider`, `src/services/api.ts` reads `EXPO_PUBLIC_API_URL` and falls back to `https://shoply-api-7wre.onrender.com/api` with trailing slashes stripped.

## Architecture

```mermaid
flowchart LR
  Customer["shoply\n(Customer App)"] -->|HTTPS / REST + Bearer JWT| API["shoply-api\n(Render: /api)"]
  Rider["shoply-rider\n(Rider App)"] -->|HTTPS / REST + Bearer JWT| API
  Admin["shoply-admin\n(Admin Dashboard)"] -->|HTTPS / REST + Bearer JWT| API

  Rider -->|Signed PUT upload| Storage["Supabase Storage\n(KYC & POD photos)"]
  Rider -->|Directions & Geocoding| Mapbox["Mapbox API"]
  API -->|Signs upload URLs| Storage
  API -->|Push notifications| ExpoPush["Expo Push Service"]
  ExpoPush --> Rider
```

- **`shoply`** — Customers browse products, place orders, track deliveries, and receive a **4-digit delivery PIN** for handover verification.
- **`shoply-rider`** — Delivery partners complete KYC, toggle online/offline availability, share live GPS coordinates, navigate via Mapbox, confirm pickup/transit, verify the customer's 4-digit PIN (with optional proof-of-delivery photo), and manage earnings/withdrawals.
- **`shoply-admin`** — Operations staff review rider KYC documents, manage orders, assign deliveries to riders, approve payouts, and handle support/returns.
- **`shoply-api`** — Single source of truth for authentication, role enforcement (`role === 'rider'` is verified on login in `src/services/api.ts`), orders, delivery state transitions, signed storage URLs, wallet ledger, and idempotent withdrawals.

## Order & 4-Digit PIN Handover Sequence

```mermaid
sequenceDiagram
  autonumber
  actor Customer as Customer (shoply)
  participant Admin as Admin (shoply-admin)
  participant API as Backend (shoply-api)
  actor Rider as Rider (shoply-rider)
  participant Storage as Supabase Storage

  Customer->>API: Place order & pay
  API-->>Customer: Order created (status: Processing) + 4-digit delivery PIN
  Admin->>API: Assign rider to order
  API-->>Rider: Push notification / GET /rider/deliveries (status: assigned)

  Rider->>API: POST /rider/deliveries/:id/accept
  API-->>Rider: Delivery status: accepted

  Rider->>API: PATCH /rider/deliveries/:id/status { status: "picked_up" }
  Rider->>API: PATCH /rider/deliveries/:id/status { status: "in_transit" }
  API-->>Customer: Order status: In Transit

  Note over Rider,Customer: Rider arrives at customer drop-off
  Customer-->>Rider: Shares 4-digit delivery PIN

  opt Optional Proof of Delivery photo
    Rider->>API: POST /rider/uploads/sign { purpose: "pod", ... }
    API-->>Rider: Signed uploadUrl & path
    Rider->>Storage: PUT photo blob to uploadUrl
  end

  Rider->>API: POST /rider/deliveries/:id/complete { pin, podPhotoPath? }
  API-->>Rider: Delivery status: delivered + riderFee credited
  API-->>Customer: Order status: Delivered
```

## Local Connection Setup

When pointing `shoply-rider` at a locally running `shoply-api` instance, set `EXPO_PUBLIC_API_URL` in `.env` (including the `/api` suffix) depending on where the app runs:

| Target | `EXPO_PUBLIC_API_URL` | Notes |
| :--- | :--- | :--- |
| **Physical device (Expo Go / Dev Client)** | `http://<YOUR_LAN_IP>:<PORT>/api` | Phone and dev machine must be on the same Wi-Fi network. Use your machine's LAN IP (e.g., `192.168.1.42`), never `localhost`. |
| **Android Emulator** | `http://10.0.2.2:<PORT>/api` | `10.0.2.2` routes to the host machine's loopback interface from inside the Android emulator. |
| **iOS Simulator / Web** | `http://localhost:<PORT>/api` | Simulator and browser share the host loopback interface. |

### `ALLOWED_ORIGINS` (CORS)

Browser-based clients (such as `expo start --web` or `shoply-admin`) require the calling origin to be listed in `shoply-api`'s `ALLOWED_ORIGINS` environment variable. Native iOS/Android requests are not subject to browser CORS, but web previews will fail if the local origin is omitted.

After editing `.env`, restart Metro (`npx expo start --clear`) so Expo re-inlines `EXPO_PUBLIC_*` variables.

## Shared Order Statuses

Order-level statuses shared across the ecosystem:

| Order Status | Meaning | Typical Trigger |
| :--- | :--- | :--- |
| `Processing` | Order confirmed and being prepared for dispatch | Customer completes checkout / payment |
| `Shipped` | Package handed off from warehouse / dispatched | Admin or fulfillment marks order shipped |
| `In Transit` | Rider has picked up the package and is en route | Rider sends `PATCH /rider/deliveries/:id/status` with `in_transit` |
| `Delivered` | Customer received the order and handover was verified | Rider completes delivery with valid 4-digit PIN |
| `Return Requested` | Customer requested a return/refund | Customer submits return request via `shoply` |
| `Cancelled` | Order was cancelled before completion | Customer or admin cancels order |

> **Note:** On the rider side, each `DeliveryAssignment` tracks its own `DeliveryStatus` (`assigned`, `accepted`, `rejected`, `picked_up`, `in_transit`, `delivered`, `issue_reported`), defined in [`src/types/rider.ts`](../src/types/rider.ts).

## Interstate / Park Dispatch Note

Not every Shoply order is fulfilled end-to-end by an intra-city last-mile rider. For **interstate deliveries**, orders may be routed through **motor park / interstate dispatch** rather than direct door-to-door rider handover within a single city. Rider app assignments and live Mapbox routes currently default pickup to the Lagos dispatch hub (`DEFAULT_LAGOS_HUB` in [`src/services/mapbox.ts`](../src/services/mapbox.ts)).

## Shared Validation Rules

Key client-side checks enforced in `shoply-rider` (mirroring ecosystem expectations):

- **Role enforcement:** Login (`POST /auth/login`) rejects any account where `user.role !== 'rider'`.
- **Password length:** Registration UI notes a minimum of 6 characters (`KycScreens.tsx`).
- **Delivery PIN:** `DeliveryPinScreen` requires at least 4 digits (`pin.trim().length < 4`) before calling `completeDelivery` (text input accepts `maxLength={6}`).
- **Withdrawals:** Minimum withdrawal amount is **₦500** (`WithdrawalScreen` in `EarningsFlowScreens.tsx`), amount cannot exceed `availableBalance`, a bank account must be selected, and every server withdrawal request sends an `Idempotency-Key` header.
- **Image uploads:** MIME types are normalized to `image/jpeg`, `image/png`, or `image/webp` in [`src/services/mediaUpload.ts`](../src/services/mediaUpload.ts).
- **Geocoding region:** Mapbox address geocoding in [`src/services/mapbox.ts`](../src/services/mapbox.ts) is scoped to Nigeria (`country=NG`).
- **Session expiry:** Any HTTP `401` response on an authenticated request triggers `unauthorizedHandler` in `src/services/api.ts`, clearing the stored JWT (`shoply_rider_jwt`) and logging the rider out.
