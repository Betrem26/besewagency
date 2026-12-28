# Play Store Release Guide — Besew

## Step 1: Set Keystore Passwords (ONE-TIME SETUP)

Passwords must NOT be in the project repo. Put them in your **user-level** Gradle file:

**File:** `C:\Users\<YourUsername>\.gradle\gradle.properties`

Add these lines:
```
BESEW_STORE_FILE=besew-release.keystore
BESEW_STORE_PASSWORD=Besew@2025!
BESEW_KEY_ALIAS=besew-key
BESEW_KEY_PASSWORD=Besew@2025!
GOOGLE_MAPS_API_KEY=<your-real-google-maps-api-key>
```

If the file does not exist, create it.

---

## Step 2: Google Maps API Key

1. Go to https://console.cloud.google.com/apis/credentials
2. Find your **Maps SDK for Android** API key
3. Under **Application restrictions → Android apps**, add:
   - Package name: `com.besew`
   - SHA-256 fingerprint: `ED:93:E5:C0:AC:C3:18:A3:43:1F:69:DE:5E:25:09:49:83:C2:7A:5A:03:10:C8:20:13:27:D1:8D:5B:7B:CC:DE`
4. Copy the key value into `GOOGLE_MAPS_API_KEY` above

---

## Step 3: Build the Release Bundle (AAB)

```bash
cd android
.\gradlew bundleRelease
```

Output: `android\app\build\outputs\bundle\release\app-release.aab`

Play Store prefers AAB over APK — always upload the AAB.

---

## Step 4: Before Every Upload — Increment versionCode

In `android/app/build.gradle`, bump **both** values:
```groovy
versionCode 28          // must be higher than last upload (currently 27)
versionName "1.3.28"    // human-readable version shown on Play Store
```

---

## Step 5: Play Console Checklist

- [ ] Upload `app-release.aab` to Internal Testing first
- [ ] Upload 512×512 PNG app icon (under Main store listing)
- [ ] Upload at least 2 phone screenshots
- [ ] Write short description (80 chars max)
- [ ] Write full description
- [ ] Add Privacy Policy URL (required — app collects location, camera, personal data)
- [ ] Complete Content Rating questionnaire
- [ ] Complete Data Safety form (declare: location, camera, name/phone collection)
- [ ] Set app category (Business or Productivity)
- [ ] Set target audience (18+)

---

## Step 6: Data Safety Declaration

Based on the app's permissions and API calls, you must declare:

| Data type | Collected | Shared | Purpose |
|---|---|---|---|
| Name | Yes | No | App functionality |
| Phone number | Yes | No | Account / OTP |
| Email | Yes | No | Account |
| Location (precise) | Yes | No | Map features |
| Photos/Videos | Yes | No | Profile upload |
| User IDs | Yes | No | App functionality |

---

## App Signing Certificate

SHA-256: `ED:93:E5:C0:AC:C3:18:A3:43:1F:69:DE:5E:25:09:49:83:C2:7A:5A:03:10:C8:20:13:27:D1:8D:5B:7B:CC:DE`

Keep `besew-release.keystore` backed up securely — losing it means you can never update the app on Play Store.
