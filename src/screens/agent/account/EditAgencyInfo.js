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

function EditAgencyInfo({navigation, route}) {
  const {translate} = useContext(PreferenceContext);
  console.log(route.params.AccountInfo);
  const [account, setAccount] = useState(route.params.AccountInfo);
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
const handleSave=()=>{
    setshowConfirm(true)
    setTimeout(() => {
        setshowConfirm(false)
        navigation.navigate('profile')
    }, 1000);
}
  return (
    <View style={[{flex: 1}]}>
      <CustomModal
        modalVisibility={showConfirm}
        setModalVisibility={setshowConfirm}
        innerModal={
          <View style={[{padding:30}]}>
         <Text style={[textStyles.text_Bold,{textTransform:'capitalize', fontSize:scale(20), textAlign:"center"}]}>{translate('agency_information_saved')}</Text>
          </View>
        }
      />
      <TransparentNav
        back={true}
        backLabel={"edit_agency's_information"}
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
              <View
                style={[
                  {
                    backgroundColor: color.outline,
                    borderRadius: 20,
                    paddingHorizontal: 10,
                  },
                ]}>
                <CustomTextInput
                  label={'agency_name'}
                  placeholder={'enter_your_agency_name'}
                  paddingVertical={1}
                  input={account.agency_name}
                  setInput={text => {
                    handleValueChange('agency_name', text);
                  }}
                  error={inputError?.agency_name}
                  labelColor={color.blue_black}
                />
              </View>

              <View
                style={[
                  {
                    backgroundColor: color.outline,
                    borderRadius: 20,
                    paddingHorizontal: 10,
                  },
                ]}>
                <FileUpload
                  label={'liscence'}
                  placeholder={'file.pdf'}
                  labelColor={color.blue_black}
                />
              </View>
              <View
                style={[
                  {
                    backgroundColor: color.outline,
                    borderRadius: 20,
                    paddingHorizontal: 10,
                  },
                ]}>
                <CustomTextInput
                  label={'liscence_number'}
                  placeholder={'enter_liscence_number'}
                  paddingVertical={1}
                  input={account.liscence_number}
                  setInput={text => {
                    handleValueChange('liscence_number', text);
                  }}
                  error={inputError?.liscence_number}
                  labelColor={color.blue_black}
                />
              </View>
            </View>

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
                flex={true}
                selected={account.liscence_type.id}
                setSelected={text =>
                  setAccount({...account, liscence_type: text})
                }
              />
            </View>

            <View style={[{}]}>
              <CustomTextInput
                label={'phone_number'}
                placeholder={'enter_phone_number'}
                paddingVertical={5}
                input={account.phone_number}
                setInput={text => {
                  handleValueChange('phone_number', text);
                }}
                error={inputError?.phone_number}
                bottomBorder={true}
              />
              <CustomTextInput
                label={'region'}
                placeholder={'enter_region'}
                paddingVertical={5}
                input={account.region}
                setInput={text => {
                  handleValueChange('region', text);
                }}
                error={inputError?.region}
                bottomBorder={true}
              />
              <CustomTextInput
                label={'city'}
                placeholder={'enter_city'}
                paddingVertical={5}
                input={account.city}
                setInput={text => {
                  handleValueChange('city', text);
                }}
                error={inputError?.city}
                bottomBorder={true}
              />
            </View>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

export default EditAgencyInfo;
