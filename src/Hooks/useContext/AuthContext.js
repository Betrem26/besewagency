import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {createContext, useState, useEffect} from 'react';
import { Alert } from 'react-native';
import SuccessFailModal from '../../components/modal/SuccessFailModal';
import {REACT_NATIVE_GET_ACCOUNTS} from '@env'


export const AuthContext = createContext();
export const AuthProvider = ({children}) => {
console.log(REACT_NATIVE_GET_ACCOUNTS);
  
  
  const [isloading, setIsloading] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);

  const [userToken, setUserToken] = useState(null);
  const [userId, setUserId] = useState(null);
  const [userInfo, setUserInfo] = useState(null);
  const [wellcomeShown, setWellcomeShown] = useState(false);
  const [accountType, setaccountType] = useState('agent');

  const [suspendedUntil_Save, setSuspendedUntil_Save] = useState(null);
  const [partyData, setPartyData] = useState([]);
  const [appLock, setAppLock] = useState(null);
  // console.log(REACT_NATIVE_GET_ACCOUNTS)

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
    setLoggedIn('true')
    setWellcomeShown('true')
    if(data.account_type==1 || data.account_type==3){
      await AsyncStorage.setItem('accountType', 'agent');
    }else{
      await AsyncStorage.setItem('accountType', 'employee');
    }
    
 
      // setUserToken('token');
      // setUserInfo({name:'tilahun'});

      // // Store user token and data in AsyncStorage
      // await AsyncStorage.setItem('userToken', 'token');
      // await AsyncStorage.setItem('userInfo', JSON.stringify({name: 'tilahun'}));
  };
const setwellcomeShown=async ()=>{
  await AsyncStorage.setItem('wellcomeShown', 'true');
setWellcomeShown('true')
}

  const logout = () => {
    setIsloading(true);
    setUserToken(null);
    AsyncStorage.removeItem('userId');
    // AsyncStorage.removeItem('userToken');
    AsyncStorage.removeItem('userInfo');
    AsyncStorage.removeItem('loggedIn');
    setIsloading(false);
    setLoggedIn('false');
    setwellcomeShown('false')
    // setUserInfo(null);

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
      if (userInfo) {
        // setUserToken(userToken);
        setUserId(userId);
        setUserInfo(userInfo);
        setaccountType(accountType);
        setWellcomeShown(wellcomeShown);
        setLoggedIn(loggedIn)


      }

   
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
        logout,
        isloading,
        userToken,
        userInfo,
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
