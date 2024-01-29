import React, {useContext, useState} from 'react';
import {ScrollView, Text, View} from 'react-native';
import SettingButton from '../../../../components/Button/SettingButton';
import TransparentNav from '../../../../components/TopNavigation/TransparentNav/TransparentNav';
import {scale} from 'react-native-size-matters';
import Button from '../../../../components/Button/Button';
import {color, textStyles} from '../../../../styles/Styles';
import CustomDropDown from '../../../../components/Input/CustomDropDown';
import CustomTextInput from '../../../../components/Input/CustomTextInput';
import { PreferenceContext } from '../../../../Hooks/useContext/Preference';
import UnlockPremium from '../../../../components/modal/UnllockPreminum';

function Reports({navigation}) {
const {translate}=useContext(PreferenceContext)
const[premiumModal, setpremiumModal]=useState(false)
  const [bankDetails, setbankDetails] = useState({
    bank: '',
    account_number: '',
    commission_type: '',
    commission_amount: '',
  });

const handleAccept=()=>{
setpremiumModal(false)
}
  
  return (
    <View style={[{flex: 1}]}>
      <TransparentNav back={true} backLabel={'reports'} />
      <ScrollView>
        <View style={[{paddingHorizontal: 20}]}>
          <View
            style={[
              {
                borderWidth: 1,
                padding: 10,
                borderRadius: 20,
                borderColor: color.light_primary,
                gap: 20,
              },
            ]}>
            <View
              style={[{flexDirection: 'row', justifyContent: 'space-between'}]}>
              <View style={[{gap: 20}]}>
                <View>
                  <Text
                    style={[
                      textStyles.text_regular_gray,
                      {textTransform: 'capitalize'},
                    ]}>
                    {translate('report_type')}
                  </Text>
                  <Text
                    style={[
                      textStyles.text_regular,
                      {textTransform: 'capitalize'},
                    ]}>
                    {translate('misinformation')}
                  </Text>
                </View>
                <View>
                  <Text
                    style={[
                      textStyles.text_regular_gray,
                      {textTransform: 'capitalize'},
                    ]}>
                    {translate('reporter')}
                  </Text>
                  <Text
                    style={[
                      textStyles.text_regular,
                      {textTransform: 'capitalize'},
                    ]}>
                    {translate('not_anonymus')}
                  </Text>
                </View>
              </View>
              <View style={[{gap: 20}]}>
                <View>
                  <Text
                    style={[
                      textStyles.text_regular_gray,
                      {textTransform: 'capitalize'},
                    ]}>
                    {translate('date')}
                  </Text>
                  <Text
                    style={[
                      textStyles.text_regular,
                      {textTransform: 'capitalize'},
                    ]}>
                    10/10/2020
                  </Text>
                </View>
                <View>
                  <Text
                    style={[
                      textStyles.text_regular_gray,
                      {textTransform: 'capitalize'},
                    ]}>
                    {translate('status')}
                  </Text>
                  <Text
                    style={[
                      textStyles.text_regular,
                      {textTransform: 'capitalize'},
                    ]}>
                    {translate('warning')}
                  </Text>
                </View>
              </View>
            </View>
            <View
              style={[
                {
                  borderWidth: 1,
                  padding: 10,
                  borderRadius: 20,
                  borderColor: color.primary,
                },
              ]}>
              <SettingButton
                padding={1}
                label={'see_who_reported_you'}
                onPress={() => setpremiumModal(true)}
              />
            </View>
          </View>
        </View>
      </ScrollView>
      <UnlockPremium
        modalVisibility={premiumModal}
        setModalVisibility={setpremiumModal}
        modalParam={{
          title: translate('Unlock_premium'),
          message: translate(
            'Upgrade to premium feature to be able to see who reported you and resolve any conflict',
          ),
          accept: 'Upgrade',
          handleAccept: handleAccept,
        }}
      />
    </View>
  );
}

export default Reports;
