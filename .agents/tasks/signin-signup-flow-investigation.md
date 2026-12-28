# Sign In / Sign Up Flow Investigation

**Date**: 2025  
**Scope**: Mobile app (besewagency-main) ↔ account-service ↔ party-service  
**Key Finding (lead)**: The test account `+251998877656` (Bissratt Yiradu Amisalu) has `role: "user"` in the database. The server's `app-role.mapper.ts` maps `role: "user"` → `app_role: "household"`. The mobile app's `loginWithAPI` function in `AuthContext.js` checks whether the resolved `appRole` is in `['agent', 'broker']` — it is not — and **returns `{success: false, message: '…broker/agencies only…'}` without navigating**. The error message is shown via the `SuccessFailModal` in `LogIn.js`, so it is visible. The fix is to change the account's role to `broker` in the database.

---

## 1. Sign In Flow (mobile → account-service)

### 1.1 Login Screen — `src/screens/auth/LogIn.js`

**Fields collected:**
- Phone (local digits, prepended with `+251` before sending) — `localPhone` state, `TextInput` strips non-digits, max 10 chars
- Password — `password` state, minimum 8 chars

**Client-side validation (lines ~43–59):**
1. Strip non-digits from phone, remove leading `0`; must be ≥ 9 digits → error "invalid_phone"
2. Password must not be empty → "enter_password_error"
3. Password must be ≥ 8 chars → "password_min_length"

**What the screen calls:**
```js
const result = await loginWithPhone(fullPhone(), password);
// loginWithPhone is a thin wrapper: loginWithAPI(phone, password, {forcePhone:true})
```

If `result.success` is false, the `SuccessFailModal` is shown with `result.message`. If true, navigation is handled implicitly by `TopLevelStack` reacting to the `loggedIn` state change.

---

### 1.2 `loginWithAPI` in `AuthContext.js` — full trace

**File:** `src/Hooks/useContext/AuthContext.js`

**Step 1 — POST /auth/login** (account-service)
```js
const url = ACCOUNT_URL + '/auth/login';   // https://account.besewonline.com/auth/login
const body = isPhone
  ? {phonenumber: loginIdentifier, password}
  : {email: loginIdentifier, password};
```

**Step 2 — GET /accounts/me/status** (account-service, with the returned token)
```js
const statusResult = await getAccountStatus(accessToken);
const accountInfo  = statusResult?.success ? statusResult.data || {} : {};
```

**Step 3 — Role resolution (the critical path)**

The function builds an `explicitServerRole` by scanning these fields in order:
```js
const explicitServerRole = [
  userObject.app_role,   // primary — new API spec field
  userObject.appRole,
  accountInfo.app_role,
  accountInfo.appRole,
  userObject.role,       // account-service 'broker' role is reliable
  accountInfo.role,
].find(value => ['agent', 'agency', 'broker', 'household'].includes(String(value || '').toLowerCase()));
```

`serverRoleIsTrusted` is set to true only when `explicitServerRole` is one of `['broker', 'agency', 'agent', 'broker']` — notably **`household` is excluded from "trusted"**.

```js
const serverRoleIsTrusted =
  explicitServerRole && ['broker', 'agency', 'agent', 'broker'].includes(
    String(explicitServerRole).toLowerCase(),
  );
```

Then `appRole` is resolved:
```js
let appRole = serverRoleIsTrusted
  ? getRoleFromAccountType(explicitServerRole)
  : getRoleFromAccountType(storedAppRole) ||
    getRoleFromAccountType(explicitServerRole);
```

**Step 4 — The block gate**

```js
if (!appRole || !['agent', 'broker'].includes(appRole)) {
  return {
    success: false,
    message: 'Invalid credentials. This app is for licensed brokers and agencies only.',
  };
}
```

This is the line that blocks `role: "user"` / `app_role: "household"` accounts and returns them to the login screen. The `LogIn.js` screen picks up this `result.message` and shows it in the `SuccessFailModal`.

**Step 5 — `login()` stores everything**

