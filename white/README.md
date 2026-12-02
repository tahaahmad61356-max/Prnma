# `white` — Android Landscape APK Output Folder

This directory is configured as the output folder for `white.apk` (and `Purnima.apk`) for **द पूर्णिमा (THE PURNIMA)**.

## Environment Status
- Native `.apk` compilation requires **Java JDK 17+**, **Android SDK (`ANDROID_HOME`)**, and **Gradle**.
- Those Android build tools are not installed in this cloud web container, so no binary `.apk` file is pre-generated here.

## Generate `white/white.apk` Locally
Run from the project root on a machine with Android Studio / Android SDK installed:

```bash
chmod +x white/build-apk.sh
./white/build-apk.sh
```

This builds the landscape-locked Capacitor Android APK and copies it to `white/white.apk` and `white/Purnima.apk`.
