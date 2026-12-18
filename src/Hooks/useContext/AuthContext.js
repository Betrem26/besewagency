import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {createContext, useState, useEffect, useContext} from 'react';
import {Alert} from 'react-native';
import {normalizePhone, resolveAccountId} from './authUtils';
import {
  REACT_NATIVE_AUTH_LOGIN,
  REACT_NATIVE_AUTH_REGISTER,
  REACT_NATIVE_AUTH_LOGOUT,
  REACT_NATIVE_AUTH_REFRESH,
  REACT_NATIVE_OTP_SEND,
  REACT_NATIVE_OTP_VERIFY,
  REACT_NATIVE_ACCOUNTS,
  REACT_NATIVE_GET_ACCOUNTS,
} from '@env';
import {ACCOUNT_URL, AGENCY_URL, PARTY_URL} from '../../config/api';
import {JobRequestContext} from './JobRequestContext';
import {ContractContext} from './ContractContext';

// ── Role mapping (Account API role + app account_type) ───────────────────────
// Account Service roles: user | agency | employee
// App navigates: agent | broker | household
// IMPORTANT: agency ≠ broker — agency is a job placement agency (agent role),
// broker is a licensed domestic worker broker (different license, different screens)
const getRoleFromAccountType = (accountType) => {
  if (accountType == 1 || accountType === 'agent') return 'agent';
  if (accountType == 2 || accountType === 'broker') return 'broker';
  if (accountType == 3 || accountType === 'agency' || accountType === 'employee') return 'agent';
  if (accountType == 4 || accountType === 'household') return 'household';
  // NOTE: 'user' is intentionally NOT mapped to household here.
  // account-service uses role:'user' for both brokers AND households.
  // The actual app role must come from AsyncStorage 'appRole' set at signup.
  return null;
};

/** Map signup UI / app role → Account API CreateAccountDto.role
 * Party /household-requests/available allows JWT roles:
 * agency | employee | admin, or app_role=broker (see party.besewonline.com/api-docs).
 * Brokers register as Account role "employee" so Party accepts /available.
 */
const toAccountApiRole = (appRoleKey) => {
  if (appRoleKey === 'broker') return 'broker';
  if (appRoleKey === 'household') return 'household';
  if (appRoleKey === 'agency' || appRoleKey === 'bpo') return 'agency';
  return 'user';
};

/** Decode JWT payload (no verify) — login claims may only live in the token */
const decodeJwtPayload = (token) => {
  try {
    if (!token || typeof token !== 'string') return null;
    const part = token.split('.')[1];
    if (!part) return null;
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
    const padded = b64 + pad;
    let json = '';
    if (typeof globalThis.atob === 'function') {
      json = globalThis.atob(padded);
    } else {
      // Minimal base64 decode for RN environments without atob
      const chars =
        'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
      let str = '';
      const cleaned = padded.replace(/[^A-Za-z0-9+/]/g, '');
      for (let i = 0; i < cleaned.length; i += 4) {
        const enc1 = chars.indexOf(cleaned.charAt(i));
        const enc2 = chars.indexOf(cleaned.charAt(i + 1));
        const enc3 = chars.indexOf(cleaned.charAt(i + 2));
        const enc4 = chars.indexOf(cleaned.charAt(i + 3));
        str += String.fromCharCode((enc1 << 2) | (enc2 >> 4));
        if (enc3 !== 64 && cleaned.charAt(i + 2) !== '') {
          str += String.fromCharCode(((enc2 & 15) << 4) | (enc3 >> 2));
        }
        if (enc4 !== 64 && cleaned.charAt(i + 3) !== '') {
          str += String.fromCharCode(((enc3 & 3) << 6) | enc4);
        }
      }
      json = str;
    }
    return JSON.parse(json);
  } catch {
    return null;
  }
};

/**
 * Resolve app nav role from Account login `user` (preferred) or JWT claims.
 * Mapping: user→household, agency→agent, broker→broker
 */
const resolveAppRoleFromLogin = (userObject = {}, accessToken) => {
  let appRole =
    userObject.app_role || userObject.appRole || null;
  const accountRole = userObject.role || null;
  if (!appRole && accountRole) {
    if (accountRole === 'broker') appRole = 'broker';
    else if (accountRole === 'agency') appRole = 'agent';
    // admin has agency-level access on besewonline.com — map to agent dashboard
    else if (accountRole === 'admin') appRole = 'agent';
    // NOTE: 'employee' maps to 'employee' in backend app-role.mapper.ts, NOT to 'broker'.
    // Do NOT escalate employee → broker here; that account type is not valid in this app.
    else if (accountRole === 'user' || accountRole === 'household') {
      appRole = 'household';
    }
  }
  if (!appRole && accessToken) {
    const claims = decodeJwtPayload(accessToken) || {};
    appRole = claims.app_role || claims.appRole || null;
    if (!appRole && claims.role) {
      if (claims.role === 'broker') appRole = 'broker';
      else if (claims.role === 'agency') appRole = 'agent';
      else if (claims.role === 'user' || claims.role === 'household') {
        appRole = 'household';
      }
    }
  }
  if (appRole === 'agency') appRole = 'agent';
  return appRole || 'agent';
};

