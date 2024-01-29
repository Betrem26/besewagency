import React, {useContext, useState} from 'react';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import {ScrollView, Text, TouchableOpacity, View} from 'react-native';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import {PreferenceContext} from '../../../Hooks/useContext/Preference';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import Entypo from 'react-native-vector-icons/Entypo';
import FastImage from '../../../components/image/FastImage';
import Button from '../../../components/Button/Button';
import CustomTextInput from '../../../components/Input/CustomTextInput';
import FilterInput from '../../../components/Input/FilterInput';
import FileUpload from '../../../components/Input/FileUpload';
import Radio from '../../../components/Select/Radio';
import CustomModal from '../../../components/modal/CustomModal';
import CustomDropDown from '../../../components/Input/CustomDropDown';

function EditEmployee({navigation, route}) {
  const {translate} = useContext(PreferenceContext);
  const [account, setAccount] = useState(route.params.account[0]);
  console.log(account);
  const [showConfirm, setshowConfirm] = useState(false);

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
    },
  ]);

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
  const handleSave = () => {
    setshowConfirm(true);
    setTimeout(() => {
      setshowConfirm(false);
      navigation.navigate('profile')
    }, 1000);
  };
  return (
    <View style={[{flex: 1}]}>
      <CustomModal
        modalVisibility={showConfirm}
        setModalVisibility={setshowConfirm}
        innerModal={
          <View style={[{padding: 30}]}>
            <Text
              style={[
                textStyles.text_Bold,
                {
                  textTransform: 'capitalize',
                  fontSize: scale(20),
                  textAlign: 'center',
                },
              ]}>
              {translate('employee_information_saved')}
            </Text>
          </View>
        }
      />
      <TransparentNav
        back={true}
        backLabel={"edit_employee"}
        rightBtns={
          <View style={[{width: scale(70)}]}>
            <Button
              label={'save'}
              paddingHorizontal={1}
              btnBG={'transparent'}
              textcolor={color.green}
              theme={'primary'}
              fontSize={scale(18)}
              onPress={() => handleSave()}
            />
          </View>
        }
      />
      <View style={[{flex: 1, backgroundColor: color.white}]}>
        <ScrollView
          contentContainerStyle={{
            backgroundColor: color.white,
          }}>
          <View style={[{padding: 20}]}>
            <View style={[{gap: 10}]}>
              <View style={[{}]}>
                <View
                  style={[
                    {
                      flexDirection: 'row',
                      width: '100%',
                      justifyContent: 'space-between',
                    },
                  ]}>
                  <View
                    style={[
                      {
                        width: '48%',
                        backgroundColor: color.outline,
                        borderRadius: 20,
                        paddingHorizontal: 10,
                      },
                    ]}>
                    <CustomTextInput
                      label={'first_name'}
                      placeholder={'first_name'}
                      paddingVertical={1}
                      input={account.first_name}
                      setInput={text => {
                        handleValueChange('first_name', text);
                      }}
                      error={inputError?.first_name}
                      labelColor={color.blue_black}
                    />
                  </View>
                  <View
                    style={[
                      {
                        width: '48%',
                        backgroundColor: color.outline,
                        borderRadius: 20,
                        paddingHorizontal: 10,
                      },
                    ]}>
                    <CustomTextInput
                      label={'last_name'}
                      placeholder={'last_name'}
                      paddingVertical={1}
                      input={account.first_name}
                      setInput={text => {
                        handleValueChange('last_name', text);
                      }}
                      error={inputError?.last_name}
                      labelColor={color.blue_black}
                    />
                  </View>
                </View>
              </View>
            </View>

            <View style={[{}]}>
              <CustomTextInput
                label={'phone_number'}
                placeholder={'enter_phone_number'}
                paddingVertical={10}
                input={account.phone_number}
                setInput={text => {
                  handleValueChange('phone_number', text);
                }}
                error={inputError?.phone_number}
              />
              <CustomTextInput
                label={'adress'}
                placeholder={'enter_adress'}
                paddingVertical={10}
                input={account.adress}
                setInput={text => {
                  handleValueChange('adress', text);
                }}
                error={inputError?.adress}
              />
              <View
                style={[
                  {
                    flexDirection: 'row',
                    width: '100%',
                    justifyContent: 'space-between',
                  },
                ]}>
                <View
                  style={[
                    {
                      backgroundColor: color.outline,
                      borderRadius: 15,
                      width: '25%',
                      justifyContent: 'center',
                    },
                  ]}>
                  <Text
                    style={[
                      textStyles.text_regular,
                      {paddingHorizontal: 20, fontSize: scale(18)},
                    ]}>
                    ID
                  </Text>
                </View>
                <View
                  style={[
                    {
                      backgroundColor: color.outline,
                      borderRadius: 15,
                      width: '70%',
                    },
                  ]}>
                  <CustomTextInput
                    placeholder={'id_no'}
                    paddingVertical={5}
                    input={account.id_no}
                    setInput={text => {
                      handleValueChange('id_no', text);
                    }}
                    error={inputError?.id_no}
                  />
                </View>
              </View>
            </View>

            <View style={[{}]}>
              <CustomDropDown
                currentSelected={account.role}
                label={'role'}
                data={[
                  {id: 1, name: 'agent'},
                  {id: 2, name: 'employee'},
                ]}
                value={account.role}
                setSelected={input => {
                  setAccount({...account, role: input});
                  setinputError({
                    ...inputError,
                    role: '',
                  });
                }}
                error={inputError?.role}
              />
            </View>
            <View style={[{flexDirection:'row', justifyContent:'space-between',}]}>
              <View style={[{width: '48%'}]}>
                <CustomDropDown
                  currentSelected={account.performance_baseline}
                  label={'performance_baseline'}
                  data={[
                    {id: 1, name: 'daily'},
                    {id: 2, name: 'weekly'},
                    {id: 2, name: 'monthly'},
                  ]}
                  value={account.role}
                  setSelected={input => {
                    setAccount({...account, performance_baseline: input});
                    setinputError({
                      ...inputError,
                      performance_baseline: '',
                    });
                  }}
                  error={inputError?.performance_baseline}
                />
              </View>
              <View style={[{width: '48%'}]}>
                <CustomTextInput
                  label={'set_target'}
                  placeholder={'id_no'}
                  paddingVertical={8}
                  input={account.target}
                  setInput={text => {
                    handleValueChange('target', text);
                  }}
                  error={inputError?.target}
                />
              </View>
            </View>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

export default EditEmployee;
