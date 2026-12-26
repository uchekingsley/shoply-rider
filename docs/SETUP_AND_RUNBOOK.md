# Setup & Operations Runbook

## Prerequisites

- Node.js (LTS recommended) and `npm`
- Expo CLI (invoked via `npx expo`)
- EAS CLI (`npx eas-cli@latest`) for cloud builds and OTA updates
- A **development build** for testing native modules (`@rnmapbox/maps`, background location, push notifications). Expo Go does not include custom native modules like `@rnmapbox/maps`.

## Local Setup

1. **Install exact locked dependencies:**
   ```bash
   npm ci
   ```

2. **Create a `.env` file** in the repository root:
   ```env
   EXPO_PUBLIC_API_URL=https://shoply-api-7wre.onrender.com/api
   EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN=pk.your_mapbox_public_token
   ```
   - `EXPO_PUBLIC_API_URL` — Base URL of `shoply-api` (must include `/api`; falls back to `https://shoply-api-7wre.onrender.com/api` in `src/services/api.ts`). For local backend URLs (LAN IP, `10.0.2.2`, `localhost`), see [ECOSYSTEM.md](./ECOSYSTEM.md#local-connection-setup).
   - `EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN` — Public Mapbox token (`pk.*`) read by [`src/services/mapbox.ts`](../src/services/mapbox.ts) for map rendering, directions, and Nigeria (`country=NG`) geocoding.

3. **Start the dev server:**
   ```bash
   npx expo start
   ```
   Other npm scripts from [`package.json`](../package.json):
   - `npm run android` — `expo start --android`
   - `npm run ios` — `expo start --ios`
   - `npm run web` — `expo start --web`

## Checks & Testing

Run these before committing or opening a PR:

```bash
npx tsc --noEmit   # TypeScript typecheck (also: npm run typecheck)
npm test           # Jest test suite (jest-expo preset)
```

## EAS Build Profiles

Defined in [`eas.json`](../eas.json) (all profiles point `EXPO_PUBLIC_API_URL` at `https://shoply-api-7wre.onrender.com/api`):

| Profile | Channel | Distribution | Android Output | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **`development`** | `development` | `internal` | APK | `developmentClient: true` — use for local dev with native modules (`@rnmapbox/maps`, etc.) |
| **`preview`** | `preview` | `internal` | Release APK (`arm64-v8a`) | Uses `:app:assembleRelease -PreactNativeArchitectures=arm64-v8a` for smaller, faster internal Android QA builds |
| **`production`** | `production` | Store | Default (AAB) | `autoIncrement: true` with `appVersionSource: "remote"` |

Example commands:

```bash
npx eas-cli@latest build --profile development --platform android
npx eas-cli@latest build --profile preview --platform android
npx eas-cli@latest build --profile production --platform android
```

## Over-the-Air (OTA) Updates

`app.json` configures `runtimeVersion` with `"policy": "appVersion"`, and `expo-updates` is installed. JS/asset-only changes (no native dependency or `app.json` plugin changes) can be pushed over the air to matching channels:

```bash
npx eas-cli@latest update --branch preview --message "Describe your fix"
npx eas-cli@latest update --branch production --message "Describe your release"
```

If you add/upgrade a native package or change plugins in `app.json`, create a **new native build** instead of sending an OTA update.

## Token & Secret Rotation

- **Rider JWT (`shoply_rider_jwt`):** Stored in `expo-secure-store` on iOS/Android (and `localStorage` fallback on web) via [`src/shared/storage/secureStorage.ts`](../src/shared/storage/secureStorage.ts). On any `401` response, `src/services/api.ts` invokes `unauthorizedHandler`, deleting the token and returning the rider to login. Changing the backend JWT signing secret immediately forces all riders to re-authenticate.
- **Mapbox Access Token (`EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN`):** Generate a new restricted `pk.*` token in the Mapbox dashboard, update local `.env` and EAS environment variables/secrets for the affected build profiles, trigger a new build (or OTA update if only JS env is inlined), then revoke the old token.
- **Expo Push Token:** Registered via `POST /rider/device-token`. Re-registers on fresh login / device token changes.

## Troubleshooting

| Symptom | Cause / Fix |
| :--- | :--- |
| **Network request failed** on physical device | Using `localhost` in `.env`. Replace with your machine's LAN IP (`http://<LAN_IP>:<PORT>/api`) or use the Render URL. Restart with `npx expo start --clear`. |
| **Network request failed** on Android Emulator | Use `http://10.0.2.2:<PORT>/api` instead of `localhost`. |
| **CORS error on web preview** | Add the local web origin to `shoply-api`'s `ALLOWED_ORIGINS` env var and restart the API. |
| **Map blank or route returns `null`** | `EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN` is missing, empty, or invalid. Check `getMapboxToken()` in `src/services/mapbox.ts`. Note that `@rnmapbox/maps` requires a development or preview build, not Expo Go. |
| **401 / instant logout on API calls** | Stored JWT expired or backend secret rotated. Log in again to obtain a fresh token. |
| **Login rejects valid account** | `riderApi.login` enforces `data.user.role === 'rider'`. Customer/admin accounts cannot sign into the rider app. |
| **Upload fails during KYC or POD** | Signed Supabase upload URLs expire quickly. Retry picking/uploading the image so a fresh URL is requested from `POST /rider/uploads/sign`. |
| **Background location not updating** | Confirm "Allow all the time" location permission is granted on Android/iOS, and test on a real device/dev build rather than web or simulator. |
| **Env changes not picked up** | Metro caches inlined `EXPO_PUBLIC_*` variables. Restart with `npx expo start --clear`. |