export const AuthContext = createContext();
export const AuthProvider = ({children}) => {
  const [isloading, setIsloading] = useState(false);
  const [loggedIn, setLoggedIn]   = useState('false');
  const [userToken, setUserToken] = useState(null);
  const [userId, setUserId]       = useState(null);
  const [userInfo, setUserInfo]   = useState(null);
  const [wellcomeShown, setWellcomeShown] = useState('false');
  const [accountType, setaccountType]    = useState(null);

  const SetAccountType = async (type) => {

    setaccountType(type);
   await AsyncStorage.setItem('accountType', type);

  }; 


  const createAccount = async (account) => {

    // if (isInternetReachable) {
  
    //   const url = REACT_NATIVE_FILEUPLOAD_API;
    const fileExtension = account.logo.split('.').pop().toLowerCase();
    const mimeType = fileExtension === 'png' ? 'image/png' : 'image/jpeg';

      const formData = new FormData();

      formData.append("account_type", 1)
      formData.append("agency_name",account.agency_name)
      formData.append("phone_number", account.phone_number)

      formData.append("region", account.region)
      formData.append("city", account.agency_name)
    
      formData.append("license", {
        uri: account.liscence,
        type: mimeType,
        name: `license.${fileExtension}`,
      })
      formData.append("logo", {
        uri: account.logo,
        type: mimeType,
        name: `profilePicture.${fileExtension}`,
      })
      formData.append("license_type", account.liscence_type)
      formData.append("license_number", account.liscence_number)
      formData.append("email", account.email)
      formData.append("password", account.password)
      

      try {
        const response = await fetch(AGENCY_URL + '/agency-profiles', {
          method: 'POST',
          headers: {
            Accept: 'multipart/form-data',
            // Accept: 'application/json',
            'Content-Type': 'multipart/form-data',
          },
          body: formData,
        });
        const data = await response.json();
        

        if (!response.ok) {
    
          Alert.alert('account create error')
          // <SuccessFailModal
          
          // />

          // setIsloading(false);
          // Toast.show({
          //   type: 'error',
          //   text1: 'Profile Picture Update Failed',
          //   text2: data.msg,
          // });
          // navigation.navigate('Edit');
        } else {
          // Alert.alert('account succesfuly created')
      
          setUserInfo(data);
          await AsyncStorage.setItem('userInfo', JSON.stringify(data));
          await AsyncStorage.setItem('loggedIn', 'true');
          setLoggedIn('true')
          // setUserId(data._id)


          // setIsloading(false);
          // Toast.show({
          //   type: 'success',
          //   text1: 'Profile Picture Successfully Updated',
          // });
          // const updatedUserInfo = {
          //   ...userInfo,
          //   profilePicture: image,
          // };
          

          // Update local storage with the updated userInfo
          // await AsyncStorage.setItem('userInfo', JSON.stringify(updatedUserInfo));
        }
      } catch (error) {
        console.log(error)
        // setIsloading(false);
        // Toast.show({
        //   type: 'error',
        //   text1: 'Profile Picture Update error',
        //   text2: error.msg,
        // });
      }
    // } else {
    //   Toast.show({
    //     type: 'error',
    //     text1: 'Please Connect to Internet',
    //   });
    // }
  };

  const GetAccounts = async () => {
    try {
      const response = await fetch(
        AGENCY_URL + '/agency-profiles',
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        
        },
      );
      const data = await response.json();


      if (!response.ok) {
        // Check if the response indicates a suspended account
        if (
          data.success === false &&
          data.message === 'Account Suspended. Try again later.'
        ) {
          // const suspendedUntil = new Date(parseInt(data.suspendedUntil, 10)).getTime();
          // await AsyncStorage.setItem('suspendedUntilSave', 'true');
          // const suspendedUntilTimestamp = parseInt(data.suspendedUntil, 10);
          // if (!isNaN(suspendedUntilTimestamp)) {
          //   startCountdown(suspendedUntilTimestamp);
          // } else {
          //   console.error(
          //     'Error: Invalid timestamp retrieved from AsyncStorage.',
          //   );
          // }

          // setIsloading(false);
          // Toast.show({
          //   type: 'error',
          //   text1: 'Account Suspended',
          //   text2: `Try again later. Suspended until: 15 minutes`,
          // });
          return; // Exit the function if the account is suspended
        } else {
          // Toast.show({
          //   type: 'error',
          //   text1: 'Account Login',
          //   text2: data.message
          // });
        }
      } else {
        // Toast.show({
        //   type: 'error',
        //   text1: 'Account Login',
        //   text2: data.message
        // });
      }

      // setUserToken(data.token);
      // setUserInfo(data);

      // // Store user token and data in AsyncStorage
      // await AsyncStorage.setItem('userToken', data.token);
      // await AsyncStorage.setItem('userInfo', JSON.stringify(data));
      // fetchPartyData(data.Uid)

      // setIsloading(false);
      // Toast.show({
      //   type: 'success',
      //   text1: 'Successfully logged in',
      // });
    } catch (error) {
      console.log(error)
      // setIsloading(false);
      // // Display an error message
      // Toast.show({
      //   type: 'error',
      //   text1: 'Login error',
      //   // text2: error.message,
      //   text2: "Invalid username or password"
      // });
    }
  };
