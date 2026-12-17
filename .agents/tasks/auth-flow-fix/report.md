# Auth Flow Fix Report

**Date**: 2025  
**Branch**: Betre  
**Files changed**: `src/Hooks/useContext/AuthContext.js`

---

## Summary

Investigated the sign-in and sign-up flows against the actual backend API contracts (account-service and party-service) and the working reference implementation (bswpublic). Found and fixed one remaining code bug. The core logic from previous commits (`04216b2`, `5a408ab`) is confirmed correct for valid broker/agency accounts.

---

## Step 1 — Reference implementation (bswpublic)

`bswpublic/src/contexts/AuthContext.tsx`:
- Login: saves `{token, user}` to localStorage, calls `fetchOtpVerifiedStatus` and `fetchProfile` after login
- Uses `GET /accounts/me/status` with `verification.is_otp_verified` to check phone status
- Route to dashboard driven by React Router (`router.push('/')`) from the `login()` function

No endpoint or body mismatches found — bswpublic confirms the same field names the mobile app uses.

---

## Step 2 — Backend API contracts

### account-service `POST /auth/login`
**Endpoint**: `POST /auth/login`  
**Request body** (`LoginRequestDto`): `{phonenumber?: string, email?: string, password: string, mfaCode?: string, role?: string}` — provide exactly one of phonenumber or email  
**Response** (`SecureLoginResponseDto`):
```json
{
  "access_token": "...",
  "refresh_token": "...",
  "user": {
    "account_id": "...",
    "party_id": "ETH26-...",
    "profile_name": "...",
    "role": "broker" | "agency" | "user" | ...,
    "app_role": "broker" | "agent" | "household" | ...,
    "status": "active" | "pending_otp" | ...
  },
  "message": "Login successful"
}
```

**Role mapping** (`app-role.mapper.ts`):
- `user` → `household`
- `agency` → `agent`
- `broker` → `broker`
- `employee` → `employee`

### account-service `POST /accounts`
**Endpoint**: `POST /accounts`  
**Request body** (`CreateAccountDto`): `{profile_name, password, role, phonenumber, country}`  
**Valid role values**: `['user', 'agency', 'employee', 'broker', 'sales_rep']`

### account-service `GET /accounts/me/status`
Returns `{...account, verification: {is_otp_verified, requires_otp, can_access_features}}`. Note: `app_role` is NOT stored in the MongoDB schema — it is computed at login time only. This endpoint returns `role` (not `app_role`).

### party-service `PUT /party-profiles/:id`
Accepts `{entity_type, party_type: {id, name}, region, subcity, woreda}`.

---

## Step 3 — Mobile app auth code review

### `src/config/api.js`
All endpoints correct: `ACCOUNT_URL = 'https://account.besewonline.com'`, `PARTY_URL = 'https://party.besewonline.com'`. No issues.

### `src/Hooks/useContext/AuthContext.js`
**`loginWithAPI`**: Sends `{phonenumber, password}` to `POST /auth/login` ✓. Reads `data.user.app_role`, `data.access_token`, `data.refresh_token` ✓. Role resolution chain `[app_role, role]` → `broker|agent` correctly maps. Household accounts blocked ✓.

**`registerWithAPI`**: Sends `{profile_name, password, role, country, phonenumber}` to `POST /accounts` ✓. All fields match `CreateAccountDto`.

**`login()`**: Stores `accountType`, `loggedIn='true'`, `userToken` in AsyncStorage and React state. Calls party-service PUT for both broker and agent roles ✓.

**OTP functions**: `sendOTP`, `verifyOTP`, `resendOTP` use correct endpoints (`/account/otp/send`, `/account/otp/verify`, `/account/otp/resend`) with `{phonenumber}` / `{phonenumber, otp}` bodies ✓.

### `src/screens/auth/LogIn.js`
Passes `+251{local}` to `loginWithPhone`. Checks `result.success`, shows error modal on failure. No issues.

