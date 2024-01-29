import {React, useContext, useState} from 'react';
import {
  View,
  Image,
  ScrollView,
  TextInput,
  Dimensions,
  ImageBackground,
  TouchableOpacity,
  Text,
} from 'react-native';
// import {
//     Icon,
//     IconElement,
//     Input,
//     Button,
//     Layout,
//   } from "@ui-kitten/components";
import {Pressable} from 'react-native';
import Input from '../../components/Input/Input';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {scale} from 'react-native-size-matters';
import {PreferenceContext} from '../../Hooks/useContext/Preference';
import {color, textStyles} from '../../styles/Styles';
import Radio from '../../components/Select/Radio';
import FilterInput from '../../components/Input/FilterInput';
import FileUpload from '../../components/Input/FileUpload';
import CustomTextInput from '../../components/Input/CustomTextInput';

export default function SignUp({navigation}) {
  const screenWidth = Dimensions.get('window').width;
  const screenHeight = Dimensions.get('window').height;
  const [isRegister, setIsRegister] = useState(true);
  const [isVerification, setIsVerification] = useState(false);
  const [isOtp, setIsOtp] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('+251');
  const {login} = useContext(AuthContext);

  const signUp = () => {
    // login()
    navigation.navigate('board');
  };
  const registerBtn = () => {
    setIsRegister(false);
    setIsVerification(true);
    setIsOtp(false);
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
  const {translate} = useContext(PreferenceContext);
  const [selectedAccount, setselectedAccount] = useState({
    id: 1,
    name: 'agency',
  });
  const [selectedLiscence, setSelectedLiscence] = useState({
    id: 1,
    name: 'local',
  });
  const setSelected = val => {
    setselectedAccount(val);
  };
  const setselectedLiscence = val => {
    setSelectedLiscence(val);
  };

  const handleValueChange = (label, value) => {
    // setcandidateData({
    //   ...candidateData,
    //   [label]: value,
    // });
    // setinputError({
    //   ...inputError,
    //   [label]: '',
    // });
  };
  console.log(selectedAccount);
  const Register = () => {
    return (
      <View style={{marginTop: 100, paddingHorizontal: 20}}>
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
        <Text
          style={[
            textStyles.text_regular,
            {padding: 10, textTransform: 'capitalize'},
          ]}>
          {translate('are_you_a/an')}:
        </Text>
        <Radio
          data={[
            {id: 1, name: 'agency'},
            {id: 2, name: 'broker'},
          ]}
          flex={true}
          backgroundColor={color.white_primary}
          selected={selectedAccount.id}
          setSelected={setSelected}
        />
        {selectedAccount.id == 1 ? (
          <View>
            <Input
              // value={fullName}
              placeholder="enter_your_agency_name"
              label="agency_name"
              // onChangeText={(nextValue) => setFullName(nextValue)}
            />
            <Input
              // value={phoneNumber}
              placeholder="enter_agency_phone_number"
              label="agency_phone_number"
              keyboardType="numeric"
              // onChangeText={(nextValue) => setPhoneNumber(nextValue)}
            />
            <View
              style={[
                {
                  flexDirection: 'row',
                  width: '100%',
                  justifyContent: 'space-between',
                },
              ]}>
              <View style={[{width: '48%'}]}>
                <FilterInput
                  label={'region'}
                  handleValueChange={handleValueChange}
                  // value={candidateData.region}
                  data={['addis_ababa', 'amhara', 'tigray']}
                  // error={inputError?.region}
                />
              </View>
              <View style={[{width: '48%'}]}>
                <FilterInput
                  label={'city'}
                  handleValueChange={handleValueChange}
                  // value={candidateData.city}
                  data={['addis_ababa', 'gondar', 'mekele']}
                  // error={inputError?.city}
                />
              </View>
            </View>

            <FileUpload
              label={'liscence'}
              placeholder={'upload_your_liscence'}
            />
            <FileUpload label={'photo/logo'} placeholder={'upload_photo'} />
            <View style={[{flexDirection: 'row', gap: 10}]}>
              <View>
                <Text
                  style={[
                    textStyles.text_regular,
                    {textTransform: 'capitalize', paddingTop: 10},
                  ]}>
                  {translate('liscence_type')}
                </Text>
                <Radio
                  data={[
                    {id: 1, name: 'local'},
                    {id: 2, name: 'internatinal'},
                  ]}
                  selected={selectedLiscence.id}
                  setSelected={setSelectedLiscence}
                />
              </View>
              <View style={[{flex: 1}]}>
                <Input
                  // value={fullName}
                  placeholder="liscence_number"
                  label="agency_name"
                  // onChangeText={(nextValue) => setFullName(nextValue)}
                />
              </View>
            </View>
          </View>
        ) : null}
        {selectedAccount.id == 2 ? (
          <View>
            <View
              style={[{flexDirection: 'row', justifyContent: 'space-between'}]}>
              <View style={[{width: '48%'}]}>
                <Input
                  // value={fullName}
                  placeholder="first_name"
                  label="first_name"
                  // onChangeText={(nextValue) => setFullName(nextValue)}
                />
              </View>
              <View style={[{width: '48%'}]}>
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

        <TouchableOpacity
          onPress={registerBtn}
          style={{
            height: 48,
            width: 250,
            backgroundColor: '#3680E1',
            marginTop: 40,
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
            Next
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  const Verification = () => {
    return (
      <ImageBackground
        style={{height: screenHeight, width: screenWidth, alignSelf: 'center'}}
        source={require('../../assets/images/lang.png')}>
        <Text
          style={{
            alignSelf: 'center',
            fontSize: 70,
            color: 'white',
            marginTop: 260,
          }}>
          BESEW
        </Text>

        <View style={{marginTop: 60, paddingHorizontal: 20}}>
          <Text
            style={{
              fontSize: 20,
              fontWeight: '700',
              marginTop: 60,
              alignSelf: 'center',
              color: '#3680E1',
            }}>
            Verification phone number
          </Text>

          <Input
            value={phoneNumber}
            placeholder="Enter phone number"
            // onChangeText={(nextValue) => setFullName(nextValue)}
            style={{
              width: 304,
              height: 55,

              alignSelf: 'center',
              backgroundColor: 'white',
              borderColor: 'white',

              marginTop: 20,
            }}
          />

          <TouchableOpacity
            onPress={verificationBtn}
            style={{
              height: 48,
              width: 250,
              backgroundColor: '#3680E1',
              marginTop: 45,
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
              Send Code
            </Text>
          </TouchableOpacity>
        </View>
      </ImageBackground>
    );
  };
  const Otp = () => {
    return (
      <ImageBackground
        style={{height: screenHeight, width: screenWidth, alignSelf: 'center'}}
        source={require('../../assets/images/lang.png')}>
        <Text
          style={{
            alignSelf: 'center',
            fontSize: 70,
            color: 'white',
            marginTop: 260,
          }}>
          BESEW
        </Text>
        <View style={{marginTop: 60}}>
          <Text
            style={{
              fontSize: 20,
              fontWeight: '700',
              marginTop: 60,
              alignSelf: 'center',
              color: '#3680E1',
            }}>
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
          <View style={{flexDirection: 'row', alignSelf: 'center'}}>
            <Input
              style={{
                width: 62,
                height: 69,

                backgroundColor: 'white',
                elevation: 5,
                marginRight: 5,
              }}
            />
            <Input
              style={{
                width: 62,
                height: 69,

                backgroundColor: 'white',
                elevation: 5,
                marginRight: 5,
              }}
            />
            <Input
              style={{
                width: 62,
                height: 69,

                backgroundColor: 'white',
                elevation: 5,
                marginRight: 5,
              }}
            />
            <Input
              style={{
                width: 62,
                height: 69,

                backgroundColor: 'white',
                elevation: 5,
                marginRight: 5,
              }}
            />
          </View>
          <TouchableOpacity>
            <Text style={{fontSize: 14, marginLeft: 60, color: '#30343F'}}>
              Resend Code
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={signUp}
            style={{
              height: 48,
              width: 250,
              backgroundColor: '#3680E1',
              marginTop: 40,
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
              Next
            </Text>
          </TouchableOpacity>
        </View>
      </ImageBackground>
    );
  };
  return (
    <ScrollView style={{backgroundColor: 'white'}}>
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
