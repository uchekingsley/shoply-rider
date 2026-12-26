# Shoply Rider App

Mobile delivery partner application for the **Shoply** e-commerce ecosystem, built with **React Native** and **Expo**.

## Features
- **Authentication & Onboarding:** Splash, Welcome, Login, and Password Reset flows.
- **Rider KYC:** Multi-step registration, phone verification, personal & vehicle details, document upload, and application review status.
- **Home & Availability:** Online/offline toggle, active assignment summary, and quick stats.
- **Active Delivery Operations:** Assignment details, navigation to pickup, arrival & pickup confirmation, in-transit tracking, customer arrival, 4-digit delivery PIN verification, and issue reporting.
- **Earnings & Payouts:** Wallet balance, transaction history, bank account management, and withdrawal flow.
- **Profile & Support:** Personal/vehicle/KYC details, settings, FAQs, support tickets, and account status.

## Tech Stack
- **Framework:** React Native + Expo (TypeScript)
- **Backend API:** [Shoply Backend API](https://github.com/uchekingsley/shoply-api) (`https://shoply-api-7wre.onrender.com`)
- **Theme:** Obsidian (`#141414`), Fresh Lime (`#94C83D`), Warm Off-White (`#F4F5F2`)

## Project Structure (Feature-Based)
```text
rider/
├── App.tsx
└── src/
    ├── features/
    │   ├── auth/           # Splash, Welcome, Login, Password Reset
    │   ├── kyc/            # Registration & KYC verification screens
    │   ├── home/           # Rider dashboard & online toggle
    │   ├── deliveries/     # Deliveries list, details & active delivery flow
    │   ├── earnings/       # Earnings overview, transactions & withdrawals
    │   ├── notifications/  # Rider alerts
    │   └── profile/        # Profile, settings, support & restricted state
    ├── services/
    │   └── api.ts          # Typed REST client for Shoply Rider API
    └── types/
        └── rider.ts        # TypeScript interfaces
```

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Create a `.env` file in `rider/`:
   ```env
   EXPO_PUBLIC_API_URL=https://shoply-api-7wre.onrender.com
   ```

3. **Run the app:**
   ```bash
   npx expo start
   ```

4. **Type-check:**
   ```bash
   npx tsc --noEmit
   ```

## Documentation
Full ecosystem architecture, delivery flow & API reference, and setup/EAS runbooks live in [`docs/README.md`](docs/README.md).

## Related Repositories
- **Customer App:** [uchekingsley/shoply](https://github.com/uchekingsley/shoply)
- **Backend API:** [uchekingsley/shoply-api](https://github.com/uchekingsley/shoply-api)
- **Admin Dashboard:** [uchekingsley/shoply-admin](https://github.com/uchekingsley/shoply-admin)