If `appRole` passes the gate, `login(data)` is called. It persists:
- `AsyncStorage.setItem('loggedIn', 'true')` → triggers `TopLevelStack` re-render
- `AsyncStorage.setItem('accountType', role)`
- `AsyncStorage.setItem('userToken', token)`
- etc.

`login()` itself also gates: if `appRole` is not `agent` or `broker`, it returns `{success: false, message: 'This account is for household users...'}`.

---

### 1.3 API endpoint details

**File:** `src/config/api.js`

| Constant | URL |
|---|---|
| `ACCOUNT_URL` | `https://account.besewonline.com` |
| `PARTY_URL` | `https://party.besewonline.com` |
| `AGENCY_URL` | `https://agency.besewonline.com` |
| `JOB_URL` | `https://job.besewonline.com` |

Endpoints called during login:
- `POST https://account.besewonline.com/auth/login`
- `GET  https://account.besewonline.com/accounts/me/status`

---

### 1.4 account-service: `POST /auth/login`

**File:** `src/controllers/account-login.controller.ts` → `src/services/account-login.service.ts`

**Rate limit:** 5 attempts/minute per IP (`@Throttle`)

**Request body** (`LoginRequestDto`):
- `phonenumber?: string` — E.164 format required when using phone
- `email?: string`
- `password: string`
- `mfaCode?: string` (optional, MFA not yet implemented)
- `role?: string` — optional hint to disambiguate same phone registered under multiple roles

**Service logic summary:**
1. Normalize phone/email
2. Security check (rate limit, lockout) → `loginSecurityService.checkLoginSecurity()`
3. Find account in MongoDB: `AccountModel.findOne({phonenumber: ...})`
4. Block if `status === 'inactive'` or `is_active === false`
5. `bcrypt.compare(password, user.password)` for password match
6. Build JWT payload including `app_role` (from `mapAccountRoleToAppRole(user.role)`)
7. Sign `access_token` (24h) and `refresh_token` (7d)

**`mapAccountRoleToAppRole` logic** (`src/utility/app-role.mapper.ts`):
```ts
case 'user':     return 'household';
case 'agency':   return 'agent';
case 'broker':   return 'broker';
case 'employee': return 'employee';
case 'admin':    return 'admin';
```

**Response shape** (`SecureLoginResponseDto`):
```json
{
  "access_token": "...",
  "refresh_token": "...",
  "user": {
    "account_id": "...",
    "party_id": "ETH26-...",
    "profile_name": "Bissratt Yiradu Amisalu",
    "role": "user",
    "app_role": "household",
    "status": "active"
  },
  "message": "Login successful"
}
```

The server **does return HTTP 200/201** (the login itself succeeds), but `app_role: "household"` is what it sets on `data.user.app_role`.

---

### 1.5 `GET /accounts/me/status`

**File:** `src/controllers/account-create.controller.ts` lines ~135–165

Returns the full account document plus:
```json
{
  "verification": {
    "is_otp_verified": true,
    "requires_otp": false,
    "can_access_features": true
  }
}
```

This is called after login to get a fuller picture of `app_role`. Because the account has `role: "user"`, this endpoint also returns `role: "user"`.

---

## 2. Sign Up / Registration Flow

### 2.1 Registration Screens — `src/screens/auth/SignUp.js`

**3-step flow:**

**Step 0 — Account type selection**  
Two options offered:
| UI Option | `appRole` | `accountApiRole` | `partyType` |
|---|---|---|---|
| Agency | `agent` | `agency` | 2 |
| Broker | `broker` | `broker` | 3 |

No "Household" option is presented. This is intentional — this app is for brokers/agencies only. Households register at `besewonline.com`.

**Step 1 — Details**  
- Full name (`form.name`) — min 2 chars
- Phone local digits (`form.phoneLocal`) — 9 digits, prepended with `+251`
- Region (required dropdown) — from `ETHIOPIA_REGIONS` list
- Subcity (optional) — dropdown for Addis Ababa, free text otherwise
- Woreda (optional free text)

**Step 2 — Security**  
- Password — min 8 chars
- Confirm password — must match

