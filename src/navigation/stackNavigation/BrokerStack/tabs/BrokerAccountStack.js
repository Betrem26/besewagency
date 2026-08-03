import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import BrokerProfile        from '../../../../screens/broker/BrokerProfile';
import BrokerDashboard      from '../../../../screens/broker/BrokerDashboard';
import BrokerRequestFeed    from '../../../../screens/broker/BrokerRequestFeed';
import BrokerVerifyPhone    from '../../../../screens/broker/BrokerVerifyPhone';

const Stack = createNativeStackNavigator();
export default function BrokerAccountStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown:false}}>
      <Stack.Screen name="broker-acc-home"   component={BrokerProfile}/>
      <Stack.Screen name="verify-phone"      component={BrokerVerifyPhone}/>
      <Stack.Screen name="broker-home"       component={BrokerDashboard}/>
      <Stack.Screen name="broker-requests"   component={BrokerRequestFeed}/>
    </Stack.Navigator>
  );
}
