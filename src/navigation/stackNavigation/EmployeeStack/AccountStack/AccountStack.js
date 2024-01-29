import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Companies from '../../../../screens/employee/companies/Companies';
import Account from '../../../../screens/employee/account/Account';

const Stack = createNativeStackNavigator();
function AccountStack() {
  return (
    <Stack.Navigator
      screenOptions={{headerShown: false}}
      initialRouteName="account-screen">
      <Stack.Screen name="account-screen" component={Account} />
    </Stack.Navigator>
  );
}

export default AccountStack;
