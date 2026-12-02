# Android Packaging Guide — द पूर्णिमा (THE PURNIMA)

This project is pre-configured with **PWA Offline Support** (`vite-plugin-pwa`) and **Capacitor Android Packaging** (`capacitor.config.json`).

## Option A: Install Immediately on Android via PWA
1. Open the deployed HTTPS URL in Chrome on Android.
2. Tap **Install App** in the Main Menu (or Chrome's *Add to Home Screen*).
3. Plays fullscreen offline with cached textures, shaders, and Web Audio synthesis.

## Option B: Build Native Android APK / AAB with Capacitor
1. Build the production web bundle:
   ```bash
   npm install
   npm run build
   ```
2. Install Capacitor Android platform (if not yet added):
   ```bash
   npm install @capacitor/core @capacitor/cli @capacitor/android
   npx cap add android
   npx cap sync android
   ```
3. Build the APK / AAB using Android Studio or Gradle:
   ```bash
   cd android
   ./gradlew assembleRelease   # Outputs app-release.apk
   ./gradlew bundleRelease     # Outputs app-release.aab for Google Play
   ```
