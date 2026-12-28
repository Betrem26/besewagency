# Auth-stack flash fix and sign-in/sign-up flow alignment — round 2

This pass re-reviews the three findings from the prior round (CHANGES_REQUESTED). All three were addressed in commit `f8d5e3a`. The core sign-in flow — endpoint URLs, request/response field alignment, role mapping, and routing — was confirmed correct in the prior pass and is unchanged here.

**Watch for:** `COMMISSION_URL` and `MATCHING_URL` remain aliased to `account.besewonline.com`. Now marked with STUB comments explaining the 404 risk. Known gap, not a blocking defect.

**Verdict**: APPROVED

---

## High-level view

The `employee → broker` escalation in `resolveAppRoleFromLogin` has been removed. The offending branch is gone; employee accounts fall through to the `!['agent','broker'].includes(appRole)` guard and are blocked. The backend contract is now cited in a comment at the same location.

`COMMISSION_URL` and `MATCHING_URL` now carry three-line STUB block comments naming the failure mode — 404 for any service-specific path appended. The aliasing itself is unchanged, but the risk is documented at the point of definition.

The OTP resend gap is closed. `registeredPhone` is persisted to `AsyncStorage` under `pendingOtpPhone` immediately after registration succeeds. The Resend button falls back to that value on remount instead of reconstructing from an empty form field. The key is removed after successful verification.

<details>
<summary>Issues (0)</summary>

No blocking concerns. The three findings from the prior review are confirmed resolved.

</details>

<details>
<summary>Details</summary>

## Prior findings — verification

**employee→broker escalation (confirmed fixed)**

The diff removes `else if (accountRole === 'employee') appRole = 'broker'` and replaces it with:
```js
// NOTE: 'employee' maps to 'employee' in backend app-role.mapper.ts, NOT to 'broker'.
// Do NOT escalate employee → broker here; that account type is not valid in this app.
```
Employee accounts now hit the final role guard and are blocked.

**OTP phone persistence (confirmed fixed)**

In `SignUp.js`, after `registerWithAPI` succeeds:
```js
setRegisteredPhone(phonenumber);
await AsyncStorage.setItem('pendingOtpPhone', phonenumber);
await sendOTP(phonenumber);
```

The Resend button:
```js
const phone = registeredPhone ||
  (await AsyncStorage.getItem('pendingOtpPhone')) ||
  fullPhone();
```

After successful `verifyOTP`:
```js
AsyncStorage.removeItem('pendingOtpPhone').catch(() => {});
```

The fix covers both the in-flight state path and the remount path, and cleans up on success.

**STUB comments on alias URLs (confirmed fixed)**

`api.js` now has three-line block comments on both `COMMISSION_URL` and `MATCHING_URL` naming the failure mode. The aliasing behavior is unchanged — no dedicated services are deployed — but the risk is visible at the definition site.

</details>

---

<details>
<summary>File map</summary>

- `src/Hooks/useContext/AuthContext.js` — removed `employee → broker` escalation; added comment citing backend contract
- `src/config/api.js` — added STUB block comments on `COMMISSION_URL` and `MATCHING_URL`
- `src/screens/auth/SignUp.js` — persists `pendingOtpPhone` to AsyncStorage before OTP send; Resend reads it on remount; cleanup on successful verify

Full diff: `git diff fb8bd3f HEAD`

</details>
