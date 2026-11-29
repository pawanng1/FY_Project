# FYAV Final Build (NagarSeva App)

## Overview
This is the complete and stabilized version of the NagarSeva App (AreaVoice). It is a citizen complaint reporting and resolution platform tailored for municipal tracking. The app handles user authentication, complaint submission with image capturing and geolocation mapping, and provides distinct dashboards for "Citizens" and "Workers."

## Tech Stack
- **Framework**: React Native with Expo (SDK 54)
- **Routing**: Expo Router (File-based routing under `/app`)
- **Styling**: NativeWind / StyleSheet
- **State Management**: Zustand
- **Database / Auth**: Firebase (Firestore, Authentication via Phone & Email)
- **Maps**: `react-native-leaflet-view`
- **Native Modules**: 
  - `react-native-reanimated` (v4.3.0)
  - `react-native-worklets` (v0.8.0)

## Critical Setup & Build Information (DO NOT MODIFY UNLESS NECESSARY)
During the stabilization phase, specific legacy dependencies were pinned to avoid C++ build errors on the cloud:
1. **Reanimated & Worklets**: React Native 0.81.5 removes legacy C++ APIs. We pinned `react-native-reanimated` to `4.3.0` and its required peer dependency `react-native-worklets` to `~0.8.0`.
2. **Expo Doctor**: Due to the required package pinning, warnings from `npx expo-doctor` regarding version mismatches for `react-native-reanimated` and `react-native-worklets` are bypassed using the `expo.install.exclude` array in `package.json`. 
3. **Lockfile**: The `package-lock.json` is critical. If installing on a new machine, **ALWAYS run `npm install --legacy-peer-deps`** so that the correct binary bindings are installed.

## How to Run Development
1. Ensure Node.js is installed.
2. Run `npm install --legacy-peer-deps`.
3. Start the local server: `npx expo start` or `npm run start`.
4. Run on a physical device using the Expo Go app.

## How to Build the Production APK (Cloud Build)
This project is configured to build using EAS (Expo Application Services).
Since there is no local Git tracking initialized, you must pass the NO_VCS flag.

```bash
# Login to your Expo account first
npx eas-cli login

# Trigger the Android build
set EAS_NO_VCS=1
npx eas-cli build --platform android --profile production
```

## AI IDE Instructions (Cursor, Windsurf, Gemini, etc.)
If importing this into an AI IDE:
- Do not run arbitrary `npm install [package]` commands without `--legacy-peer-deps` as it may overwrite the `package-lock.json` and break the EAS build.
- Firebase config is stored in `/src/config/firebase.ts`. Ensure environment variables or tokens are loaded if you plan to regenerate keys.
