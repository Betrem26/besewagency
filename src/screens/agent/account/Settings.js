import React, {useContext} from 'react';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import {ScrollView, View, Alert} from 'react-native';
import {color} from '../../../styles/Styles';
import {PreferenceContext} from '../../../Hooks/useContext/Preference';
import SettingButton from '../../../components/Button/SettingButton';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';

function Settings({navigation, route}) {
  const {translate} = useContext(PreferenceContext);
  const {logout} = useContext(AuthContext);

  const buttons = [
    {label: 'set_up_bank_account',   nav: 'bank'},
    {label: 'notifications',         nav: 'notification-setting'},
    {label: 'reports',               nav: 'reports'},
    {label: 'terma_and_conditions',  nav: 'terms'},
  ];

  const handleLogout = () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out?',
      [
        {text: 'Cancel', style: 'cancel'},
        {text: 'Log Out', style: 'destructive', onPress: () => { logout(); }},
      ],
    );
  };

  return (
    <View style={{flex: 1}}>
      <TransparentNav back backLabel="settings" />
      <ScrollView contentContainerStyle={{backgroundColor: color.white}}>
        {buttons.map((btn, i) => (
          <View key={i}>
            <SettingButton
              label={btn.label}
              onPress={() => navigation.navigate(btn.nav)}
            />
          </View>
        ))}
        <SettingButton label="log_out" onPress={handleLogout} />
      </ScrollView>
    </View>
  );
}

export default Settings;
