# Tarkeeb · ترکیب — Android app

A small React Native (Expo) app that shows the Tarkeeb web app (https://tarkeeb.pages.dev) full screen.

## How updates work
- **Content and features** (tables, translations, sarf, new pages…): deploy the website as usual
  (`scripts/deploy.sh`). The app loads the newest website on its next start — **no Play Store update needed**.
- **Offline**: the website's service worker saves everything on the phone the first time the app opens
  with internet. After that the app works without internet (and updates itself when online again).
- **Only the app shell** (icon, name, splash, Android behaviour) needs a new Play Store release. That is rare.

## What the app adds to the website
- Android back button: closes a sheet, goes back a page, and leaves the app from Home.
- Worksheet PDFs: "⬇ PDF" opens Android's share sheet (save to Files/Drive, send on WhatsApp…), also offline.
- Links to other sites open in the browser. No "Install app" card inside the app.
- Green splash screen, app icon, status bar.

## Build (automatic)
Every push to the `android` branch runs **Actions → Android** on GitHub:
1. builds `tarkeeb-<version>-<n>.aab` (for Play) and `.apk` (to install on a phone for testing),
2. installs the APK on an Android 15 emulator and tests it (home, Duas, Paras, back button, then
   **airplane mode**: the app must still open and show Al-Baqarah),
3. puts the files in **Releases** (`android-<n>`) and the test screenshots in the `android-results` branch.

### One-time: the upload key (needed before the first Play upload)
Add these 4 **repository secrets** (GitHub → Settings → Secrets and variables → Actions → New repository secret):
`TARKEEB_KEYSTORE_BASE64`, `TARKEEB_KEYSTORE_PASSWORD`, `TARKEEB_KEY_ALIAS`, `TARKEEB_KEY_PASSWORD`.
Without them the build is signed with a test key (fine for testing, not accepted by Play).
Keep a backup of the keystore file and its passwords somewhere safe.

## New Play Store release of the app shell
1. Change `version` in `app.json` (e.g. 1.0.1) — the versionCode is the GitHub run number and always grows.
2. Push to the `android` branch, wait for the green tick, download the `.aab` from Releases.
3. Play Console → your app → Production (or Testing) → Create new release → upload the `.aab`.

## Local development (optional)
`npm ci`, then `npx expo prebuild -p android` and `npx expo run:android` (needs Android Studio).
