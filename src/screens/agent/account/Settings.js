import React, {useContext, useState} from 'react';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import {ScrollView, Text, TouchableOpacity, View} from 'react-native';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import {PreferenceContext} from '../../../Hooks/useContext/Preference';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import Entypo from 'react-native-vector-icons/Entypo';
import FastImage from '../../../components/image/FastImage';
import SettingButton from '../../../components/Button/SettingButton';
import { AuthContext } from '../../../Hooks/useContext/AuthContext';

function Settings({navigation, route}) {
  const {translate} = useContext(PreferenceContext);
  const {logout} = useContext(AuthContext);
const buttons = [
  {label: 'preferences', navigation: 'preferences'},
  {label: 'set_up_bank_account', navigation: 'bank'},
  {label: 'settings_and_privacy', navigation: 'privacy'},
  {label: 'notifications', navigation: 'notification-setting'},
  {label: 'change_language', navigation: 'language'},
  {label: 'reports', navigation: 'reports'},
  {label: 'help_and_feedback', navigation: 'help'},
  {label: 'contact_center', navigation: 'contact'},
  {label: 'terma_and_conditions', navigation: 'terms'},
  // {label: 'log_out', navigation: 'log_out'},
];



  return (
    <View style={[{flex: 1}]}>
      <TransparentNav back={true} backLabel={'settings'} />
      <ScrollView
        contentContainerStyle={{
          flex: 1,
          backgroundColor: color.white,
        }}>
        <View>{buttons && buttons.map((button, index)=>{
            return (
              <View key={index}>
                <SettingButton
                  label={button.label}
                  onPress={() => navigation.navigate(button.navigation)}
                />
              </View>
            );
        })}</View>
         <SettingButton
                  label={'log_out'}
                  onPress={() =>{logout(), navigation.navigate('Wellcome')}}
                />
       
      </ScrollView>
    </View>
  );
}

export default Settings;
