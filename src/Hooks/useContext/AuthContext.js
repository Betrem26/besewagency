import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {createContext, useState, useEffect} from 'react';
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

// ── Role mapping from API account_type ───────────────────────────────────────
const getRoleFromAccountType = (accountType) => {
  if (accountType == 1 || accountType == 3) return 'agent';     // Agency / BPO
  if (accountType == 2)                     return 'broker';    // Licensed Broker
  if (accountType == 4)                     return 'household'; // Household employer
  return 'agent'; // Default — no employee role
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

    const role = getRoleFromAccountType(data.account_type);
    await AsyncStorage.setItem('accountType', role);
    setaccountType(role);

    if (data.token || data.accessToken) {
      const token = data.token || data.accessToken;
      await AsyncStorage.setItem('userToken', token);
      setUserToken(token);
    }
    // Store partyId if returned from API
    if (data.partyId || data._id) {
      const partyId = data.partyId || data._id;
      await AsyncStorage.setItem('partyId', String(partyId));
    }
  };

  // ── Real API login ─────────────────────────────────────────────────────────
  const loginWithAPI = async (email, password) => {
    setIsloading(true);
    try {
      const url = REACT_NATIVE_AUTH_LOGIN || 'https://account.besewonline.com/auth/login';
      const response = await fetch(url, {
        method: 'POST',
        headers: {'Content-Type':'application/json', Accept:'application/json'},
        body: JSON.stringify({email, password}),
      });
      const data = await response.json();
      setIsloading(false);
      if (!response.ok) {
        return {success:false, message: data.message || data.msg || 'Invalid credentials'};
      }
      const userObject = data.user || data.account || data;
      await login({
        ...userObject,
        token: data.token || data.accessToken,
        account_type: userObject.accountType || userObject.account_type,
      });
      return {success:true};
    } catch {
      setIsloading(false);
      return {success:false, message:'Network error. Please check your connection.'};
    }
  };

  // ── Real API register ─────────────────────────────────────────────────────
  const registerWithAPI = async (formData) => {
    setIsloading(true);
    try {
      const url = REACT_NATIVE_AUTH_REGISTER || 'https://account.besewonline.com/auth/register';
      const response = await fetch(url, {
        method: 'POST',
        headers: {'Content-Type':'application/json', Accept:'application/json'},
        body: JSON.stringify(formData),
      });
      const data = await response.json();
      setIsloading(false);
      if (!response.ok) {
        return {success:false, message: data.message || data.msg || 'Registration failed'};
      }
      return {success:true, data};
    } catch {
      setIsloading(false);
      return {success:false, message:'Network error'};
    }
  };

  // ── OTP ───────────────────────────────────────────────────────────────────
  const sendOTP = async (phoneNumber) => {
    try {
      const url = REACT_NATIVE_OTP_SEND || 'https://account.besewonline.com/account/otp/send';
      const res = await fetch(url, {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({phoneNumber}),
      });
      const data = await res.json();
      return {success: res.ok, message: data.message || data.msg};
    } catch { return {success:false, message:'Could not send OTP'}; }
  };

  const verifyOTP = async (phoneNumber, otp) => {
    try {
      const url = REACT_NATIVE_OTP_VERIFY || 'https://account.besewonline.com/account/otp/verify';
      const res = await fetch(url, {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({phoneNumber, otp}),
      });
      const data = await res.json();
      return {success: res.ok, message: data.message || data.msg};
    } catch { return {success:false, message:'Could not verify OTP'}; }
  };
const setwellcomeShown = async (val) => {
  const value = val === false || val === 'false' ? 'false' : 'true';
  await AsyncStorage.setItem('wellcomeShown', value);
  setWellcomeShown(value);
};

  const logout = async () => {
    // Immediately update state so UI re-renders to login screen
    setUserToken(null);
    setUserInfo(null);
    setLoggedIn('false');
    setaccountType(null);
    setWellcomeShown('false');
    setIsloading(true);

    // Call real Account Service logout API (invalidates token server-side)
    try {
      const token = userToken || await AsyncStorage.getItem('userToken');
      if (token) {
        fetch(
          REACT_NATIVE_AUTH_LOGOUT || 'https://account.besewonline.com/auth/logout',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
          },
        ).catch(() => {}); // fire-and-forget — don't block UI
      }
    } catch (_) {}

    // Clear all persisted auth data
    await Promise.all([
      AsyncStorage.removeItem('userId'),
      AsyncStorage.removeItem('userInfo'),
      AsyncStorage.removeItem('loggedIn'),
      AsyncStorage.removeItem('accountType'),
      AsyncStorage.removeItem('userToken'),
      AsyncStorage.removeItem('partyId'),
      AsyncStorage.removeItem('partyProfile'),
      AsyncStorage.setItem('wellcomeShown', 'false'),
    ]);
    setIsloading(false);
  };
  // logout()


  const isLoggedIn = async () => {
    try {
      setIsloading(true);
      let userInfo = await AsyncStorage.getItem('userInfo');
      let userId = await AsyncStorage.getItem('userId');
      // let userToken = await AsyncStorage.getItem('userToken');
      let accountType = await AsyncStorage.getItem('accountType');
      let wellcomeShown = await AsyncStorage.getItem('wellcomeShown');
      let loggedIn = await AsyncStorage.getItem('loggedIn');


      userInfo = JSON.parse(userInfo);

      // Restore all auth state from storage
      setUserId(userId);
      setUserInfo(userInfo || null);
      setaccountType(accountType || null);
      // loggedIn: 'true' only if explicitly stored as 'true' AND userInfo exists
      const isActuallyLoggedIn = loggedIn === 'true' && !!userInfo;
      setLoggedIn(isActuallyLoggedIn ? 'true' : 'false');
      setWellcomeShown(wellcomeShown === 'true' ? 'true' : 'false');

      // Restore token
      const token = await AsyncStorage.getItem('userToken');
      if (token) setUserToken(token);

   
      setIsloading(false);
    } catch (error) {
      console.log('islogged in error' + error);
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
        registerWithAPI,
        sendOTP,
        verifyOTP,
        logout,
        isloading,
        userToken,
        userInfo,
        setUserInfo,
        SetAccountType,
        loggedIn,
        setLoggedIn,
        accountType,
        createAccount,
        userId,
        wellcomeShown,
        setwellcomeShown,
      }}>
      {children}
    </AuthContext.Provider>
  );
};
