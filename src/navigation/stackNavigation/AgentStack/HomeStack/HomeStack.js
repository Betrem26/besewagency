import React from 'react'
import {createNativeStackNavigator} from '@react-navigation/native-stack';

import FeedBack from '../../../../screens/agent/candidates/FeedBack';
import NotificationRing from '../../../../screens/agent/home/NotificationRing';
import NotificationDetails from '../../../../screens/agent/home/NotificationDetails';
import PaymentPage from '../../../../screens/agent/home/PaymentPage';
import Profile from '../../../../screens/agent/account/Profile';

import EditPro from '../../../../screens/agent/home/EditPro';
import Dashboard from '../../../../screens/agent/home/homeComponents/DashBoard';
import Home from '../../../../screens/agent/home/Home';
import ManageEmployees from '../../../../screens/agent/account/ManageEmployees';
import Settings from '../../../../screens/agent/account/Settings';
import EditAgencyInfo from '../../../../screens/agent/account/EditAgencyInfo';
import EditEmployee from '../../../../screens/agent/account/EditEmployee';
import BottomTabAgent from '../../../tabNavigation/BottomTabEmployee';
import NotificationSetting from '../../../../screens/agent/account/Settings/NotificationSetting';
import Bank from '../../../../screens/agent/account/Settings/Bank';
import Reports from '../../../../screens/agent/account/Settings/Reports';







const Stack = createNativeStackNavigator();
function HomeStack() {
  return (
    <Stack.Navigator
      screenOptions={{headerShown: false}}
      initialRouteName="home">
      {/* <Stack.Screen name="home-screen" component={HomeScreen} /> */}
      {/* <Stack.Screen name="home-screen" component={Dashboard} /> */}
      <Stack.Screen name="home" component={Home} />
      {/* <Stack.Screen name="home-screen" component={BottomTabAgent} /> */}

      <Stack.Screen name="feedback" component={FeedBack} />
      <Stack.Screen name="notir" component={NotificationRing} />
      <Stack.Screen name="ndetail" component={NotificationDetails} />
      <Stack.Screen name="payment" component={PaymentPage} />
      <Stack.Screen name="profile" component={Profile} />
      <Stack.Screen name="editpro" component={EditPro} />
      <Stack.Screen name="manage-employees" component={ManageEmployees} />
      <Stack.Screen name="settings" component={Settings} />
      <Stack.Screen name="edit-agency-info" component={EditAgencyInfo} />
      <Stack.Screen name="edit-employee" component={EditEmployee} />

      <Stack.Screen name="notification-setting" component={NotificationSetting} />
      <Stack.Screen name="bank" component={Bank} />
      <Stack.Screen name="reports" component={Reports} />


      {/* <Stack.Screen name="notification-setting" component={NotificationSetting} /> */}

    </Stack.Navigator>
  );
}

export default HomeStack