import React, { useState } from 'react'
import { ScrollView, View } from 'react-native'
import SettingButton from '../../../../components/Button/SettingButton'
import TransparentNav from '../../../../components/TopNavigation/TransparentNav/TransparentNav';
import { scale } from 'react-native-size-matters';
import Button from '../../../../components/Button/Button';
import { color } from '../../../../styles/Styles';

function NotificationSetting({navigation}) {
    const [notificationStatus,setnotificationStatus]=useState(false)
    const [applicationAlert, setapplicationAlert] = useState(false);
    const [schedule, setschedule] = useState(false);
    const [transferRequests, settransferRequests] = useState(false);
  const handleSave = () => {
    navigation.goBack()
  };
  return (
    <View style={[{flex: 1}]}>
      <TransparentNav back={true} backLabel={'notification_setting'}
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
          <SettingButton
            label={'all_notifications'}
            toggle={true}
            toggleActive={notificationStatus}
            onPress={() => setnotificationStatus(!notificationStatus)}
          />
          <SettingButton
            label={'notify_when_someone_applies_or_the_job'}
            toggle={true}
            toggleActive={applicationAlert}
            onPress={() => setapplicationAlert(!applicationAlert)}
          />
          <SettingButton
            label={'Alert when upcoming jobs approach their scheduled date.'}
            toggle={true}
            toggleActive={schedule}
            onPress={() => setschedule(!schedule)}
          />
          <SettingButton
            label={'Transfer requests'}
            toggle={true}
            toggleActive={transferRequests}
            onPress={() => settransferRequests(!transferRequests)}
          />
        </View>
      </ScrollView>
    </View>
  );
}

export default NotificationSetting