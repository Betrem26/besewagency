import { React, useContext, useRef, useState } from 'react';
import {
  View,
  Image,

  ScrollView,
  TextInput,
  Dimensions,
  ImageBackground,
  TouchableOpacity,
  Text,
  StyleSheet,
  Alert,
} from 'react-native';
// import {
//     Icon,
//     IconElement,
//     Input,
//     Button,
//     Layout,
//   } from "@ui-kitten/components";
import { Pressable } from 'react-native';
import Input from '../../components/Input/Input';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import { AuthContext } from '../../Hooks/useContext/AuthContext';
import { scale } from 'react-native-size-matters';
import { PreferenceContext } from '../../Hooks/useContext/Preference';
import { color, textStyles } from '../../styles/Styles';
import Radio from '../../components/Select/Radio';
import FilterInput from '../../components/Input/FilterInput';
import FileUpload from '../../components/Input/FileUpload';
import CustomTextInput from '../../components/Input/CustomTextInput';
import Button from '../../components/Button/Button';
import SuccessFailModal from '../../components/modal/SuccessFailModal';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function SignUp({ navigation }) {

  const { createAccount } = useContext((AuthContext))
  const screenWidth = Dimensions.get('window').width;
  const screenHeight = Dimensions.get('window').height;
  const [isRegister, setIsRegister] = useState(true);
  const [phone, setPhone] = useState('+251')
  const [isVerification, setIsVerification] = useState(false);
  const [isOtp, setIsOtp] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('+251');
  const { login, userInfo,setUserInfo,setLoggedIn, } = useContext(AuthContext)
  const [otp, setOtp] = useState('');
  const [isLoading, setIsloading] = useState(false);
  const { translate } = useContext(PreferenceContext)
  const [successModal, setSuccessModal] = useState({
    visibility: false,
    message: '',
    fail: false,
    title:'',
    id:''
  });
  const [account, setAccount] = useState({
    account_type: 1,
    agency_name: '',
    phone_number: '+251',
    region: '',
    city: '',
    liscence: '',
    logo: '',
    liscence_type: 'local',
    liscence_number: '',
    email: '',
    password: '',
    confirm_password:''

  });



  const [inputError, setinputError] = useState([
    {
      account_type: '',
      agency_name: '',
      phone_number: '',
      region: '',
      city: '',
      liscence: '',
      logo: '',
      liscence_type: '',
      liscence_number: '',
      email: '',
      password: '',
      confirm_password:''
    },
  ]);

  const inputRefs = [
    useRef(),
    useRef(),
    useRef(),
    useRef(),
    useRef(),
    useRef(),
  ];
  const handleOtpChange = (index, value) => {
    const newOtp = otp.split('');
    newOtp[index] = value;
    setOtp(newOtp.join(''));

    // Auto-focus the next input field
    if (value && index < 3) {
      inputRefs[index + 1].current.focus();
    }
  };
  const [step, setStep] = useState(0)
  const signUp = () => {
    // login()
    navigation.navigate('board');
  };

  const handleClose = () => {
    setSuccessModal({
      visibility: false,
      message: '',
      title: '',              
      fail:false
    });
  }
  const registerBtn = async () => {
    if(account.account_type!=2){
      validate1()
      if(validate1()==true){
        // createAccount(account)
        // const createAccount = async (account) => {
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
                    console.log('error occured')
                    console.log(data)
                    // Alert.alert('account create error')
                    setSuccessModal({
                      visibility: true,
                      message: 'account create error',
                      title: 'account create error',
             
                      fail:true
                    });
                    setTimeout(() => {
                      setSuccessModal({
                        visibility: false,
                        message: '',
                        title: '',              
                        fail:false
                      });
                    }, 2000);
                    
                  } else {
                    setIsRegister(false);
                      setIsVerification(true);
                      setIsOtp(false);
                   
                    setUserInfo(data);
                    await AsyncStorage.setItem('userInfo', JSON.stringify(data));
                    await AsyncStorage.setItem('loggedIn', 'true');
                    setLoggedIn('true')
                  }
                } catch (error) {
                  console.log(error)

                }
            // };
        // if(userInfo?.message){
        //   Alert.alert(userInfo?.message)
        // }else{
        //   setIsRegister(false);
        //   setIsVerification(true);
        //   setIsOtp(false);
        //   console.log(validate1())
        // }
  
       
      }else{
  return
      }
    }else{
      setIsRegister(false);
      setIsVerification(true);
      setIsOtp(false);
    }
    
   
  };
  const otpBtn = () => {
    setIsRegister(false);
    setIsVerification(false);
    setIsOtp(true);
  };
  const verificationBtn = () => {

    setIsRegister(false);
    setIsVerification(false);
    setIsOtp(true);
  };
  const [selectedAccount, setselectedAccount] = useState({
    id: 1,
    name: 'agency',
  });
  const [selectedLiscence, setSelectedLiscence] = useState({
    id: 1,
    name: 'local',
  });
  const setSelected = (val) => {

    setselectedAccount(val);
    handleValueChange('account_type', val.id)
  };
  const setselectedLiscence = val => {
    setSelectedLiscence(val)
  }



  console.log({ 'err': inputError })

  const handleValueChange = (label, value) => {
    setAccount({
      ...account,
      [label]: value,
    });
    setinputError({
      ...inputError,
      [label]: '',
    });
  };

  const styles = StyleSheet.create({
    back: {
      backgroundColor: color.light_primary,
      width: screenWidth,
      height: screenWidth,
      borderRadius: screenWidth / 8,
      opacity: 0.2,
      transform: [{ rotateZ: '35deg' }],

      marginTop: -screenWidth / 8,
    },
    input: {
      width: 45,
      borderWidth: 1,
      borderColor: '#cacaca',
      fontSize: 24,
      borderRadius: 5,
      marginHorizontal: 5,
      textAlign: 'center',
    },
    inputContainer: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
    },
  });
  const validate0 = () => {
    if (account.account_type == '') {
      setinputError({
        ...inputError,
        account_type: 'please_select_account_number',
      });
      return false
    }
    if (account.agency_name == '') {
      setinputError({
        ...inputError,
        agency_name: 'please_insert_agency_name',
      });
      return false
    } if (account.phone_number == '') {
      setinputError({
        ...inputError,
        phone_number: 'please_insert_phone_number',
      });
      return false

    }
    if (account.phone_number == '+251' || account.phone_number.replace(" ", "").length != 13) {
      setinputError({
        ...inputError,
        phone_number: 'invalid_phone_number',
      });
      return false

    }
    if (account.region == '') {
      setinputError({
        ...inputError,
        region: 'please_insert_region',
      });
      return false
    } if (account.city == '') {
      setinputError({
        ...inputError,
        city: 'please_insert_your_city',
      });
      return false
    } if (account.liscence == '') {
      setinputError({
        ...inputError,
        liscence: 'please_upload_your_liscence',
      });
      return false
    } if (account.logo == '') {
      setinputError({
        ...inputError,
        logo: 'please_upload_your_logo',
      });
      return false
    } if (account.liscence_number == '') {
      setinputError({
        ...inputError,
        liscence_number: 'please_enter_your_liscence_number',
      });
      return false
    }
    if (account.liscence_number.length < 10) {
      setinputError({
        ...inputError,
        liscence_number: 'invalid_liscence_number',
      });
      return false
    }
    return true

    // email: '',
    // password: '',
  }
  const validate1 = () => {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (account.email == '') {
      setinputError({
        ...inputError,
        email: 'please_insert_your_email_Address',
      });
      return false
    }
    if (!emailRegex.test(account.email)) {
      setinputError({
        ...inputError,
        email: 'Please enter a valid email address',
      });
      return false;
    }
    if (account.password == '') {
      setinputError({
        ...inputError,
        password: 'please_insert_password',
      });
      return false
    }
    if (account.password.length< 6) {
      setinputError({
        ...inputError,
        password: 'weak_password_please_insert_at_least_6_characters',
      });
      return false
    }
    if (account.password !== account.confirm_password) {
      setinputError({
        ...inputError,
        confirm_password: 'passwords_didnt_match',
      });
      return false
    }
    return true
  }
  const passStep0 = () => {
    if(account.account_type!=2){
      validate0()
      if (validate0() == true) {
        setStep(step + 1)
  
      } else {
        return
      
      }
    }else{
      setStep(step + 1)
    }
    
  }
  const Register = () => {
    return (
      <View style={{ marginTop: 100, paddingHorizontal: 20 }}>
        
        <Text
          style={[
            textStyles.text_Bold,
            {
              color: color.primary,
              fontSize: 26,
              marginTop: 40,
            },
          ]}>
          {translate('create_an_account')}
        </Text>
        {step == 0 ? (
          <View>
            <Text
              style={[
                textStyles.text_regular,
                { padding: 10, textTransform: 'capitalize' },
              ]}>
              {translate('are_you_a/an')}:
            </Text>
            <Radio
              data={[
                { id: 1, name: 'agency' },
                { id: 2, name: 'broker' },
                { id: 3, name: 'BPO' },
              ]}
              flex={true}
              backgroundColor={'transparent'}
              selected={selectedAccount.id}
              setSelected={setSelected}
            />
            {selectedAccount.id == 1 || selectedAccount.id == 3 ? (
              <View>
                <CustomTextInput
                  label={'agency_name'}
                  placeholder={'enter_your_agency_name'}
                  paddingVertical={5}
                  input={account.agency_name}
                  setInput={text => {
                    handleValueChange('agency_name', text);
                  }}
                  error={inputError?.agency_name}
                />
                <CustomTextInput
                  label={'agency_phone_number'}
                  placeholder={'enter_agency_phone_number'}
                  paddingVertical={5}
                  keyboardType={'phone-pad'}
                  input={account.phone_number}
                  setInput={text => {
                    handleValueChange('phone_number', text);
                  }}
                  error={inputError?.phone_number}
                />
                <View
                  style={[
                    {
                      flexDirection: 'row',
                      width: '100%',
                      justifyContent: 'space-between',
                    },
                  ]}>
                  <View style={[{ width: '48%' }]}>
                    <FilterInput
                      label={'region'}
                      handleValueChange={handleValueChange}
                      value={account.region}
                      data={['addis ababa', 'amhara', 'tigray']}
                      error={inputError?.region}
                    />
                  </View>
                  <View style={[{ width: '48%' }]}>
                    <FilterInput
                      label={'city'}
                      handleValueChange={handleValueChange}
                      value={account.city}
                      data={['addis ababa', 'gondar', 'mekele']}
                      error={inputError?.city}
                    />
                  </View>
                </View>

                <FileUpload
                  label={'liscence'}
                  placeholder={'upload_your_liscence'}
                  setImage={(value) => handleValueChange('liscence', value)}
                  error={inputError?.liscence}
                />
                <FileUpload label={'photo/logo'} placeholder={'upload_photo'}
                  setImage={(value) => handleValueChange('logo', value)}
                  error={inputError?.logo}
                />
                <View style={[{ flexDirection: 'row', gap: 10 }]}>
                  <View>
                    <Text
                      style={[
                        textStyles.text_regular,
                        { textTransform: 'capitalize', paddingTop: 10 },
                      ]}>
                      {translate('liscence_type')}
                    </Text>
                    <Radio
                      data={[
                        { id: 1, name: 'local' },
                        { id: 2, name: 'internatinal' },
                      ]}
                      selected={selectedLiscence.id}
                      setSelected={(val) => { handleValueChange('liscence_type', val.name), setselectedLiscence(val) }}
                    />
                  </View>
                  <View style={[{ flex: 1 }]}>
                    <CustomTextInput
                      label={'liscence_number'}
                      placeholder={'enter_liscence_number'}
                      paddingVertical={15}
                      input={account.liscence_number}
                      keyboardType={'phone-pad'}
                      setInput={text => {
                        handleValueChange('liscence_number', text);
                      }}
                      error={inputError?.liscence_number}
                    />
                  </View>
                </View>
              </View>
            ) : null}
            {selectedAccount.id == 2 ? (
              <View style={[{}]}>
                <View
                  style={[
                    { flexDirection: 'row', justifyContent: 'space-between' },
                  ]}>
                  <View style={[{ width: '48%' }]}>
                    <Input
                      // value={fullName}
                      placeholder="first_name"
                      label="first_name"
                    // onChangeText={(nextValue) => setFullName(nextValue)}
                    />
                  </View>
                  <View style={[{ width: '48%' }]}>
                    <Input
                      // value={fullName}
                      placeholder="last_name"
                      label="last_name"
                    // onChangeText={(nextValue) => setFullName(nextValue)}
                    />
                  </View>
                </View>
                <CustomTextInput
                  // value={fullName}
                  placeholder="phone_number"
                  label="phone_number"
                  keyboardType={'phone-pad'}
                // onChangeText={(nextValue) => setFullName(nextValue)}
                />
                <FilterInput
                  label={'address'}
                  handleValueChange={handleValueChange}
                  // value={candidateData.region}
                  data={['addis_ababa', 'amhara', 'tigray']}
                // error={inputError?.region}
                />
              </View>
            ) : null}

          </View>
        ) : null}
        {step == 1 ? (
          <View style={[{ marginTop: 50 }]}>
            <CustomTextInput
              placeholder="enter_email_address"
              label="enter_your_email_address"
              input={account.email}
              setInput={text => {
                handleValueChange('email', text);
              }}
              error={inputError?.email}
            />
            <CustomTextInput
              
              placeholder="create_a_password"
              label="create_a_password"
              input={account.password}
              setInput={text => {
                handleValueChange('password', text);
              }}
              error={inputError?.password}
            />
            <CustomTextInput
              placeholder="confirm_password"
              label="confirm_password"
            input={account.confirm_password}
            setInput={text => {
              handleValueChange('confirm_password', text);
            }}
            error={inputError?.confirm_password} 
            />
          </View>
        ) : null}
        <View style={[{flexDirection:"row", justifyContent:"space-between",}]}>
        {step==1?<View style={[{ paddingVertical: 20, width:'48%',  }]}>
          <Button
            theme={'primary'}
            label={'back'}
            height={40}
            onPress={() => {
              setStep(step - 1)
            }}
          />
        </View>:null}
        <View style={[{ paddingVertical: 20,width:step==1?'48%':'100%' }]}>
          <Button
            theme={'primary'}
            label={'next'}
            height={40}
            onPress={() => {
              // step < 1 ? setStep(step + 1) : registerBtn();
              step < 1 ? passStep0() : registerBtn();
            }}
          />
        </View>
        </View>
      </View>
    );
  };

  const Verification = () => {
    return (
      <View
        style={{ height: screenHeight, width: screenWidth, alignSelf: 'center' }}>
        <View
          style={[
            {
              position: 'absolute',
              top: 0,
              left: 0,
              flexDirection: 'row',
              justifyContent: 'space-between',
              backgroundColor: color.primary,
            },
          ]}>
          <View
            style={[
              styles.back,
              { marginTop: -screenWidth / 8, marginLeft: -screenWidth / 1.1 },
            ]}></View>
          <View
            style={[
              styles.back,
              {
                marginBottom: screenWidth / 3,
                marginLeft: screenWidth / 1.2,
              },
            ]}></View>
        </View>

        <View style={{ paddingHorizontal: 20 }}>
          <View
            style={{
              width: '100%',
              height: Dimensions.get('window').height / 1.6,
              justifyContent: 'center',
              justifyContent: 'flex-start',
              alignItems: 'flex-start',
            }}>
            <Image
              source={require('../../assets/images/besewLogo.png')}
              resizeMode="contain"
              style={{
                alignSelf: 'center',
                width: '80%',
                marginTop: -Dimensions.get('window').height / 2.3,
              }}
            />
          </View>

          <Text
            style={[
              textStyles.text_regular,
              {
                fontSize: 20,
                alignSelf: 'center',
                color: '#3680E1',
              },
            ]}>
            Verification phone number
          </Text>

          <Text style={[textStyles.text_regular, { textAlign: 'center' }]}>
            Enter your phone number and you will receive SMS code on your phone
            number
          </Text>
          <Text
            style={[
              textStyles.text_regular,
              { textAlign: 'center', paddingTop: 20 },
            ]}>
            Enter number
          </Text>
          <TextInput
            style={[
              textStyles.text_regular,
              { borderBottomWidth: 1, marginHorizontal: 40, fontSize: 20 },
            ]}
            onChangeText={text => setPhone(text)}
            value={phone}
            keyboardType="phone-pad"></TextInput>

          <View style={[{ padding: 20 }]}>
            <Button
              theme={'primary'}
              label={'send_code'}
              onPress={verificationBtn}
            />
          </View>

        </View>
      </View>
    );
  };

  const Otp = () => {
    return (
      <View
        style={{ height: screenHeight, width: screenWidth, alignSelf: 'center' }}>
        <View
          style={[
            {
              position: 'absolute',
              top: 0,
              left: 0,
              flexDirection: 'row',
              justifyContent: 'space-between',
              backgroundColor: color.primary,
            },
          ]}>
          <View
            style={[
              styles.back,
              { marginTop: -screenWidth / 8, marginLeft: -screenWidth / 1.1 },
            ]}></View>
          <View
            style={[
              styles.back,
              {
                marginBottom: screenWidth / 3,
                marginLeft: screenWidth / 1.2,
              },
            ]}></View>
        </View>

        <View style={{ marginTop: 20 }}>
          <View
            style={{
              width: '100%',
              height: Dimensions.get('window').height / 1.6,
              justifyContent: 'center',
              justifyContent: 'flex-start',
              alignItems: 'flex-start',
            }}>
            <Image
              source={require('../../assets/images/besewLogo.png')}
              resizeMode="contain"
              style={{
                alignSelf: 'center',
                width: '80%',
                marginTop: -Dimensions.get('window').height / 2.3,
              }}
            />
          </View>
          <Text
            style={[
              textStyles.text_regular,
              {
                fontSize: 20,
                alignSelf: 'center',
                color: '#3680E1',
              },
            ]}>
            Verification Code
          </Text>
          <Text
            style={{
              fontSize: 14,
              marginTop: 10,
              marginBottom: 20,
              alignSelf: 'center',
            }}>
            Enter the code here
          </Text>
          <View style={styles.inputContainer}>
            {Array.from({ length: 4 }, (_, index) => (
              <TextInput
                // onFocus={() => scrollTop(0)}
                key={index}
                ref={inputRefs[index]}
                style={styles.input}
                value={otp[index]}
                onChangeText={text => handleOtpChange(index, text)}
                maxLength={1}
                keyboardType="numeric"
              />
            ))}
          </View>
          <Button label={'resend_code'} />
          <View style={[{ padding: 20 }]}>
            <Button onPress={signUp} theme={'primary'} label={'next'} />
          </View>

        </View>
      </View>
    );
  };

  return (
    <ScrollView style={{ backgroundColor: 'white' }}>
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
      {isRegister
        ? Register()
        : isVerification
          ? Verification()
          : isOtp
            ? Otp()
            : ''}
    </ScrollView>
  );
}
