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
# The repository may contain an "android" documentation folder without a native project.
# Capacitor checks for the folder itself, so preserve its docs while creating the real platform.
if [ ! -f "android/gradlew" ]; then
  if [ -d "android" ]; then
    if find android -mindepth 1 -maxdepth 1 ! -name "BUILD_ANDROID.md" -print -quit | grep -q .; then
      echo "ERROR: android/ exists but is not a valid Capacitor project and contains files other than BUILD_ANDROID.md."
      exit 1
    fi
    if [ -f "android/BUILD_ANDROID.md" ]; then
      mv android/BUILD_ANDROID.md "$ROOT_DIR/BUILD_ANDROID.md"
    fi
    rmdir android
  fi
  npx cap add android
  if [ -f "$ROOT_DIR/BUILD_ANDROID.md" ]; then
    mv "$ROOT_DIR/BUILD_ANDROID.md" android/BUILD_ANDROID.md
  fi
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
