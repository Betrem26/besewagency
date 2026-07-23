import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import HouseholdPaymentsScreen from '../../../../screens/household/HouseholdPaymentsScreen';
import PaymentPage             from '../../../../screens/agent/home/PaymentPage';

const Stack = createNativeStackNavigator();
export default function PaymentsStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown:false}}>
      <Stack.Screen name="payments-home" component={HouseholdPaymentsScreen} />
      <Stack.Screen name="payment"       component={PaymentPage} />
    </Stack.Navigator>
  );
}
