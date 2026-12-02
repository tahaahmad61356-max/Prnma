# `black` — Android Landscape APK Output Folder

This directory is configured as the target output folder for the landscape-locked Android APK of **द पूर्णिमा (THE PURNIMA)**.

## Environment Status
- Native `.apk` compilation requires **Java JDK 17+**, **Android SDK (`ANDROID_HOME`)**, and **Gradle**.
- Those Android build tools are not installed in this cloud web container, so no binary `.apk` file is pre-generated here.

## Generate the Landscape APK Locally
Run the build script from the project root on a machine with Android Studio / Android SDK installed:

```bash
chmod +x black/build-apk.sh
./black/build-apk.sh
```

This script will:
1. Build the Vite production bundle (`dist/`), including the official logo (`/assets/aistudio/Crimson_Moon_Over_the_Ruined_Temple_d2cef6a2.png`) and landscape manifest (`orientation: "landscape"`).
2. Sync Capacitor Android (`npx cap sync android`).
3. Enforce `android:screenOrientation="landscape"` in `android/app/src/main/AndroidManifest.xml`.
4. Run `./gradlew assembleDebug` and place `Purnima.apk` directly inside `black/`.
