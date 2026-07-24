import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {createContext, useState, useEffect, useContext} from 'react';
import {Alert} from 'react-native';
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
import {JobRequestContext} from './JobRequestContext';
import {ContractContext} from './ContractContext';

// ── Role mapping (Account API role + app account_type) ───────────────────────
// Account Service: user | agency | employee | broker
// App navigates: agent | broker | household
// Agency → role agency, app_role agent
// Broker → role broker, app_role broker
// Household → role user, app_role household
const getRoleFromAccountType = (accountType) => {
  if (accountType == 1 || accountType === 'agent') return 'agent';
  if (accountType === 'agency') return 'agent';
  if (
    accountType == 2 ||
    accountType === 'broker'
  ) {
    return 'broker';
  }
  if (accountType === 'employee' || accountType == 3) {
    return 'broker';
  }
  if (accountType == 4 || accountType === 'household' || accountType === 'user') {
    return 'household';
  }
  return 'agent';
};

/** Normalize Ethiopian / E.164 phone for Account OTP + auth */
const normalizePhone = (phone) => {
  if (!phone) return '';
  let p = String(phone).replace(/[\s\-()]/g, '');
  if (p.startsWith('0') && p.length >= 9) p = `+251${p.slice(1)}`;
  if (p.startsWith('251') && !p.startsWith('+')) p = `+${p}`;
  if (!p.startsWith('+') && /^9\d{8}$/.test(p)) p = `+251${p}`;
  return p;
};

