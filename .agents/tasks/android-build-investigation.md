# Android Build Investigation Report
**Project:** `C:\Besew\Mobile\besewagency-main`
**React Native version:** 0.73.0
**Date:** Investigation completed

---

## Summary

There is **one hard blocker** and **four significant issues** preventing the app from building and running on Android. The hard blocker is that `JAVA_HOME` is not set and the system Java on `PATH` resolves to JDK 20 (via Oracle's shim at `C:\Program Files\Common Files\Oracle\Java\javapath\java.exe`), while JDK 19 — which Gradle's Windows Registry scan finds first — is **corrupt** (VM fails to initialize). React Native 0.73 / Gradle 8.3 requires **JDK 17**. Additionally, `android/local.properties` is missing (Gradle cannot find the Android SDK), `react-native-reanimated` plugin is commented out of `babel.config.js` (runtime crash on startup), and the Google Maps API key placeholder has not been replaced (maps screens will crash at runtime).

---

## Issue 1 — HARD BLOCKER: Wrong JDK / JAVA_HOME not set

### Evidence
- `$env:JAVA_HOME` → empty (not set at Machine or User level)  
- Active `java` on PATH: `C:\Program Files\Common Files\Oracle\Java\javapath\java.exe` → **Java 20.0.2**  
- Windows Registry (`HKLM:\SOFTWARE\JavaSoft\JDK`) entries:
  - `17.0.12` → `C:\Program Files\Java\jdk-17`
  - `19.0.1` → `C:\Program Files\Java\jdk-19`
  - `20.0.2` → `C:\Program Files\Java\jdk-20`
- `C:\Program Files\Java\jdk-19\bin\java.exe -version` → **"Error occurred during initialization of VM / Failed setting boot class path"** — JDK 19 install is corrupt.
- Gradle scans the Windows Registry and reports `Invalid Java installation found at 'C:\Program Files\Java\jdk-19'` — confirmed corrupt.
- React Native 0.73 / Gradle 8.3 **requires JDK 17**. JDK 17.0.12 is installed and works correctly.

### Fix
1. Set `JAVA_HOME` to the JDK 17 path permanently:
   ```powershell
   [System.Environment]::SetEnvironmentVariable('JAVA_HOME', 'C:\Program Files\Java\jdk-17', 'Machine')
   # Then prepend to PATH:
   $path = [System.Environment]::GetEnvironmentVariable('PATH','Machine')
   [System.Environment]::SetEnvironmentVariable('PATH', "C:\Program Files\Java\jdk-17\bin;$path", 'Machine')
   ```
2. Open a **new terminal** (the current session won't pick up the change).
3. Optionally uninstall or remove the corrupt JDK 19 to stop Gradle from warning every build:
   - Delete or rename `C:\Program Files\Java\jdk-19` (or uninstall via Windows Apps & Features).

---

## Issue 2 — HARD BLOCKER: Missing `android/local.properties`

### Evidence
- `C:\Besew\Mobile\besewagency-main\android\local.properties` → **does not exist**
- The Android SDK is installed at `C:\Users\Hp\AppData\Local\Android\Sdk` (confirmed by `$env:ANDROID_HOME`).
- Without `local.properties`, Gradle cannot locate the SDK and will fail with "SDK location not found."

### Fix
Create the file at `android/local.properties` with the following content:
```properties
sdk.dir=C\:\\Users\\Hp\\AppData\\Local\\Android\\Sdk
```
Note: On Windows, backslashes must be escaped. Alternatively write the path with forward slashes:
```properties
sdk.dir=C:/Users/Hp/AppData/Local/Android/Sdk
```
This file is in `.gitignore` by default and should never be committed.

---

## Issue 3 — STARTUP CRASH: `react-native-reanimated` plugin missing from babel config

### Evidence
- `babel.config.js` (line 8–9):
  ```js
  // plugins: ['react-native-reanimated/plugin', 'babel-plugin-reanimated'],
  ```
  The Reanimated Babel plugin is commented out.
- `react-native-reanimated` v3.8.1 is installed in `node_modules` (package requires the plugin).
- Per [Reanimated v3 docs](https://docs.swmansion.com/react-native-reanimated/docs/fundamentals/getting-started/), the plugin **must** be listed last in the Babel plugins array or the app throws `ReanimatedError: Reanimated 2 failed to create a worklet` at runtime.

### Fix
Edit `babel.config.js`:
```js
module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    ["module:react-native-dotenv", {
      "envName": "APP_ENV",
      "moduleName": "@env",
      "path": ".env",
    }],
    'react-native-reanimated/plugin',   // ← MUST be last
  ],
};
```
After editing, clear the Metro cache: `npx react-native start --reset-cache`

---

## Issue 4 — RUNTIME CRASH: Google Maps API key not configured

### Evidence
- `android/gradle.properties`:
  ```properties
  GOOGLE_MAPS_API_KEY=YOUR_GOOGLE_MAPS_API_KEY
  ```
  This is the literal placeholder string.
- `android/app/build.gradle` injects it into `AndroidManifest.xml`:
  ```groovy
  manifestPlaceholders = [
      GOOGLE_MAPS_API_KEY: project.findProperty('GOOGLE_MAPS_API_KEY') ?: ''
  ]
  ```
- Any screen using `react-native-maps` (v1.9.1 installed) will crash on Android with an `AuthFailure` or black map when the key is missing/invalid.

### Fix
Replace the placeholder in `android/gradle.properties` with your real Google Maps Android API key (restricted to package `com.besew`):
```properties
GOOGLE_MAPS_API_KEY=AIzaSy...your-real-key...
```
Or supply it via user-level gradle properties at `C:\Users\Hp\.gradle\gradle.properties` (recommended — keeps secrets out of the repo).

---

## Issue 5 — BUILD WARNING (non-blocking but slows builds): JDK 19 corrupt registry entry

### Evidence
- Already detailed in Issue 1.
- Gradle re-checks the invalid JDK 19 entry (`C:\Program Files\Java\jdk-19`) on every build with the warning: `"Invalid Java installation found at 'C:\Program Files\Java\jdk-19' (Windows Registry). It will be re-checked in the next build."`
- This does not break the build once JAVA_HOME points to JDK 17, but it adds overhead.

### Fix
Remove the corrupt JDK 19 installation entirely:
1. Uninstall via **Settings → Apps** (search "Java"), or
2. Manually delete `C:\Program Files\Java\jdk-19` (the registry entry will be cleaned on next Java update or can be removed with `reg delete "HKLM\SOFTWARE\JavaSoft\JDK\19.0.1" /f` in an elevated prompt).

---

## Issue 6 — POTENTIAL: `@react-native-community/cli` version mismatch

### Evidence
- `package.json` devDependencies: `"@react-native-community/cli": "^20.2.0"` — this is a very new version (the current release is ~15.x for RN 0.73; v20 targets RN 0.77+).
- The actual RN version is 0.73.0.
- The CLI may attempt to use build scripts or configs that don't match RN 0.73's expected structure.

### Fix
Pin to the CLI version matching RN 0.73:
```json
"@react-native-community/cli": "^12.3.6"
```
Then run `npm install` (or `yarn`). The matching versions are:
- RN 0.73 → CLI v12.x

---

## Issue 7 — INFORMATIONAL: `reactNativeArchitectures` limits emulator use

### Evidence
- `android/gradle.properties`:
  ```properties
  reactNativeArchitectures=armeabi-v7a,arm64-v8a
  ```
- This excludes `x86_64` (the default Android emulator architecture on most modern machines). Builds targeted at ARM will run on ARM emulators/devices but not on x86_64 emulators (they'd need translation or will be slow).

### Fix for development (emulator use)
Add `x86_64` for local development:
```properties
reactNativeArchitectures=armeabi-v7a,arm64-v8a,x86_64
```
Revert before Play Store builds (x86_64 is unnecessary for production APKs).

---

## Issue 8 — INFORMATIONAL: Hermes enabled, JSC flavor still declared

### Evidence
- `android/gradle.properties`: `hermesEnabled=true`
- `android/app/build.gradle`:
  ```groovy
  def jscFlavor = 'org.webkit:android-jsc:+'
  ```
  The `+` version selector is a wildcard. While the `if (hermesEnabled.toBoolean())` block means JSC isn't used when Hermes is on, the wildcard `+` on JSC is flagged by modern Gradle as a dynamic dependency that can cause non-reproducible builds.

### Fix
Not critical while Hermes is enabled, but if JSC is ever toggled back on, replace the wildcard:
```groovy
def jscFlavor = 'org.webkit:android-jsc:r250230'
```

---

## Build Environment Summary

| Item | Status | Value |
|------|--------|-------|
| React Native | ✅ | 0.73.0 |
| node_modules | ✅ | 630 packages installed |
| JAVA_HOME | ❌ | Not set |
| Active Java (PATH) | ❌ | Java 20 (wrong version) |
| JDK 17 present | ✅ | `C:\Program Files\Java\jdk-17` |
| JDK 19 | ❌ | Corrupt (VM fails to init) |
| Gradle version | ✅ | 8.3 (compatible with RN 0.73) |
| Android SDK | ✅ | `C:\Users\Hp\AppData\Local\Android\Sdk` |
| Android SDK platforms | ✅ | android-33, 34, 35, 36 |
| compileSdkVersion | ✅ | 34 |
| buildToolsVersion | ✅ | 34.0.0 |
| NDK | ✅ | 26.3.11579264 present |
| local.properties | ❌ | Missing |
| Reanimated plugin | ❌ | Commented out in babel.config.js |
| Google Maps key | ⚠️ | Placeholder, not real key |
| debug.keystore | ✅ | Present |

---

## Recommended Fix Order

1. **Fix JAVA_HOME** → set to `C:\Program Files\Java\jdk-17`, open new terminal  
2. **Create `android/local.properties`** → point to Android SDK  
3. **Enable Reanimated plugin** in `babel.config.js`  
4. **Replace Google Maps API key** in `android/gradle.properties`  
5. **Fix CLI version** in `package.json` → downgrade to `^12.3.6`, run `npm install`  
6. **Add `x86_64`** to `reactNativeArchitectures` if using an x86_64 emulator  
7. **Remove corrupt JDK 19** to clean up Gradle warnings  

After steps 1–4, running `npx react-native run-android` should succeed and launch the app.
