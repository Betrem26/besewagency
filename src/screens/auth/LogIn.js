import {React, useContext, useState} from 'react';
import {View, ScrollView, Text, Dimensions, Image} from 'react-native';
import {Icon} from '@ui-kitten/components';
import Input from '../../components/Input/Input';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {scale} from 'react-native-size-matters';
import CustomTextInput from '../../components/Input/CustomTextInput';
import {PreferenceContext} from '../../Hooks/useContext/Preference';
import Button from '../../components/Button/Button';
import {textStyles} from '../../styles/Styles';
import DismissKeyboardHOC from '../../components/DismissKeyboard';
import SuccessFailModal from '../../components/modal/SuccessFailModal';
const AlertIcon = props => <Icon {...props} name="alert-circle-outline" />;

export default function LogIn({navigation}) {
  const screenWidth = Dimensions.get('window').width;
  const screenHeight = Dimensions.get('window').height;
  const [secureTextEntry, setSecureTextEntry] = useState(true);
  const {login} = useContext(AuthContext);
  const [userInfo, setUserInfo] = useState({
    agency_name: '',
    email: '',
    password: '',
  });
  const [successModal, setSuccessModal] = useState({
    visibility: false,
    message: '',
    fail: false,
    title: '',
    id: '',
  });
   const {SetLanguage, language, translate} = useContext(PreferenceContext);

   const logIn = account => {
     const url = 'https://agency.besewonline.com/agency-profiles';

     fetch(url, {
       method: 'GET',
       headers: {
         Accept: 'application/json',
         // Add other headers if needed
       },
     })
       .then(response => {
         if (!response.ok) {
           throw new Error(`HTTP error! Status: ${response.status}`);
         }
         return response.json();
       })
       .then(data => {
         // Handle the JSON response

         const filtered = data.filter(item => item.email == userInfo.email);

         if (filtered.length == 0) {
           setSuccessModal({
             visibility: true,
             message: 'email dosent exist',
             title: 'login error',

             fail: true,
           });
           setTimeout(() => {
             setSuccessModal({
               visibility: false,
               message: '',
               title: '',
               fail: false,
             });
           }, 2000);
         } else {
           const filtered = data.filter(item => item.email == userInfo.email);

           if (userInfo.password == filtered[0].password) {
        
             login(data);
           } else {
        
             setSuccessModal({
               visibility: true,
               message: 'incorrect password',
               title: 'login error',

               fail: true,
             });
             setTimeout(() => {
               setSuccessModal({
                 visibility: false,
                 message: '',
                 title: '',
                 fail: false,
               });
             }, 2000);
           }
         }
       })
       .catch(error => {
         // Handle errors
         console.error('Error:', error);
       });
     // if (userInfo.agency_name == 'E') {
     //   console.log("object");
     //   navigation.navigate('employee');
     // } else {
     //   navigation.navigate('home-stack');
     // }
   };
   const handleClose = () => {
     setSuccessModal({
       visibility: false,
       message: '',
       title: '',
       fail: false,
     });
   };

  // const toggleSecureEntry = () => {
  //     setSecureTextEntry(!secureTextEntry);
  //   };

  //   const renderIcon = (props) => (
  //     <TouchableWithoutFeedback onPress={toggleSecureEntry}>
  //       <Icon {...props} name={secureTextEntry ? "eye-off" : "eye"} />
  //     </TouchableWithoutFeedback>
  //   );

  //   const renderIconPhone = (props) => (
  //     <TouchableWithoutFeedback onPress={toggleSecureEntry}>
  //       <Image
  //         source={require("../../assets/images/call.png")}
  //         style={{
  //           width: 20,
  //           height: 20,
  //           marginLeft: 10,
  //           opacity: 0.6,
  //         }}
  //       />
  //     </TouchableWithoutFeedback>
  //   );
  //   const renderIconPassword = (props) => (
  //     <TouchableWithoutFeedback onPress={toggleSecureEntry}>
  //       <Image
  //         source={require("../../assets/images/lock.png")}
  //         style={{
  //           width: 20,
  //           height: 20,
  //           marginLeft: 10,
  //           opacity: 0.6,
  //         }}
  //       />
  //     </TouchableWithoutFeedback>
  //   );
  const [hideOnFocused, sethideOnFocused] = useState(false);
  const hide = () => {
    sethideOnFocused(true);
  };
  const unhide = () => {
    sethideOnFocused(false);
  };

  const loginForm = () => {
    return (
      <View
        style={{
          height: screenHeight,
          flex: 1,
          marginTop: 50,
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
        }}>
        {hideOnFocused ? null : (
          <Image
            source={require('../../assets/images/besewLogoBlue.png')}
            style={[
              {
                width: screenWidth / 1.2,
                height: screenWidth / 1.2,
              },
            ]}
            resizeMode={'contain'}></Image>
        )}

        <View style={{marginTop: 10, width: '100%', paddingHorizontal: 30}}>
          <Text
            style={[
              textStyles.text_Bold,
              {
                fontSize: scale(25),

                alignSelf: 'center',
                color: '#3680E1',
              },
            ]}>
            Sign In
          </Text>

          <View style={{padding: 20, width: '100%'}}>
            {/* <CustomTextInput
                  handleFocus={hide}
                  handleBlur={unhide}
                  height={42}
                  label={'agency_name'}
                  placeholder={translate('enter_here')}
                  input={userInfo.agency_name}
                  setInput={text => {
                    setUserInfo({...userInfo, agency_name: text});
                    // setinputError({
                    //   ...inputError,
                    //   id_num: '',
                    // });
                  }}
                  autoCapitalize={'words'}
                /> */}
            <CustomTextInput
              handleFocus={hide}
              handleBlur={unhide}
              height={42}
              label={'email'}
              placeholder={translate('enter_here')}
              input={userInfo.email}
              setInput={text => {
                setUserInfo({...userInfo, email: text});
                // setinputError({
                //   ...inputError,
                //   id_num: '',
                // });
              }}
              autoCapitalize={'words'}
            />
            <CustomTextInput
              handleFocus={hide}
              handleBlur={unhide}
              height={42}
              label={'password'}
              secureTextEntry={true}
              placeholder={translate('enter_here')}
              input={userInfo.password}
              setInput={text => {
                setUserInfo({...userInfo, password: text});
                // setinputError({
                //   ...inputError,
                //   id_num: '',
                // });
              }}
              autoCapitalize={'words'}
            />

            {/* <TouchableOpacity
                  onPress={logIn}
                  style={{
                    height: 48,

                    backgroundColor: '#3680E1',

                    borderWidth: 1,
                    borderRadius: 10,
                    borderColor: '#3EC6FF',
                    marginRight: 10,
                    alignSelf: 'center',
                    marginBottom: 20,
                  }}>
                  <Text
                    style={{
                      flex: 1,
                      textAlignVertical: 'center',
                      alignSelf: 'center',
                      color: 'white',
                    }}>
                    Sign In
                  </Text>
                </TouchableOpacity> */}
          </View>
          <View style={[{paddingHorizontal: 20}]}>
            <Button
              theme={'primary'}
              label={'sign_in'}
              height={40}
              onPress={() => logIn()}
            />
          </View>
        </View>
      </View>
    );
  };
 
  return (
    <View style={{backgroundColor: 'white', flex: 1}}>
      <SuccessFailModal
        modalVisibility={successModal.visibility}
        setModalVisibility={value =>
          setSuccessModal({...successModal, visibility: value})
        }
        title={successModal.title}
        message={successModal.message}
        id={successModal.id}
        fail={successModal.fail}
        handleClose={handleClose}
      />
      {/* <TouchableWithoutFeedback onPress={() => Keyboard.dismiss()}> */}
      <Image
        source={require('../../assets/images/signTop.png')}
        style={[
          {
            width: screenWidth,
            position: 'absolute',
            top: 0,
            marginTop: -scale(110),
          },
        ]}
        resizeMode={'contain'}></Image>
      <Image
        source={require('../../assets/images/signTop2.png')}
        style={[
          {
            width: screenWidth,
            position: 'absolute',
            top: 0,
            marginTop: -scale(100),
          },
        ]}
        resizeMode={'contain'}></Image>

      {loginForm()}
      {/* </TouchableWithoutFeedback> */}
    </View>
  );
}
