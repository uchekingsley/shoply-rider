# Shoply Rider Documentation

Welcome to the documentation for the **Shoply Rider** mobile application (`uchekingsley/shoply-rider`), the delivery partner app for the Shoply e-commerce ecosystem built with React Native, Expo, and TypeScript.

## Documentation Index

- **[ECOSYSTEM.md](./ECOSYSTEM.md)** — How all four Shoply repositories connect via the shared REST API, architecture and 4-digit PIN sequence diagrams, local networking setup, shared order status table, interstate/park dispatch notes, and shared validation rules.
- **[DELIVERY_FLOW.md](./DELIVERY_FLOW.md)** — Rider delivery state machine, exact API endpoints from `src/services/api.ts`, KYC onboarding flow, vehicle types, wallet & withdrawal flow (`Idempotency-Key`), background location tracking, offline queue, and known stub notes.
- **[SETUP_AND_RUNBOOK.md](./SETUP_AND_RUNBOOK.md)** — Local setup, environment variables, typecheck/test commands, EAS build profiles, OTA updates (`eas update`), token rotation, and troubleshooting.

## Shoply Ecosystem Repositories

| Repository | Role | GitHub |
| :--- | :--- | :--- |
| **`shoply`** | Customer mobile shopping app (Expo / React Native) | [uchekingsley/shoply](https://github.com/uchekingsley/shoply) |
| **`shoply-rider`** | Delivery partner app (Expo / React Native) — *this repo* | [uchekingsley/shoply-rider](https://github.com/uchekingsley/shoply-rider) |
| **`shoply-admin`** | Operations, KYC approval, dispatch & catalog dashboard | [uchekingsley/shoply-admin](https://github.com/uchekingsley/shoply-admin) |
| **`shoply-api`** | Shared REST backend API (`https://shoply-api-7wre.onrender.com/api`) | [uchekingsley/shoply-api](https://github.com/uchekingsley/shoply-api) |

## Quick Links

- Root overview & feature list: [`../README.md`](../README.md)
- Typed API client: [`../src/services/api.ts`](../src/services/api.ts)
- Shared TypeScript interfaces: [`../src/types/rider.ts`](../src/types/rider.ts)
- EAS build configuration: [`../eas.json`](../eas.json)
- Expo app configuration: [`../app.json`](../app.json)