**Step 3 — OTP** *(dead step)*  
The UI renders a step 3 OTP screen (renders if `step === 3`), but the button press logic only goes to `step === 2` maximum (the `handleRegister` call), and `handleRegister` on success sets `modal.goLogin = true` and navigates to login screen. `step === 3` is never reached by the normal flow.

---

### 2.2 `registerWithAPI` in `AuthContext.js`

**Endpoint:** `POST https://account.besewonline.com/accounts`

**Request body sent:**
```json
{
  "profile_name": "<name>",
  "password": "<password>",
  "role": "broker",
  "country": "Ethiopia",
  "phonenumber": "+251XXXXXXXXX"
}
```
Note: `app_role` and `email` are excluded from the actual `payload` object (only listed above). `email` is included only if provided (it is not collected in the SignUp UI).

**On success:**
1. Saves `appRole` to `AsyncStorage.setItem('appRole', appRole)` — this is the critical device-side role hint
2. Saves `pendingRegistration` to AsyncStorage with `{phonenumber, appRole, accountApiRole, partyType, name, region, subcity, woreda}`
3. Shows success modal → navigates to `'login'`

No token is returned from registration; the user is sent to the login screen.

---

### 2.3 account-service: `POST /accounts`

**File:** `src/controllers/account-create.controller.ts`, `POST /` handler (line ~363)

**Required fields in `CreateAccountDto`:**
- `profile_name` (required)
- `password` (required, min 6 chars)
- `role` — enum `['user', 'agency', 'employee', 'broker', 'sales_rep']` (optional, defaults to `'user'`)
- `phonenumber` (optional, E.164)
- `country` (optional, defaults to `'Ethiopia'`)

**Rate limit:** 3 registrations per 5 minutes per IP

**What it creates in MongoDB (Account schema):**
- Auto-generates `party_id` (e.g. `ETH26-3-BB-002`) and `account_id`
- Sets `status: 'pending_otp'` by default
- Sets `is_otp_verified: false` by default

**Response** (`AccountResponseDto`):
```json
{
  "account_id": "...",
  "party_id": "ETH26-3-BB-002",
  "profile_name": "...",
  "role": "broker",
  "status": "pending_otp",
  "message": "Account created successfully..."
}
```

**No `app_role` is stored in the account schema** — the mapping is done at login time by `mapAccountRoleToAppRole()`. There is no `app_role` column in the Account MongoDB schema.

---

### 2.4 Party profile creation after registration

**Two mechanisms exist:**

**A. Pulsar event (account-service → party-service) — currently disabled in party-service**

`account-login.service.ts` has `createPartyProfile()` which publishes to Pulsar topic `persistent://besew/account/account`. The `ProfileEventProcessor` in party-service (`src/services/event-processors/profile.event-processor.ts`) _was_ subscribing to this topic but the subscription is now **commented out** (the `initializeSubscription()` call in `onModuleInit` is commented out, lines ~100–145). This means account-service Pulsar events for new registrations are **not consumed by party-service**.

**B. Direct call (account-service login for Google OAuth) — only for Google users**

`account-login.service.ts`'s `validateGoogleUser()` calls `createPartyProfile()` which publishes to Pulsar — again only for Google OAuth users.

**C. Mobile app creates it after login (for brokers)**

In `login()` in `AuthContext.js`, after a successful login for brokers:
```js
await fetch(`${PARTY_URL}/party-profiles/${encodeURIComponent(resolvedPartyId)}`, {
  method: 'PUT',
  headers: {Authorization: `Bearer ${token}`},
  body: JSON.stringify({entity_type: 'BROKER', party_type: {id:3, name:'broker'}, region: ...}),
});
```
This `PUT` call is a best-effort update (errors are silently swallowed). It only fires if `resolvedPartyId` is set and `role === 'broker'`.

**Conclusion:** For the normal mobile-app broker/agency registration flow, **no party profile is created automatically at registration time**. The party profile must be created by either:
- The mobile app calling party-service after first login
- The user manually completing their profile in the app

