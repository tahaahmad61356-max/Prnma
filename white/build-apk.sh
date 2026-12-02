#!/usr/bin/env bash
set -euo pipefail

# Build script to package THE PURNIMA into a landscape-locked Android APK inside ./white/
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "1. Checking Java & Android SDK..."
if ! command -v javac >/dev/null 2>&1; then
  echo "ERROR: Java JDK (javac) not found. Install JDK 17+ and Android SDK before building an APK."
  exit 1
fi
if [ -z "${ANDROID_HOME:-}" ] && [ -z "${ANDROID_SDK_ROOT:-}" ]; then
  echo "ERROR: ANDROID_HOME / ANDROID_SDK_ROOT is not set. Install Android SDK & platform-tools."
  exit 1
fi

echo "2. Building production web bundle..."
npm run build

echo "3. Installing/Syncing Capacitor Android platform..."
if [ ! -d "node_modules/@capacitor/android" ]; then
  npm install @capacitor/core @capacitor/cli @capacitor/android
fi
if [ ! -d "android/app" ]; then
  npx cap add android
fi
npx cap sync android

echo "4. Enforcing landscape orientation in AndroidManifest.xml..."
MANIFEST="android/app/src/main/AndroidManifest.xml"
if [ -f "$MANIFEST" ] && ! grep -q 'android:screenOrientation="landscape"' "$MANIFEST"; then
  sed -i 's/<activity /<activity android:screenOrientation="landscape" /g' "$MANIFEST"
fi

echo "5. Compiling Android APK via Gradle..."
cd android
./gradlew assembleDebug
cp app/build/outputs/apk/debug/app-debug.apk "$ROOT_DIR/white/white.apk"
cp app/build/outputs/apk/debug/app-debug.apk "$ROOT_DIR/white/Purnima.apk"

echo "SUCCESS: APK written to white/white.apk and white/Purnima.apk"
