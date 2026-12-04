# CY-CHATS for Android

**CY-CHATS** converted into a native Android app (`app.arcada.cychats`) powered by **Capacitor 6** while keeping 100% of your Web Crypto end-to-end encryption (RSA-OAEP-2048, AES-256-GCM, PBKDF2-SHA256) and WebRTC DTLS-SRTP calls intact.

---

## What Was Built & Upgraded

### Native Android Architecture (`android/`)
- **Same-Origin `/api/*` Bridge (`MainActivity.java`)**: Serves the bundled UI locally under `https://cy-chats-xxax.arcada.app` and forwards `/api/*` straight through Chromium's native HTTPS stack so your live backend's strict `Origin` check, `HttpOnly` session cookies, and `/api/calls` SSE stream all work natively with zero CORS changes.
- **Privacy & Security Hardening**:
  - `android:allowBackup="false"` and `android:fullBackupContent="false"` so Android Auto Backup never uploads wrapped key bundles or pinned fingerprints to Google Drive.
  - `network_security_config.xml` enforces HTTPS-only (`cleartextTrafficPermitted="false"`).
  - Optional `BLOCK_SCREENSHOTS` (`FLAG_SECURE`) switch ready in `MainActivity.java`.
  - Removed leftover third-party recording/analytics scripts from `index.html`.
- **WebRTC Calls & Permissions (`AndroidManifest.xml`)**: Declared `CAMERA`, `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS`, `POST_NOTIFICATIONS`, and `VIBRATE` (with optional hardware feature flags so tablets without cameras can still install). Capacitor 6's `BridgeWebChromeClient` handles runtime mic/camera permission prompts automatically.
- **Branded Assets**: Custom CY-CHATS adaptive launcher icons (`mdpi` → `xxxhdpi`, round & foreground) and deep forest-green branded splash screens across all portrait and landscape densities.

### Mobile UX & Capacitor Plugins (`src/android.ts`, `src/index.css`)
- **Bottom Navigation Bar**: One-thumb mobile tab bar (**Messages**, **Compose**, **Contacts** with live incoming-request badge, **Security**) that auto-hides when the Android keyboard opens.
- **Hardware Back Button**: Closes open modals/reaction trays first, navigates back from sub-screens to Messages, and cleanly backgrounds the app from root screens.
- **Dynamic Status Bar & Haptics**: Syncs Android status bar color & icon contrast with Light/Dark theme toggles and adds subtle haptic taps on navigation and actions.
- **Mobile Bottom-Sheet Modals**: Modals slide up as native bottom sheets on phone screens with `env(safe-area-inset-bottom)` support and 44px+ touch targets.
- **Performance & Hardening**: Chunked `bytesToBase64()` for faster multi-MB media encryption on Android, single-quote escaping in `esc()`, unused template deps removed, and stale copy fixed.

---

## How to Build the Installable `.apk`

### Option 1 — Automatic APK via GitHub Actions (No Android Studio Needed)
1. Push this folder (`cy-chats-android/`) to your GitHub repository.
2. Open the **Actions** tab → **Build CY-CHATS Android APK** (runs automatically on push to `main`, or click **Run workflow**).
3. Download **`CY-CHATS-android-debug-apk`** (`app-debug.apk`) and install it on your Android phone.

### Option 2 — Build Locally with Android Studio
1. Install **Node.js 20+**, **Java 17**, and **Android Studio**.
2. Run:
   ```bash
   npm install
   npm run cap:sync
   npm run cap:open
   ```
3. In Android Studio, wait for Gradle sync, then choose **Build → Build Bundle(s) / APK(s) → Build APK(s)** (or hit **Run ▶** with your phone connected via USB debugging).

### Option 3 — Build Locally via CLI
```bash
npm install
npm run android:debug
# Output APK:
# android/app/build/outputs/apk/debug/app-debug.apk
```

### Release Build for Google Play (`.aab`)
In Android Studio: **Build → Generate Signed Bundle / APK → Android App Bundle (`.aab`)**, create/select your release keystore, and upload to Google Play Console.