---

### 2.5 OTP Verification

**Position in flow:** OTP is _not_ part of registration. After registration, the account has `status: 'pending_otp'`. OTP is sent/verified from within the app after login, via:
- `POST https://account.besewonline.com/account/otp/send` — body: `{phonenumber}`
- `POST https://account.besewonline.com/account/otp/verify` — body: `{phonenumber, otp}`
- `POST https://account.besewonline.com/account/otp/resend` — body: `{phonenumber}`

The SignUp screen's Step 3 OTP panel exists in the JSX but the step counter stops at step 2 in `handleRegister`. **OTP is effectively skipped during registration** — users proceed directly to login.

---

## 3. Role and Navigation Resolution

### 3.1 Role → Dashboard mapping

After `loginWithAPI` resolves `appRole` to `'broker'` or `'agent'`, the `login()` function stores it in `AsyncStorage` as `'accountType'`. Then `TopLevelStack.js` reads from `AuthContext`:

```js
const {loggedIn, accountType, userInfo, isloading} = useContext(AuthContext);
const role = accountType || userInfo?.appRole;
const isLoggedIn = loggedIn === 'true';
const navRole = useMemo(() => resolveNavRole(role), [role]);
```

`resolveNavRole()` in `TopLevelStack.js`:
```js
function resolveNavRole(accountType) {
  if (accountType === 'broker' || accountType === 2 || accountType === '2') return 'broker';
  if (accountType === 'agent'  || accountType === 1 || accountType === '1' ||
      accountType === 'agency' || accountType === 3 || accountType === '3') return 'agent';
  return 'broker'; // safe default
}
```

**Dashboard rendered:**
- `broker` → `<BrokerStack />` (screen name `"broker"`)
- `agent` → `<BottomTabAgent />` (screen name `"agent"`)

### 3.2 What causes a user to be blocked and sent back to Welcome

There are two block points:

**Block 1 — `loginWithAPI` (AuthContext.js)**
```js
// After role resolution
if (!appRole || !['agent', 'broker'].includes(appRole)) {
  return {
    success: false,
    message: 'Invalid credentials. This app is for licensed brokers and agencies only.',
  };
}
```
Result: `result.success === false` → `LogIn.js` calls `showError(result.message)` → `SuccessFailModal` appears. User remains on LogIn screen.

**Block 2 — `login()` function (AuthContext.js)**  
If `appRole` is `'household'` or null, the same check inside `login()`:
```js
if (!role || !['agent', 'broker'].includes(role)) {
  return {success: false, message: 'This account is for household users...'};
}
```

**Block 3 — `isLoggedIn()` on app start (AuthContext.js)**  
When the app restarts and loads from AsyncStorage, if `normalizedType === 'household'`:
```js
if (normalizedType === 'household') {
  await AsyncStorage.multiRemove([...]);
  setaccountType(null);
  setLoggedIn('false');
  ...
}
```
This clears the session and shows the auth stack.

---

## 4. The Test Account Block — Exact Trace

**Account:** Bissratt Yiradu Amisalu, phone `+251998877656`  
**Server data:** `role: "user"`, `app_role: "household"` (derived at login time)

### Step-by-step trace:

1. User enters phone `0998877656`, password → `LogIn.js` calls `loginWithPhone("+251998877656", password)`
2. `loginWithAPI` sends `POST https://account.besewonline.com/auth/login` with `{phonenumber: "+251998877656", password: "..."}`
3. Server finds account, password matches, calls `mapAccountRoleToAppRole("user")` → returns `"household"`
4. Server returns HTTP 201 with `{access_token: "...", user: {role: "user", app_role: "household", ...}}`
5. `loginWithAPI` builds `explicitServerRole`:
   - Scans: `userObject.app_role = "household"` → matches `['agent', 'agency', 'broker', 'household']` → **stops here, sets `explicitServerRole = "household"`**
