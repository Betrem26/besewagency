import React, {useState} from 'react';
import {ScrollView, View} from 'react-native';
import SettingButton from '../../../../components/Button/SettingButton';
import TransparentNav from '../../../../components/TopNavigation/TransparentNav/TransparentNav';
import {scale} from 'react-native-size-matters';
import Button from '../../../../components/Button/Button';
import {color} from '../../../../styles/Styles';
import CustomDropDown from '../../../../components/Input/CustomDropDown';
import CustomTextInput from '../../../../components/Input/CustomTextInput';

function Bank({navigation}) {
  const [notificationStatus, setnotificationStatus] = useState(false);
  const [applicationAlert, setapplicationAlert] = useState(false);
  const [schedule, setschedule] = useState(false);
  const [transferRequests, settransferRequests] = useState(false);
  const [bankDetails, setbankDetails] = useState({
    bank: '',
    account_number: '',
    commission_type: '',
    commission_amount: '',
  });
  const [inputError, setinputError] = useState({
    bank: '',
    account_number: '',
    commission_type: '',
    commission_amount: '',
  });
  
  const handleSave = () => {
    navigation.goBack();
  };
    const handleValueChange = (label, value) => {
      setbankDetails({
        ...bankDetails,
        [label]: value,
      });
      setinputError({
        ...inputError,
        [label]: '',
      });
    };
  return (
    <View style={[{flex: 1}]}>
      <TransparentNav
        back={true}
        backLabel={'set_up_bank_account'}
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
      <ScrollView>
        <View style={[{paddingHorizontal: 20}]}>
          <CustomDropDown
            data={[
              {id: 1, name: 'bank of abyssinya'},
              {id: 2, name: 'commercial bank '},
              {id: 3, name: 'awash bank'},
              {id: 4, name: 'nib bank'},
              {id: 5, name: 'dashen bank'},
              {id: 6, name: 'ahadu bank'},
              {id: 7, name: 'oromia bank'},
            ]}
            label={'bank'}
            PlaceHolders={'select bank'}
            value={bankDetails.bank}
            currentSelected={bankDetails.bank}
            setSelected={input => {
              setbankDetails({...bankDetails, bank: input});
              setinputError({
                ...inputError,
                bank: '',
              });
            }}
            error={inputError?.bank}
          />
          <CustomTextInput
            label={'account_number'}
            placeholder={'account_number'}
            paddingVertical={5}
            input={bankDetails.account_number}
            setInput={text => {
              handleValueChange('account_number', text);
            }}
            error={inputError?.account_number}
            keyboardType={'phone-pad'}
          />
          <CustomDropDown
            data={[
              {id: 1, name: 'percent'},
              {id: 2, name: 'amount in birr'},
              {id: 3, name: 'free'},
            ]}
            label={'commission_type'}
            PlaceHolders={'select'}
            value={bankDetails.commission_type}
            currentSelected={bankDetails.commission_type}
            setSelected={input => {
              setbankDetails({...bankDetails, commission_type: input});
              setinputError({
                ...inputError,
                commission_type: '',
              });
            }}
            error={inputError?.commission_type}
          />
          <CustomTextInput
            label={'commission_amount'}
            placeholder={'commission_amount'}
            paddingVertical={5}
            input={bankDetails.commission_amount}
            setInput={text => {
              handleValueChange('account_number', text);
            }}
            error={inputError?.commission_amount}
            keyboardType={'phone-pad'}
          />
        </View>
      </ScrollView>
    </View>
  );
}

export default Bank;