### `src/screens/auth/SignUp.js`
Sends `role.accountApiRole` (`'agency'` or `'broker'`) to `registerWithAPI`. After registration, advances to OTP step (step 3), calls `sendOTP`, navigates to login after OTP verification. ✓

### `src/navigation/TopLevelStack.js`
`resolveNavRole`: `broker → BrokerStack`, `agent/agency → BottomTabAgent`. Guards spinner until `accountType` is set after login. ✓

---

## Step 4 — Mismatches found

### MISMATCH 1 (Fixed): `setIsloading(false)` called too early in `loginWithAPI`

**Problem**: In `loginWithAPI`, `setIsloading(false)` was called immediately after `response.json()`, BEFORE the `login()` function ran. The `login()` function does several async AsyncStorage writes and party-service calls that take 100-500ms. During this window:
- `isloading = false` (global spinner off)  
- `loggedIn = 'false'` (login() hasn't set it yet)
- `TopLevelStack` renders the auth stack → login screen is visible

This caused the described behavior: "shows loading, then reverts to login screen." The loading spinner stopped, the login screen became visible for a moment, and then navigation to the broker/agent dashboard happened — but users saw the brief revert and thought login failed.

**Fix** (`src/Hooks/useContext/AuthContext.js`):
- Removed `setIsloading(false)` from directly after `response.json()`
- Added `setIsloading(false)` to the `!response.ok` early-return path
- Added `setIsloading(false)` to the blocked-role early-return path (`!appRole || !['agent','broker'].includes(appRole)`)
- Added `setIsloading(false)` just before `return {success: true, data}` and before `return loginResult` on the failure path
- The catch block already had `setIsloading(false)` ✓

**Result**: The global loading spinner stays up through the entire `login()` function, so the user never sees the auth stack flash during login. Navigation happens immediately when `login()` finishes setting state.

---

## Step 5 — Items confirmed correct (no fix needed)

| Check | Result |
|---|---|
| `loginWithAPI` sends `{phonenumber, password}` | ✓ Matches `LoginRequestDto` |
| App reads `data.user.app_role` from login response | ✓ Matches `SecureLoginResponseDto.user.app_role` |
| `broker` → `broker` role mapping | ✓ |
| `agency` → `agent` role mapping | ✓ |
| `user` → `household` → blocked | ✓ Household accounts correctly blocked |
| `TopLevelStack` routes `broker` → `BrokerStack` | ✓ |
| `TopLevelStack` routes `agent` → `BottomTabAgent` | ✓ |
| `registerWithAPI` sends correct `role: 'broker' | 'agency'` | ✓ |
| OTP flow is wired (SignUp step 3) | ✓ |
| Agent party-profile PUT | ✓ |
| Broker party-profile PUT | ✓ |
| Production API URLs | ✓ |

---

## Step 6 — Verification checklist

- [x] `loginWithAPI` sends `{phonenumber, password}` — matches account-service `LoginRequestDto`
- [x] Response fields: app reads `data.user.app_role`, `data.access_token`, `data.refresh_token` — matches `SecureLoginResponseDto`
- [x] Role `broker` → `broker`, `agency` → `agent` in app
- [x] `TopLevelStack` navigates `broker → BrokerStack`, `agent → BottomTabAgent`
- [x] Registration sends `{profile_name, password, role, country, phonenumber}` — matches `CreateAccountDto`
- [x] Response from registration: app reads `data.party_id`, saves `appRole` to AsyncStorage
- [x] Household accounts still blocked (role not in `['agent','broker']`)
- [x] Global `isloading` spinner stays up through entire login flow (fix applied)

---

## Note on the test account

The previously investigated account `+251998877656` has `role: 'user'` in MongoDB, which maps to `app_role: 'household'`. The app correctly blocks this account with the message "Invalid credentials. This app is for licensed brokers and agencies only." To allow this account to use the broker app, change `role` to `'broker'` in the accounts collection. This is a database change, not a code change.

For newly registered accounts via the app's SignUp flow, the role is set correctly (`'broker'` or `'agency'`) and login works without additional intervention.