// GetAccounts()
  const login = async (data) => {
    // explicitAppRole is passed directly from loginWithAPI after server resolution.
    // storedAppRole is only a fallback for fresh devices with no server role.
    const explicitAppRole = data.appRole || data.app_role;
    const storedAppRole   = await AsyncStorage.getItem('appRole');

    const role =
      getRoleFromAccountType(explicitAppRole) ||
      getRoleFromAccountType(storedAppRole) ||
      null;

    // Only broker and agent allowed — block everything else
    if (!role || !['agent', 'broker'].includes(role)) {
      return {
        success: false,
        message: 'This account is for household users. Please sign in at besewonline.com instead.',
      };
    }

    const accountId = resolveAccountId(data);
    const partyId = data.party_id || data.partyId || data._id || data.id;

    // Pick up broker party_id created during signup (before login)
    const pendingPartyId = await AsyncStorage.getItem('pendingBrokerPartyId').catch(()=>null);
    const resolvedPartyId = partyId || pendingPartyId || null;
    if (pendingPartyId) {
      AsyncStorage.removeItem('pendingBrokerPartyId').catch(()=>{});
    }

    // Pick up location from signup pendingRegistration
    let pendingRegion = null, pendingSubcity = null, pendingWoreda = null;
    try {
      const pending = await AsyncStorage.getItem('pendingRegistration');
      if (pending) {
        const parsed = JSON.parse(pending);
        pendingRegion  = parsed.region  || null;
        pendingSubcity = parsed.subcity || null;
        pendingWoreda  = parsed.woreda  || null;
        // Clean up after successful use — login completed
        AsyncStorage.removeItem('pendingRegistration').catch(()=>{});
      }
    } catch (_) {}

    // Load previously saved userInfo — only for THIS account (by phone/email key).
    // Never fall back to lastSavedBrokerProfile — it may belong to a different broker.
    let savedUserInfo = {};
    try {
      const userKey = (data.email || data.phone_number || data.phonenumber || accountId || '').trim().toLowerCase();
      if (userKey) {
        const profileRaw = await AsyncStorage.getItem(`savedBrokerProfile_${userKey}`);
        if (profileRaw) savedUserInfo = JSON.parse(profileRaw);
      }
    } catch (_) {}

    const normalizedUserInfo = {
      // 1. Start with previously saved data (keeps region, subcity, woreda, license etc.)
      ...savedUserInfo,
      // 2. Overwrite with fresh server data (keeps auth fields current)
      ...data,
      // 3. Force correct role and account type
      appRole: role,
      app_role: role,
      account_type: role === 'broker' ? 2 : role === 'household' ? 4 : 1,
      // 4. Normalize phone — prefer server value, fall back to saved
      phonenumber:  data.phonenumber  || data.phone_number  || savedUserInfo.phonenumber  || null,
      phone_number: data.phone_number || data.phonenumber   || savedUserInfo.phone_number || null,
      // 5. IDs
      ...(accountId       ? {account_id: accountId}      : {}),
      ...(resolvedPartyId ? {party_id: resolvedPartyId}  : {}),
      // 6. Location — only overwrite if we have new data (pending signup or server returned it)
      region:  data.region  || pendingRegion  || savedUserInfo.region  || null,
      subcity: data.subcity || pendingSubcity || savedUserInfo.subcity || null,
      woreda:  data.woreda  || pendingWoreda  || savedUserInfo.woreda  || null,
      // 7. Broker fields — always keep saved values if server didn't return them
      license_number:  data.license_number  || savedUserInfo.license_number  || savedUserInfo.liscence_number || null,
      liscence_number: data.liscence_number || savedUserInfo.liscence_number || savedUserInfo.license_number  || null,
      commission_rate: data.commission_rate || savedUserInfo.commission_rate || 10,
      tin_number:      data.tin_number      || savedUserInfo.tin_number      || null,
    };

    // Remove null values to keep storage clean
    Object.keys(normalizedUserInfo).forEach(k => {
      if (normalizedUserInfo[k] === null) delete normalizedUserInfo[k];
    });

    setUserInfo(normalizedUserInfo);
    await AsyncStorage.setItem('userInfo', JSON.stringify(normalizedUserInfo));
    await AsyncStorage.setItem('accountType', role);
    await AsyncStorage.setItem('appRole', role);
    setaccountType(role);
    await AsyncStorage.setItem('loggedIn', 'true');
    setLoggedIn('true');
    setWellcomeShown('true');

    const token = data.access_token || data.token || data.accessToken;
    if (token) {
      await AsyncStorage.setItem('userToken', token);
      setUserToken(token);
    }
    if (data.refresh_token) {
      await AsyncStorage.setItem('refreshToken', data.refresh_token);
    }
    if (resolvedPartyId) {
      await AsyncStorage.setItem('partyId', String(resolvedPartyId));
    }
    if (accountId) {
      await AsyncStorage.setItem('accountId', String(accountId));
    }

    // ── Push location to party-service ──────────────────────────────────────
    // On first login after signup: pendingRegion is set (from signup form)
    // On every login: push if broker has region in userInfo but not yet on server
    const regionToSave = pendingRegion || normalizedUserInfo.region;
    const subcityToSave = pendingSubcity || normalizedUserInfo.subcity;
    if (regionToSave && resolvedPartyId && token && role === 'broker') {
      const locationPayload = {
        entity_type:   'BROKER',
        party_type:    {id: 3, name: 'broker'},
        region:        regionToSave,
        ...(subcityToSave ? {subcity: subcityToSave, city: subcityToSave} : {}),
        ...(pendingWoreda || normalizedUserInfo.woreda ? {woreda: pendingWoreda || normalizedUserInfo.woreda} : {}),
      };
      try {
        await fetch(`${PARTY_URL}/party-profiles/${encodeURIComponent(resolvedPartyId)}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(locationPayload),
        });
      } catch (_) {} // best-effort — never block login
    }

    if (resolvedPartyId && token && role === 'agent') {
      const agentPartyPayload = {
        entity_type: 'AGENCY',
        party_type:  {id: 2, name: 'agency'},
        region:      pendingRegion  || normalizedUserInfo.region  || undefined,
        subcity:     pendingSubcity || normalizedUserInfo.subcity || undefined,
        woreda:      pendingWoreda  || normalizedUserInfo.woreda  || undefined,
      };
      try {
        await fetch(`${PARTY_URL}/party-profiles/${encodeURIComponent(resolvedPartyId)}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(agentPartyPayload),
        });
      } catch (_) {} // best-effort — never block login
    }
  };

  // ── Real API login — Account Service SecureLoginResponseDto ───────────────
  // Body: { phonenumber OR email, password } → { access_token, refresh_token, user }
  // Endpoint: POST /auth/login (production endpoint — confirmed in api-docs)
  const loginWithAPI = async (identifier, password, options = {}) => {
    setIsloading(true);
    try {
      const url = ACCOUNT_URL + '/auth/login';
      const trimmed = String(identifier || '').trim();
      if (!trimmed) {
        setIsloading(false);
        return {success: false, message: 'Please enter phone number or email.'};
      }
      const forcePhone = options.forcePhone === true;
      const isPhone =
        forcePhone ||
        trimmed.startsWith('+') ||
        /^0?\d{9,}$/.test(trimmed.replace(/\s/g, ''));
      const loginIdentifier = isPhone ? normalizePhone(trimmed) : trimmed.toLowerCase();
      // Production API uses separate phonenumber / email fields
      const body = isPhone
        ? {phonenumber: loginIdentifier, password}
        : {email: loginIdentifier, password};

      const response = await fetch(url, {
        method: 'POST',
        headers: {'Content-Type': 'application/json', Accept: 'application/json'},
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) {
        setIsloading(false);
        return {
          success: false,
          message: data.message || data.msg || data.error || 'Invalid credentials',
        };
      }

      const userObject = data.user || data.account || {};
      const accessToken = data.access_token || data.token || data.accessToken;
      const statusResult = await getAccountStatus(accessToken);
      const accountInfo = statusResult?.success ? statusResult.data || {} : {};

      // New API spec: use data.user.app_role directly — it's the authoritative routing field.
      // Fallback chain: app_role → role → storedAppRole (for old devices)
      // 'broker' from account-service is always trusted (distinct role, not ambiguous 'user').
      const storedAppRole = await AsyncStorage.getItem('appRole');

      const explicitServerRole = [
        userObject.app_role,   // primary — new API spec field
        userObject.appRole,
        accountInfo.app_role,
        accountInfo.appRole,
        userObject.role,       // account-service 'broker' role is reliable
        accountInfo.role,
      ].find(value => ['agent', 'agency', 'broker', 'household', 'admin'].includes(String(value || '').toLowerCase()));

      const serverRoleIsTrusted =
        explicitServerRole && ['broker', 'agency', 'agent', 'admin'].includes(
          String(explicitServerRole).toLowerCase(),
        );

      // Map admin → agent for app navigation (admin has agency-level access)
      const mappedServerRole = explicitServerRole === 'admin' ? 'agency' : explicitServerRole;

      let appRole = serverRoleIsTrusted
        ? getRoleFromAccountType(mappedServerRole)            // server app_role is authoritative
        : getRoleFromAccountType(storedAppRole) ||            // stored signup choice fallback
          getRoleFromAccountType(mappedServerRole);           // last resort

      // Clear storedAppRole after use — prevents leaking between accounts on same device
      await AsyncStorage.removeItem('appRole').catch(() => {});

      // If still unresolved, block — this app is broker/agency only
      if (!appRole || !['agent', 'broker'].includes(appRole)) {
        setIsloading(false);
        return {
          success: false,
          message: 'Invalid credentials. This app is for licensed brokers and agencies only.',
        };
      }

      // Prefer Account registration/login phone so Profile can hydrate it
      const accountPhone =
        userObject.phonenumber ||
        userObject.phone_number ||
        (isPhone ? normalizePhone(trimmed) : null) ||
        null;

      const loginResult = await login({
        ...userObject,
        ...accountInfo,
        access_token: accessToken,
        refresh_token: data.refresh_token,
        token: accessToken,
        party_id: userObject.party_id || accountInfo.party_id,
        profile_name: userObject.profile_name || accountInfo.profile_name,
        role: userObject.role || accountInfo.role,
        status: userObject.status || accountInfo.status,
        appRole,
        avatar: userObject.avatar,
        profilePicture: userObject.avatar || userObject.profilePicture,
        phonenumber: accountPhone,
        phone_number: accountPhone,
        account_type: appRole === 'broker' ? 2 : appRole === 'household' ? 4 : 1,
      });
      setIsloading(false);
      if (loginResult && loginResult.success === false) {
        return loginResult;
      }
      return {success: true, data};
    } catch (error) {
      setIsloading(false);
      console.log('loginWithAPI error:', error);
      const reason = error?.message || 'Please check your connection.';
      return {success: false, message: `Network error. ${reason}`};
    }
  };

  /** Phone + password login (Account API phonenumber field) */
  const loginWithPhone = async (phone, password, options = {}) =>
    loginWithAPI(phone, password, {forcePhone: true, ...options});

  /**
   * Complete Google OAuth after Account Service redirects with JWT.
   * GET /auth/google → Google → GET /auth/google/callback → frontend URL with tokens
   */
  const loginWithGoogleTokens = async ({
    access_token,
    refresh_token,
    user,
  }) => {
    if (!access_token) {
      return {success: false, message: 'Google sign-in did not return an access token.'};
    }
    const userObject = user || {};
    const storedAppRole = await AsyncStorage.getItem('appRole');
    let appRole = storedAppRole;
    if (!appRole) {
      if (userObject.role === 'agency') appRole = 'agent';
      else if (userObject.role === 'broker') appRole = 'broker';
      else if (userObject.role === 'user') appRole = 'household';
      else appRole = null;
    }
    const loginResult = await login({
      ...userObject,
      access_token,
      refresh_token,
      token: access_token,
      party_id: userObject.party_id,
      profile_name: userObject.profile_name,
      role: userObject.role,
      status: userObject.status,
      avatar: userObject.avatar,
      profilePicture: userObject.avatar || userObject.profilePicture,
      phonenumber: userObject.phonenumber || userObject.phone_number || null,
      phone_number: userObject.phone_number || userObject.phonenumber || null,
      appRole,
      account_type: appRole === 'broker' ? 2 : appRole === 'household' ? 4 : 1,
    });
    if (!loginResult || loginResult.success === false) {
      return {
        success: false,
        message: loginResult?.message || 'Household accounts cannot use the mobile app.',
      };
    }
    return {success: true};
  };

  const GOOGLE_AUTH_URL =
    ACCOUNT_URL + '/auth/google?prompt=select_account';

  // ── Real API register — CreateAccountDto ──────────────────────────────────
  // Endpoint: POST /accounts/create (account-service)
  const registerWithAPI = async ({
    profile_name,
    password,
    email,
    phonenumber,
    role,
    country = 'Ethiopia',
    appRole,
  }) => {
    setIsloading(true);
    try {
      // Always use the real endpoints from the live API docs (account.besewonline.com/api-docs):
      //   POST /accounts       ← register (NOT /accounts/create)
      //   POST /auth/login     ← login
      //   POST /account/otp/send    ← send OTP (singular 'account')
      //   POST /account/otp/verify  ← verify OTP
      //   POST /account/otp/resend  ← resend OTP
      //   POST /auth/refresh-token  ← refresh
      const url = ACCOUNT_URL + '/accounts';

      const payload = {
        profile_name: String(profile_name || '').trim(),
        password,
        role: role || 'user',
        country: country || 'Ethiopia',
        phonenumber: normalizePhone(phonenumber),
        ...(email ? {email: String(email).trim().toLowerCase()} : {}),
      };

      const response = await fetch(url, {
        method: 'POST',
        headers: {'Content-Type': 'application/json', Accept: 'application/json'},
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      setIsloading(false);
      if (!response.ok) {
        // 409 = phone already registered — guide user to login instead
        if (response.status === 409) {
          return {
            success: false,
            message: 'This phone number is already registered. Please sign in instead.',
            data,
          };
        }
        return {
          success: false,
          message: data.message || data.msg || data.error || `Registration failed (HTTP ${response.status})`,
          data,
        };
      }
      if (appRole) await AsyncStorage.setItem('appRole', appRole);
      await AsyncStorage.setItem(
        'pendingRegistration',
        JSON.stringify({...payload, ...data, appRole}),
      );
      return {success: true, data};
    } catch (err) {
      setIsloading(false);
      return {success: false, message: 'Network error — check your connection and try again'};
    }
  };

  // ── OTP — SendOtpDto / VerifyOtpDto use `phonenumber` (not phoneNumber) ────
  const sendOTP = async (phoneNumber) => {
    try {
      const url = ACCOUNT_URL + '/account/otp/send';
      const phonenumber = normalizePhone(phoneNumber);
      console.log('[sendOTP] POST', url, phonenumber);
      const res = await fetch(url, {
        method: 'POST',
        headers: {'Content-Type': 'application/json', Accept: 'application/json'},
        body: JSON.stringify({phonenumber}),
      });
      const data = await res.json();
      return {success: res.ok, message: data.message || data.msg, data};
    } catch {
      return {success: false, message: 'Could not send OTP'};
    }
  };

  const verifyOTP = async (phoneNumber, otp) => {
    try {
      const url = ACCOUNT_URL + '/account/otp/verify';
      const phonenumber = normalizePhone(phoneNumber);
      console.log('[verifyOTP] POST', url, phonenumber);
      const res = await fetch(url, {
        method: 'POST',
        headers: {'Content-Type': 'application/json', Accept: 'application/json'},
        body: JSON.stringify({phonenumber, otp: String(otp)}),
      });
      const data = await res.json();
      if (res.ok) {
        const updated = {...(userInfo || {}), status: 'active', verification_status: 'VERIFIED'};
        setUserInfo(updated);
        AsyncStorage.setItem('userInfo', JSON.stringify(updated)).catch(()=>{});
        return {success: true, message: data.message || data.msg, data};
      }
      return {success: false, message: data.message || data.msg, data};
    } catch {
      return {success: false, message: 'Could not verify OTP'};
    }
  };

  const resendOTP = async (phoneNumber) => {
    try {
      const phonenumber = normalizePhone(phoneNumber);
      const res = await fetch(ACCOUNT_URL + '/account/otp/resend', {
        method: 'POST',
        headers: {'Content-Type': 'application/json', Accept: 'application/json'},
        body: JSON.stringify({phonenumber}),
      });
      const data = await res.json();
      return {success: res.ok, message: data.message || data.msg};
    } catch {
      return {success: false, message: 'Could not resend OTP'};
    }
  };
const setwellcomeShown = async (val) => {
  const value = val === false || val === 'false' ? 'false' : 'true';
  await AsyncStorage.setItem('wellcomeShown', value);
  setWellcomeShown(value);
};

  /** GET /accounts/me/status */
  const getAccountStatus = async (tokenOverride) => {
    try {
      const token = tokenOverride || userToken || (await AsyncStorage.getItem('userToken'));
      const res = await fetch(ACCOUNT_URL + '/accounts/me/status', {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          ...(token ? {Authorization: `Bearer ${token}`} : {}),
        },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) return {success: true, data};
      return {success: false, message: data.message || 'Could not load account status'};
    } catch {
      return {success: false, message: 'Network error'};
    }
  };

  /**
   * PUT /accounts/{id} — UpdateAccountDto (profile_name, phonenumber, email)
   * Avatar/photo is owned by Party Service (`photo` multipart).
   */
  const updateAccountProfile = async (updates = {}) => {
    try {
      const token = userToken || (await AsyncStorage.getItem('userToken'));
      let accountId = resolveAccountId({...userInfo, ...updates});

      if (!accountId) {
        const accountStatus = await getAccountStatus(token);
        accountId = accountStatus?.success
          ? resolveAccountId(accountStatus.data || {})
          : null;
      }

      if (!accountId) {
        return {success: false, message: 'Missing account id'};
      }

      const body = {};
      if (updates.profile_name != null) {
        body.profile_name = String(updates.profile_name).trim();
      }
      if (updates.phonenumber != null || updates.phone_number != null) {
        body.phonenumber = normalizePhone(
          updates.phonenumber || updates.phone_number,
        );
      }
      if (updates.email != null) {
        body.email = String(updates.email).trim().toLowerCase();
      }
      if (updates.firstName != null) {
        body.profile_name = String(updates.firstName).trim();
      }
      if (updates.lastName != null) {
        body.profile_name = [body.profile_name || userInfo?.profile_name || '', String(updates.lastName).trim()].filter(Boolean).join(' ');
      }

      const base = (
        REACT_NATIVE_ACCOUNTS || ACCOUNT_URL + '/accounts'
      ).replace(/\/$/, '');
      const res = await fetch(`${base}/${encodeURIComponent(accountId)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...(token ? {Authorization: `Bearer ${token}`} : {}),
        },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const next = {
          ...(userInfo || {}),
          ...body,
          profile_name: body.profile_name || userInfo?.profile_name,
          agency_name: body.profile_name || userInfo?.agency_name,
          phonenumber:
            body.phonenumber ||
            userInfo?.phonenumber ||
            userInfo?.phone_number,
          phone_number:
            body.phonenumber ||
            userInfo?.phone_number ||
            userInfo?.phonenumber,
          email: body.email || userInfo?.email,
          avatar: updates.avatar || userInfo?.avatar,
          profilePicture: updates.avatar || userInfo?.profilePicture,
          ...(typeof data === 'object' ? data : {}),
        };
        setUserInfo(next);
        await AsyncStorage.setItem('userInfo', JSON.stringify(next)).catch(() => {});
        return {success: true, data: next};
      }
      return {
        success: false,
        message: data.message || data.msg || 'Account update failed',
      };
    } catch {
      return {success: false, message: 'Network error'};
    }
  };

  /** Sync display avatar into local userInfo (from Party photo URL) */
  const syncLocalAvatar = async avatarUrl => {
    if (!avatarUrl) return;
    const next = {
      ...(userInfo || {}),
      avatar: avatarUrl,
      profilePicture: avatarUrl,
    };
    setUserInfo(next);
    await AsyncStorage.setItem('userInfo', JSON.stringify(next)).catch(() => {});
  };

  const logout = async () => {
    setIsloading(true);
    const clearAuthState = () => {
      setUserToken(null);
      setUserInfo(null);
      setUserId(null);
      setLoggedIn('false');
      setaccountType(null);
      setWellcomeShown('false');
    };

    try {
      // Capture token before clearing state (for server logout)
      const token = userToken || (await AsyncStorage.getItem('userToken').catch(() => null));
      const refreshToken = await AsyncStorage.getItem('refreshToken').catch(() => null);

      // Clear auth state first so the app immediately falls back to the auth stack.
      clearAuthState();

      await Promise.allSettled([
        AsyncStorage.multiSet([
          ['loggedIn', 'false'],
          ['wellcomeShown', 'false'],
        ]),
        AsyncStorage.multiRemove([
          'userId',
          'userInfo',
          'accountType',
          'accountId',
          'userToken',
          'refreshToken',
          'partyId',
          'partyProfile',
          'appRole',
          'pendingRegistration',
          'pendingBrokerPartyId',
          'lastSavedBrokerProfile',
          'all_contracts',
          'broker_available_requests',
        ]),
      ]);

      // Clear all per-broker dynamic keys on logout — edit screen loads from server on next login
      try {
        const allKeys = await AsyncStorage.getAllKeys();
        const toClear = allKeys.filter(k =>
          k.startsWith('savedBrokerProfile_') ||
          k.startsWith('broker_local_workers_') ||
          k.startsWith('broker_hh_requests_') ||
          k.startsWith('trustScore_') ||
          k.startsWith('dispute_') ||
          k.startsWith('feedback_worker_'),
        );
        if (toClear.length > 0) await AsyncStorage.multiRemove(toClear);
      } catch (_) {}

      // Server logout — best effort, never block UI
      if (token) {
        fetch(
          REACT_NATIVE_AUTH_LOGOUT || ACCOUNT_URL + '/auth/logout',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              refresh_token: refreshToken || undefined,
            }),
          },
        ).catch(() => {});
      }

      return true;
    } catch (e) {
      // Absolute fallback — still force logged-out UI
      clearAuthState();
      try {
        await AsyncStorage.setItem('loggedIn', 'false');
      } catch (_) {}
      return false;
    } finally {
      setIsloading(false);
    }
  };
  // logout()

  /**
   * POST /accounts/refresh-token { refresh_token }
   * Exchanges a valid refresh token for a new access token.
   * Updates AsyncStorage and context state on success.
   * Returns { success, access_token } or { success: false, message }.
   */
  const refreshAccessToken = async () => {
    try {
      const storedRefresh = await AsyncStorage.getItem('refreshToken');
      if (!storedRefresh) return {success: false, message: 'No refresh token stored'};

      const url = ACCOUNT_URL + '/auth/refresh-token';
      const res = await fetch(url, {
        method: 'POST',
        headers: {'Content-Type': 'application/json', Accept: 'application/json'},
        body: JSON.stringify({refresh_token: storedRefresh}),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        return {success: false, message: data.message || 'Token refresh failed'};
      }

      const newToken = data.access_token || data.token || data.accessToken;
      if (newToken) {
        await AsyncStorage.setItem('userToken', newToken);
        setUserToken(newToken);
      }
      if (data.refresh_token) {
        await AsyncStorage.setItem('refreshToken', data.refresh_token);
      }
      return {success: true, access_token: newToken};
    } catch {
      return {success: false, message: 'Network error during token refresh'};
    }
  };

  const isLoggedIn = async () => {
    try {
      setIsloading(true);
      let userInfoRaw = await AsyncStorage.getItem('userInfo');
      let userId = await AsyncStorage.getItem('userId');
      let accountType = await AsyncStorage.getItem('accountType');
      let wellcomeShown = await AsyncStorage.getItem('wellcomeShown');
      let loggedIn = await AsyncStorage.getItem('loggedIn');

      let userInfo = null;
      try {
        userInfo = userInfoRaw ? JSON.parse(userInfoRaw) : null;
      } catch (_) {
        userInfo = null;
      }

      setUserId(userId);
      setUserInfo(userInfo);
      // Normalize legacy API roles (user/agency) → app nav roles
      const normalizedType = accountType
        ? getRoleFromAccountType(accountType)
        : userInfo
          ? getRoleFromAccountType(
              userInfo.app_role ||
                userInfo.appRole ||
                userInfo.account_type ||
                userInfo.role,
            )
          : null;
      if (normalizedType === 'household') {
        // Household accounts are not supported in the mobile app.
        await AsyncStorage.multiRemove(['accountType', 'appRole', 'userInfo', 'userToken', 'refreshToken', 'partyId']);
        setaccountType(null);
        setUserToken(null);
        setUserInfo(null);
        setLoggedIn('false');
        setWellcomeShown('false');
        setIsloading(false);
        return;
      }
      if (normalizedType && normalizedType !== accountType) {
        await AsyncStorage.setItem('accountType', normalizedType);
        await AsyncStorage.setItem('appRole', normalizedType);
      }
      setaccountType(normalizedType || null);
      const isActuallyLoggedIn = loggedIn === 'true' && !!userInfo;
      setLoggedIn(isActuallyLoggedIn ? 'true' : 'false');
      setWellcomeShown(wellcomeShown === 'true' ? 'true' : 'false');

      const token = await AsyncStorage.getItem('userToken');
      setUserToken(token || null);

      setIsloading(false);
    } catch (error) {
      console.log('islogged in error' + error);
      setLoggedIn('false');
      setIsloading(false);
    }
  };

  useEffect(() => {
    isLoggedIn();
  }, []);





  /** POST /accounts/validate-national-id — Ethiopian National ID KYC */
  const validateNationalId = async ({
    nationalId,
    firstName,
    lastName,
    dateOfBirth,
  } = {}) => {
    try {
      const raw = userToken || (await AsyncStorage.getItem('userToken')) || '';
      const token = String(raw).replace(/^Bearer\s+/i, '').trim();
      const digits = String(nationalId || '').replace(/\D/g, '');
      if (!/^\d{16}$/.test(digits)) {
        return {
          success: false,
          valid: false,
          message: 'Fayda National ID must be exactly 16 digits.',
        };
      }
      const body = {nationalId: digits};
      if (firstName && String(firstName).trim().length >= 2) {
        body.firstName = String(firstName).trim().slice(0, 50);
      }
      if (lastName && String(lastName).trim().length >= 2) {
        body.lastName = String(lastName).trim().slice(0, 50);
      }
      if (dateOfBirth && /^\d{4}-\d{2}-\d{2}$/.test(String(dateOfBirth))) {
        body.dateOfBirth = String(dateOfBirth);
      }
      const res = await fetch(
        PARTY_URL + '/validate-national-id',
        {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            ...(token ? {Authorization: `Bearer ${token}`} : {}),
          },
          body: JSON.stringify(body),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          success: false,
          valid: false,
          status: data?.status || 'invalid',
          message:
            (typeof data?.message === 'string' && data.message) ||
            data?.error ||
            `Validation failed (HTTP ${res.status})`,
          data,
        };
      }
      return {
        success: true,
        valid: !!data.valid,
        status: data.status || (data.valid ? 'valid' : 'invalid'),
        message: data.message || (data.valid ? 'National ID is valid' : 'Invalid'),
        nationalId: data.nationalId,
        metadata: data.metadata,
        data,
      };
    } catch (e) {
      return {
        success: false,
        valid: false,
        message:
          e?.message === 'Network request failed'
            ? 'No internet. Check device/emulator network and retry.'
            : e?.message || 'Network error',
      };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        login,
        loginWithAPI,
        loginWithPhone,
        loginWithGoogleTokens,
        GOOGLE_AUTH_URL,
        registerWithAPI,
        sendOTP,
        verifyOTP,
        resendOTP,
        logout,
        refreshAccessToken,
        validateNationalId,
        isloading,
        userToken,
        userInfo,
        setUserInfo,
        SetAccountType,
        loggedIn,
        setLoggedIn,
        accountType,
        /** True when logged-in role is household (account_type 4 / appRole household) */
        isHousehold: accountType === 'household',
        getAccountStatus,
        updateAccountProfile,
        syncLocalAvatar,
        createAccount,
        userId,
        wellcomeShown,
        setwellcomeShown,
      }}>
      {children}
    </AuthContext.Provider>
  );
};

/**
 * Household module helpers (broker-mediated pipeline).
 * Use inside screens under JobRequestProvider + ContractProvider.
 *
 * Maps to:
 *  POST /household-requests
 *  GET  /household-requests/:household_id
 *  POST /household-requests/:request_id/accept-proposal
 *  POST /contracts/:id/sign
 */
export function useHouseholdActions() {
  const {accountType, isHousehold, userInfo} = useContext(AuthContext);
  const job = useContext(JobRequestContext);
  const contract = useContext(ContractContext);

  const householdId =
    userInfo?._id || userInfo?.party_id || userInfo?.id || 'demo_hh';

  return {
    accountType,
    isHousehold: isHousehold ?? accountType === 'household',
    householdId,
    submitJobRequest: (data) => job.submitJobRequest(householdId, data),
    fetchHouseholdRequests: () => job.fetchHouseholdRequests(householdId),
    acceptProposal: (proposalOrRequestId) =>
      job.acceptProposal(proposalOrRequestId, householdId),
    submitContractSignature: (contractId) =>
      contract.submitContractSignature(contractId, 'household'),
  };
}