/** Map signup UI / app role → Account API CreateAccountDto.role */
const toAccountApiRole = (appRoleKey) => {
  if (appRoleKey === 'agency' || appRoleKey === 'bpo' || appRoleKey === 'agent') {
    return 'agency';
  }
  if (appRoleKey === 'broker') return 'broker';
  return 'user'; // household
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
    else if (accountRole === 'employee') appRole = 'broker';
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
        const response = await fetch('https://agency.besewonline.com/agency-profiles', {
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
        'https://agency.besewonline.com/agency-profiles',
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
    setUserInfo(data);
    await AsyncStorage.setItem('userInfo', JSON.stringify(data));
    await AsyncStorage.setItem('loggedIn', 'true');
    setLoggedIn('true');
    setWellcomeShown('true');

    // Always resolve to nav role: agent | broker | household (never raw API role)
    const rawRole =
      data.app_role ||
      data.appRole ||
      (await AsyncStorage.getItem('appRole')) ||
      data.account_type ||
      data.role;
    const role = getRoleFromAccountType(rawRole);
    await AsyncStorage.setItem('accountType', role);
    await AsyncStorage.setItem('appRole', role);
    setaccountType(role);

    const token = data.access_token || data.token || data.accessToken;
    if (token) {
      await AsyncStorage.setItem('userToken', token);
      setUserToken(token);
      await AsyncStorage.removeItem('isDemoSession').catch(() => {});
    } else {
      // Demo / offline login — clear any stale JWT so Party calls fail loudly
      await AsyncStorage.removeItem('userToken');
      setUserToken(null);
      await AsyncStorage.setItem('isDemoSession', 'true');
    }
    if (data.refresh_token) {
      await AsyncStorage.setItem('refreshToken', data.refresh_token);
    } else if (!token) {
      await AsyncStorage.removeItem('refreshToken');
    }
    const partyId = data.party_id || data.partyId || data._id;
    if (partyId) {
      await AsyncStorage.setItem('partyId', String(partyId));
    }
    const accountId = data.account_id || data.id;
    if (accountId) {
      await AsyncStorage.setItem('accountId', String(accountId));
    }
  };

  // ── Real API login — Account Service SecureLoginResponseDto ───────────────
  // Body: { email OR phonenumber, password } → { access_token, refresh_token, user }
  const loginWithAPI = async (identifier, password, options = {}) => {
    setIsloading(true);
    try {
      const url = REACT_NATIVE_AUTH_LOGIN || 'https://account.besewonline.com/auth/login';
      const trimmed = String(identifier || '').trim();
      const forcePhone = options.forcePhone === true;
      const isPhone =
        forcePhone ||
        trimmed.startsWith('+') ||
        /^0?\d{9,}$/.test(trimmed.replace(/\s/g, ''));
      const body = isPhone
        ? {phonenumber: normalizePhone(trimmed), password}
        : {email: trimmed.toLowerCase(), password};

      const response = await fetch(url, {
        method: 'POST',
        headers: {'Content-Type': 'application/json', Accept: 'application/json'},
        body: JSON.stringify(body),
      });
      const data = await response.json();
      setIsloading(false);
      if (!response.ok) {
        return {
          success: false,
          message: data.message || data.msg || data.error || 'Invalid credentials',
        };
      }

      const userObject = data.user || data.account || {};
      const accessToken =
        data.access_token || data.token || data.accessToken || null;
      // Claims live under `user` (and JWT); top-level role/app_role may be absent
      const appRole = resolveAppRoleFromLogin(userObject, accessToken);
      await AsyncStorage.setItem('appRole', appRole);
      await AsyncStorage.removeItem('isDemoSession').catch(() => {});

      if (!accessToken) {
        setIsloading(false);
        return {
          success: false,
          message:
            'Login succeeded but no access_token was returned. Cannot call Party APIs.',
        };
      }

      // Prefer Account registration/login phone so Profile can hydrate it
      const accountPhone =
        userObject.phonenumber ||
        userObject.phone_number ||
        (isPhone ? body.phonenumber : null) ||
        null;

      await login({
        ...userObject,
        access_token: accessToken,
        refresh_token: data.refresh_token,
        token: accessToken,
        account_id: userObject.account_id || userObject.id,
        party_id: userObject.party_id,
        profile_name: userObject.profile_name,
        role: userObject.role,
        app_role: appRole,
        appRole,
        status: userObject.status,
        avatar: userObject.avatar,
        profilePicture: userObject.avatar || userObject.profilePicture,
        phonenumber: accountPhone,
        phone_number: accountPhone,
        account_type: appRole === 'agent' ? 1 : appRole === 'broker' ? 2 : 4,
        _demo: false,
      });
      return {success: true, data};
    } catch {
      setIsloading(false);
      return {success: false, message: 'Network error. Please check your connection.'};
    }
  };

  /** Phone + password login (Account API phonenumber field) */
  const loginWithPhone = async (phone, password) =>
    loginWithAPI(phone, password, {forcePhone: true});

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
    let appRole = resolveAppRoleFromLogin(userObject, access_token);
    if ((!userObject.role && !userObject.app_role) && storedAppRole) {
      appRole = storedAppRole === 'agency' ? 'agent' : storedAppRole;
    }
    await AsyncStorage.setItem('appRole', appRole);
    await login({
      ...userObject,
      access_token,
      refresh_token,
      token: access_token,
      account_id: userObject.account_id || userObject.id,
      party_id: userObject.party_id,
      profile_name: userObject.profile_name,
      role: userObject.role,
      app_role: appRole,
      status: userObject.status,
      avatar: userObject.avatar,
      profilePicture: userObject.avatar || userObject.profilePicture,
      phonenumber: userObject.phonenumber || userObject.phone_number || null,
      phone_number: userObject.phone_number || userObject.phonenumber || null,
      appRole,
      account_type: appRole === 'agent' ? 1 : appRole === 'broker' ? 2 : 4,
    });
    return {success: true};
  };

  const GOOGLE_AUTH_URL =
    'https://account.besewonline.com/auth/google?prompt=select_account';

  // ── Real API register — CreateAccountDto ──────────────────────────────────
  // Body: profile_name + password + role + country + phonenumber
  // Do NOT send party_type (server-assigned). app_role is optional/ignored — role drives mapping.
  const registerWithAPI = async ({
    profile_name,
    password,
    email,
    phonenumber,
    role, // Account API: user | agency | employee | broker
    country = 'Ethiopia',
    appRole, // local nav only: agent | broker | household
    app_role,
  }) => {
    setIsloading(true);
    try {
      const url = REACT_NATIVE_AUTH_REGISTER || 'https://account.besewonline.com/auth/register';
      const resolvedAppRole = app_role || appRole;
      // Never send party_type — Account assigns it from role (108b1cd)
      const payload = {
        profile_name: String(profile_name || '').trim(),
        password,
        role: role || toAccountApiRole(resolvedAppRole) || 'user',
        country: country || 'Ethiopia',
        phonenumber: normalizePhone(phonenumber),
        ...(email ? {email: String(email).trim().toLowerCase()} : {}),
      };

      const response = await fetch(url, {
        method: 'POST',
        headers: {'Content-Type': 'application/json', Accept: 'application/json'},
        body: JSON.stringify(payload),
      });
      let data = {};
      try {
        data = await response.json();
      } catch {
        data = {};
      }
      setIsloading(false);
      if (!response.ok) {
        const raw = data.message || data.msg || data.error;
        let message = Array.isArray(raw)
          ? raw.join('\n')
          : typeof raw === 'string'
            ? raw
            : `Registration failed (HTTP ${response.status})`;
        const bits = [];
        if (data.statusCode || response.status) {
          bits.push(`HTTP ${data.statusCode || response.status}`);
        }
        if (data.error && data.error !== raw) bits.push(String(data.error));
        if (data.requestId) bits.push(`id: ${data.requestId}`);
        if (data.path) bits.push(String(data.path));
        if (bits.length) message = `${message}\n\n${bits.join(' · ')}`;
        return {success: false, message, data, status: response.status};
      }
      // Prefer server-mapped app_role when present; else keep signup preference
      const serverAppRole =
        data?.user?.app_role ||
        data?.account?.app_role ||
        data?.app_role ||
        null;
      const storedAppRole =
        serverAppRole === 'agency'
          ? 'agent'
          : serverAppRole || resolvedAppRole || null;
      if (storedAppRole) {
        await AsyncStorage.setItem('appRole', storedAppRole);
      }
      await AsyncStorage.setItem(
        'pendingRegistration',
        JSON.stringify({...payload, ...data, appRole: storedAppRole}),
      );
      return {success: true, data};
    } catch {
      setIsloading(false);
      return {success: false, message: 'Network error'};
    }
  };

  // ── OTP — SendOtpDto / VerifyOtpDto use `phonenumber` (not phoneNumber) ────
  const sendOTP = async (phoneNumber) => {
    try {
      const url = REACT_NATIVE_OTP_SEND || 'https://account.besewonline.com/account/otp/send';
      const phonenumber = normalizePhone(phoneNumber);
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
      const url = REACT_NATIVE_OTP_VERIFY || 'https://account.besewonline.com/account/otp/verify';
      const phonenumber = normalizePhone(phoneNumber);
      const res = await fetch(url, {
        method: 'POST',
        headers: {'Content-Type': 'application/json', Accept: 'application/json'},
        body: JSON.stringify({phonenumber, otp: String(otp)}),
      });
      const data = await res.json();
      return {success: res.ok, message: data.message || data.msg, data};
    } catch {
      return {success: false, message: 'Could not verify OTP'};
    }
  };

  const resendOTP = async (phoneNumber) => {
    try {
      const phonenumber = normalizePhone(phoneNumber);
      const res = await fetch('https://account.besewonline.com/account/otp/resend', {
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

  /** POST /auth/refresh-token → new access_token */
  const refreshAccessToken = async () => {
    try {
      const refreshToken = await AsyncStorage.getItem('refreshToken');
      if (!refreshToken) {
        return {success: false, message: 'No refresh token. Please log in again.'};
      }
      const url =
        REACT_NATIVE_AUTH_REFRESH ||
        'https://account.besewonline.com/auth/refresh-token';
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({refresh_token: refreshToken}),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          success: false,
          message:
            data.message || data.msg || 'Session expired. Please log in again.',
        };
      }
      const next =
        data.access_token || data.token || data.accessToken || null;
      if (!next) {
        return {success: false, message: 'Refresh did not return a token.'};
      }
      await AsyncStorage.setItem('userToken', next);
      setUserToken(next);
      return {success: true, access_token: next};
    } catch {
      return {success: false, message: 'Could not refresh session.'};
    }
  };

  /** GET /accounts/me/status */
  const getAccountStatus = async () => {
    try {
      const token = userToken || (await AsyncStorage.getItem('userToken'));
      const res = await fetch('https://account.besewonline.com/accounts/me/status', {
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
      const accountId =
        updates.account_id ||
        userInfo?.account_id ||
        userInfo?._id ||
        userInfo?.id;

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

      const base = (
        REACT_NATIVE_ACCOUNTS || 'https://account.besewonline.com/accounts'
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
    try {
      // Capture token before clearing state (for server logout)
      const token =
        userToken || (await AsyncStorage.getItem('userToken'));
      const refreshToken = await AsyncStorage.getItem('refreshToken');

      // Clear auth state first so navigation flips to login immediately
      setUserToken(null);
      setUserInfo(null);
      setUserId(null);
      setLoggedIn('false');
      setaccountType(null);
      setWellcomeShown('false');

      // Persist logged-out state (set false, don't only remove — avoids restore races)
      await AsyncStorage.multiSet([
        ['loggedIn', 'false'],
        ['wellcomeShown', 'false'],
      ]);
      await AsyncStorage.multiRemove([
        'userId',
        'userInfo',
        'accountType',
        'userToken',
        'refreshToken',
        'partyId',
        'partyProfile',
        'appRole',
        'pendingRegistration',
      ]);

      // Server logout — best effort, never block UI
      if (token) {
        fetch(
          REACT_NATIVE_AUTH_LOGOUT || 'https://account.besewonline.com/auth/logout',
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
    } catch (e) {
      // Absolute fallback — still force logged-out UI
      setLoggedIn('false');
      setUserToken(null);
      setUserInfo(null);
      setaccountType(null);
      try {
        await AsyncStorage.setItem('loggedIn', 'false');
      } catch (_) {}
    } finally {
      setIsloading(false);
    }
  };
  // logout()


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