6. `serverRoleIsTrusted` check: `['broker', 'agency', 'agent', 'broker'].includes("household")` → **`false`**
7. Because not trusted, falls to: `getRoleFromAccountType(storedAppRole)` — `storedAppRole` from AsyncStorage is likely `null` (not set, or cleared from previous attempt) → returns `null`
8. Then: `getRoleFromAccountType("household")` → `appRole = "household"` (line in `getRoleFromAccountType`: `accountType === 'household'` → `return 'household'`)
9. **THE BLOCK LINE** (AuthContext.js, `loginWithAPI`):
   ```js
   if (!appRole || !['agent', 'broker'].includes(appRole)) {
     return {
       success: false,
       message: 'Invalid credentials. This app is for licensed brokers and agencies only.',
     };
   }
   ```
   `appRole === 'household'` is not in `['agent', 'broker']` → returns failure.
10. Back in `LogIn.js`:
    ```js
    if (!result.success) {
      showError(result.message || 'Sign in failed. Please try again.');
    }
    ```
11. `setModal({visible: true, fail: true, title: t('sign_in_failed'), message: '...'})` → `SuccessFailModal` renders

**The error message IS visible** — the `SuccessFailModal` component displays it. The user sees "Invalid credentials. This app is for licensed brokers and agencies only."

### How to fix:
Change the account's `role` in MongoDB from `"user"` to `"broker"`:
```js
db.accounts.updateOne(
  {phonenumber: "+251998877656"},
  {$set: {role: "broker"}}
)
```
After this change, `mapAccountRoleToAppRole("broker")` → `"broker"`, the block gate passes, and the user lands on `BrokerStack`.

---

## 5. Gaps and Mismatches

### 5.1 Fields sent by mobile app that account-service doesn't expect

**Registration** (`registerWithAPI` sends):
```json
{
  "profile_name": "...",
  "password": "...",
  "role": "broker",
  "country": "Ethiopia",
  "phonenumber": "+251..."
}
```

`CreateAccountDto` accepts all of these. No mismatch in registration.

**Login** (`loginWithAPI` sends):
```json
{"phonenumber": "+251...", "password": "..."}
```
`LoginRequestDto` expects exactly this. No mismatch.

**However:** The mobile app sends `phonenumber` as a field. The old legacy `emailOrPhone` identifier the account-service uses internally is normalized correctly. No issue.

### 5.2 `app_role` field mismatch (critical)

The `Account` MongoDB schema (`account.schema.ts`) has **no `app_role` field**. The `app_role` in the login response (`SecureLoginResponseDto`) is computed on-the-fly at login time by `mapAccountRoleToAppRole(user.role)`. It is never persisted in the database.

**Consequence:** Calling `GET /accounts/me/status` returns the raw account document which does NOT contain `app_role`. The mobile app's `loginWithAPI` checks `accountInfo.app_role` as one of its fallback fields — this will always be `undefined` from that endpoint.

The actual `app_role` only appears in `data.user.app_role` from the login response (the `SecureLoginResponseDto`). This path works correctly.

### 5.3 Party profile creation gap

The normal broker registration path creates **no party profile**. The `ProfileEventProcessor` subscription is commented out in party-service. This means:

