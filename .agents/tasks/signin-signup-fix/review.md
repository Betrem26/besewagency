# Review — signin/signup flow fixes (commit 04216b2 "fix: apply signin/signup flow fixes")

Scope reviewed: `git diff HEAD~1 HEAD` (the fix commit touches only `src/Hooks/useContext/AuthContext.js`, `src/navigation/TopLevelStack.js`, `src/screens/auth/SignUp.js`), plus working-tree state for `src/config/api.js`, `src/screens/auth/LogIn.js`, `package.json`, and the household block, to confirm nothing outside the approved scope changed.

## Requirement checks

1. Trusted role list — PASS. `src/Hooks/useContext/AuthContext.js:529-531`: `['broker', 'agency', 'agent'].includes(String(explicitServerRole).toLowerCase())`. The duplicate `'broker'` is gone; the list is exactly `['broker', 'agency', 'agent']`.

2. Party-profile PUT for broker and agent — PASS. In `login()`:
   - Broker branch (`AuthContext.js:430-449`): guarded by `role === 'broker'`, sends `PUT ${PARTY_URL}/party-profiles/<id>` with `entity_type: 'BROKER'`, `party_type: {id: 3, name: 'broker'}` inside `try { await fetch(...) } catch (_) {}`.
   - Agent branch (`AuthContext.js:451-472`, added in this commit): guarded by `role === 'agent'` and `resolvedPartyId && token`, sends the same PUT endpoint with `entity_type: 'AGENCY'`, `party_type: {id: 2, name: 'agency'}`; region/subcity/woreda fall back to pending-signup or stored values, and `undefined` fields are dropped by `JSON.stringify`. Wrapped in `try { ... } catch (_) {}`, so network/profile errors never block login in either branch.

3. SignUp OTP step — PASS. `src/screens/auth/SignUp.js`:
   - (a) `setRegisteredPhone(phonenumber)` at line 261 (state declared line 151).
   - (b) `await sendOTP(phonenumber)` at line 262; `sendOTP` is destructured from `AuthContext` (line 128) and exported by the provider (`AuthContext.js:1154`).
   - (c) `setStep(3)` at line 265; the `step === 3` UI block renders at line 494 and the primary button routes `step === 3` to `handleVerifyOtp()` (line 541-542).
   - (d) `handleVerifyOtp` calls `verifyOTP(registeredPhone, otp)` (line 280); `verifyOTP` is exported (`AuthContext.js:1155`).
   - (e) on success it calls `showOk(t('account_created_msg'), true)` (line 282), which sets `goLogin: true`; `handleModalClose` (lines 292-295) then navigates to `'login'`.
   - (f) on failure it sets `setOtpError(result.message || 'Incorrect OTP...')` (line 284) and network failure sets an inline error (line 287); the `!!otpError` inline `<Text>` renders at lines 512-516 and clears on input change (line 507).
   - (g) a "Resend OTP" `TouchableOpacity` exists at lines 519-526 and re-calls `sendOTP(registeredPhone || fullPhone())`.

4. TopLevelStack spinner gating — PASS. `src/navigation/TopLevelStack.js`: reads `isloading` from context (line ~32), returns a centered `ActivityIndicator` view when `isloading` is true, and a second identical spinner branch when `isLoggedIn && !accountType`, before rendering the stack navigator. `isloading` is exported from `AuthContext` (`AuthContext.js:1160`).

5. Ordering of `setaccountType` before `setLoggedIn('true')` — PASS in both places:
   - `login()` (`AuthContext.js:403-408`): `setaccountType(role)` precedes `setLoggedIn('true')`.
   - `isLoggedIn()` (`AuthContext.js:1047-1049`): `setaccountType(normalizedType || null)` precedes `setLoggedIn(isActuallyLoggedIn ? 'true' : 'false')`.

6. LogIn failure modal body — PASS. `src/screens/auth/LogIn.js`: `handleLogin` calls `showError(result.message || 'Sign in failed. Please try again.')`, `showError` writes it into modal state as `message`, and the `SuccessFailModal` at the bottom of the file receives `message={modal.message}`. The server failure text is therefore the visible body text.

## Must-not-change checks

- Household-role block: unchanged by the fix commit; the block still rejects roles outside `['agent','broker']` with the approved message string (`AuthContext.js:324-333`, 628).
- Production API URLs: `src/config/api.js` is not modified in the fix commit and shows no working-tree modification (`git status`); no `10.0.2.2`/proxy URLs reintroduced.
- Dependencies: the fix commit does not touch `package.json`; the only working-tree `package.json` change is the version string (`0.0.1` -> `1.3.27`), with no dependency added or removed.
- Backend services: the fix commit touches only the three `src/` files listed above; no backend or service-layer files are in the commit or in the working-tree changes relevant to this task.

## Notes (non-blocking)

- Uncommitted working-tree changes exist in unrelated broker screens, locales, navigation and `BrokerApiService.js`, plus android build files. They predate/parallel this task, are outside the reviewed diff, and do not touch any of the six requirements or the must-not-change list.
- The OTP length guard uses `otp.length < 4` while the input caps at 6 digits; the backend OTP length governs and `verifyOTP` surfaces its own failure inline, so this is not a correctness blocker.

## Verdict

All six required behaviors are present and correct; no out-of-scope behavior, dependency, API-URL, household-logic or backend change was introduced.
