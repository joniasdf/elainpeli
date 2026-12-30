# Taptitaptap Android

Offline Android app for the Taptitaptap children's game. The APK contains the same HTML, CSS, JavaScript, images, WebP animations, sounds, spoken names and font as the GitHub Pages site. The app does not request the `INTERNET` permission.

The web game stays at the repository root so GitHub Pages keeps serving `index.html`. This folder only wraps those files.

## Requirements

- JDK 17 or newer
- Android SDK with platform 35 and build-tools 35
- A release keystore kept outside the repository

## Build

Copy the web game into the app assets and assemble a signed APK:

```bash
cd android
cp /path/to/keystore.properties.example keystore.properties
# edit keystore.properties so it points at your local keystore
./gradlew copyReleaseApk
```

The signed file is written to `android/dist/Taptitaptap.apk`.

`keystore.properties`, `*.jks` and `local.properties` are gitignored. Do not commit the signing key or its passwords. Future updates must be signed with the same key.

## Behaviour

- Package name: `fi.rapanen.elainpiha`
- Launcher name: Taptitaptap
- Version: 1.5.1 (`versionCode` 10)
- The game loads from `file:///android_asset/www/index.html`
- Audio still starts from the child's tap
- The back button does not leave the game
- Parent settings can call screen pinning (`Pin screen` / `Unpin`, or `Kiinnitä näyttö` / `Vapauta näyttö`) with no extra permission
- The launch screen uses the same sky colour as the web splash so the WebView does not flash white
- Source links on the credits page stay inside the app until a parent confirms a dialog. The dialog follows the language chosen in parent settings. The web credits page is unchanged.