- After registration and first login, `resolvedPartyId` in `login()` will be `null` (server returns no `party_id` in login response for phone-based accounts... wait — actually the login response's `user.party_id` IS returned, that's the account's `party_id`)
- Actually `party_id` is returned in `SecureLoginResponseDto.user.party_id` from login
- But the _party-service profile_ (the separate record in party-service's MongoDB) is never created

The mobile app's `login()` does call:
```js
await fetch(`${PARTY_URL}/party-profiles/${resolvedPartyId}`, {method: 'PUT', ...})
```
This `PUT` to party-service creates or updates the party profile only for `role === 'broker'` and only when `resolvedPartyId` is set. This is the only mechanism to auto-create a party profile.

For `agency` (`agent`) role, **no party profile is auto-created** at all. The agent must create it manually through the app.

### 5.4 The `'agency'` → `'agent'` double-mapping

`SignUp.js` sends `role: 'agency'` to the account-service for agency users. The server stores `role: "agency"`. On login:
- Server: `mapAccountRoleToAppRole("agency")` → `"agent"` → stored in `data.user.app_role = "agent"`
- Mobile: `explicitServerRole = "agent"` → `serverRoleIsTrusted = true` → `appRole = getRoleFromAccountType("agent")` → `"agent"`

This path works correctly.

### 5.5 `agency.besewonline.com` endpoint in `AuthContext.js`

`createAccount()` and `GetAccounts()` in `AuthContext.js` call `AGENCY_URL + '/agency-profiles'`. This is `https://agency.besewonline.com/agency-profiles`. These functions are old code — they are not called by the current SignUp or Login flows. They are dead code remnants.

### 5.6 HTTP 201 vs HTTP 200 on login

The server's `POST /auth/login` controller does not explicitly set a status code, so NestJS defaults to 200 for POST handlers that don't use `@HttpCode`. The user report says "returns 201" — this is likely from the registration endpoint (`POST /accounts` which correctly returns 201 Created). The login endpoint returns 200. The mobile app checks `!response.ok` which covers any 2xx, so this is not a bug.

---

## Flow Diagram

```
SIGN IN FLOW
─────────────────────────────────────────────────────────────────────────────

User enters phone + password in LogIn.js
       │
       ▼
Client validation (≥9 digits, ≥8 char password)
       │ fail → SuccessFailModal (visible)
       │ pass ↓
loginWithPhone("+251...", password)
       │
       ▼
POST /auth/login  → account.besewonline.com
  body: {phonenumber, password}
       │
       │ HTTP !ok → return {success:false, message}
       │            → LogIn.js shows SuccessFailModal ← USER SEES ERROR
       │ HTTP ok  ↓
       │
GET /accounts/me/status  → account.besewonline.com (with new token)
       │
       ▼
Resolve explicitServerRole from [user.app_role, user.role, accountInfo.role, ...]
       │
       ▼
Check serverRoleIsTrusted (broker/agency/agent only — NOT household)
       │
       ▼
Resolve appRole via getRoleFromAccountType()
       │
       ▼
BLOCK GATE:
  if appRole not in ['agent','broker']
    → return {success:false, message:'...brokers/agencies only...'}
    → LogIn.js shows SuccessFailModal ← USER SEES ERROR, STAYS ON LOGIN SCREEN
       │ pass ↓
       │
login(data)  — stores to AsyncStorage
  • loggedIn = 'true'
  • accountType = 'broker' or 'agent'
  • userToken = access_token
  • userInfo = merged object
  • (best-effort) PUT /party-profiles/:id  → party.besewonline.com
       │
       ▼
TopLevelStack detects loggedIn=true
  resolveNavRole(accountType)
  broker → <BrokerStack />
  agent  → <BottomTabAgent />

─────────────────────────────────────────────────────────────────────────────

SIGN UP FLOW
─────────────────────────────────────────────────────────────────────────────

SignUp.js Step 0: pick Agency or Broker
SignUp.js Step 1: name, phone, region, subcity, woreda
SignUp.js Step 2: password + confirm
       │
       ▼
handleRegister() calls registerWithAPI({profile_name, password, phonenumber, role, country})
       │
       ▼
POST /accounts  → account.besewonline.com
  body: {profile_name, password, role:'broker'|'agency', country, phonenumber}
  → creates Account in MongoDB (status:'pending_otp', is_otp_verified:false)
  → NO party profile created at this point
       │
       ▼
AsyncStorage.setItem('appRole', 'broker'|'agent')   ← critical device-side hint
AsyncStorage.setItem('pendingRegistration', {...})
       │
       ▼
showOk → navigates to 'login' screen
       │
       ▼
(User logs in normally via Sign In flow above)
       │
       ▼
During login(), pendingRegistration is read:
  region, subcity, woreda extracted for party profile

For broker only: PUT /party-profiles/:party_id  → party.besewonline.com
  body: {entity_type:'BROKER', party_type:{id:3,name:'broker'}, region, ...}
       │
       ▼
OTP verification deferred — happens in-app after login
  POST /account/otp/send   → account.besewonline.com
  POST /account/otp/verify → account.besewonline.com
  (account.status changes from 'pending_otp' → 'active')
```

---

## Recommendations

### Fix 1 (immediate) — Update the test account role in MongoDB
```js
db.accounts.updateOne(
  { phonenumber: "+251998877656" },
  { $set: { role: "broker" } }
)
```
This makes the user's login succeed. No code change needed.

### Fix 2 — The `serverRoleIsTrusted` logic has a redundant `'broker'` entry
In `AuthContext.js`, the trusted list is `['broker', 'agency', 'agent', 'broker']` — `'broker'` appears twice. While harmless, it should be `['broker', 'agency', 'agent']`.

### Fix 3 — Party profile auto-creation for agency (agent) role
The mobile app's `login()` only auto-creates a party profile for `role === 'broker'`. For `role === 'agent'`, no party profile is auto-created. If party-service features are needed for agents, the same `PUT /party-profiles/:id` call should run for both roles.

### Fix 4 — The SignUp Step 3 OTP screen is dead code
The `step === 3` block in `SignUp.js` renders an OTP form but the flow never reaches it (`handleRegister` triggers modal + navigate-to-login on success). Either the step should be removed or the flow should be wired to call `sendOTP` and move to step 3.

### Fix 5 — `app_role` not persisted in account schema
Currently `app_role` is computed on login from `role`. If the mapping ever needs to differ per-user (e.g. a `user`-role account acting as a broker), there is no way to override it without changing the account's `role`. Storing `app_role` explicitly in the schema would allow more flexibility without breaking existing behavior.

### Fix 6 — `ProfileEventProcessor` subscription disabled
The Pulsar consumer that creates party profiles from account events is commented out. If automatic party profile creation on registration is desired, the consumer needs to be re-enabled in `party-service/src/services/event-processors/profile.event-processor.ts`.

---

## File Reference Table

| File | Purpose |
|---|---|
| `besewagency-main/src/screens/auth/LogIn.js` | Login UI, calls `loginWithPhone`, shows `SuccessFailModal` |
| `besewagency-main/src/screens/auth/SignUp.js` | 3-step registration UI |
| `besewagency-main/src/Hooks/useContext/AuthContext.js` | `loginWithAPI`, `registerWithAPI`, `login`, `getAccountStatus`, OTP functions |
| `besewagency-main/src/Hooks/useContext/authUtils.js` | `normalizePhone`, `resolveAccountId` helpers |
| `besewagency-main/src/config/api.js` | Base URLs for all services |
| `besewagency-main/src/navigation/TopLevelStack.js` | Reads `loggedIn`/`accountType` from context, renders broker/agent/auth stack |
| `backendsvc/account-service/src/controllers/account-login.controller.ts` | `POST /auth/login`, `POST /auth/logout`, `GET /auth/google` |
| `backendsvc/account-service/src/services/account-login.service.ts` | Login logic, bcrypt, JWT signing, `mapAccountRoleToAppRole` call |
| `backendsvc/account-service/src/utility/app-role.mapper.ts` | `mapAccountRoleToAppRole`: user→household, agency→agent, broker→broker |
| `backendsvc/account-service/src/controllers/account-create.controller.ts` | `POST /accounts` (register), `GET /accounts/me/status` |
| `backendsvc/account-service/src/dtos/account-create.dto.ts` | `CreateAccountDto`, `AccountResponseDto` |
| `backendsvc/account-service/src/dtos/secure-login-response.dto.ts` | `SecureLoginResponseDto` shape |
| `backendsvc/account-service/src/dtos/login-request.dto.ts` | `LoginRequestDto` |
| `backendsvc/account-service/src/schemas/account.schema.ts` | Account MongoDB schema — no `app_role` field |
| `backendsvc/party-service/src/controllers/party-profile.controller.ts` | `POST /party-profiles`, `PUT /party-profiles/:id` |
| `backendsvc/party-service/src/services/event-processors/profile.event-processor.ts` | Pulsar consumer for account events (subscription **disabled**) |
