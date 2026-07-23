import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import BrokerProfile        from '../../../../screens/broker/BrokerProfile';
import BrokerDashboard      from '../../../../screens/broker/BrokerDashboard';
import BrokerRequestFeed    from '../../../../screens/broker/BrokerRequestFeed';
import HouseholdRatingScreen from '../../../../screens/agent/feedback/HouseholdRatingScreen';

const Stack = createNativeStackNavigator();
export default function BrokerAccountStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown:false}}>
      <Stack.Screen name="broker-acc-home"   component={BrokerProfile}/>
      <Stack.Screen name="broker-home"       component={BrokerDashboard}/>
      <Stack.Screen name="broker-requests"   component={BrokerRequestFeed}/>
      <Stack.Screen name="household-rating"  component={HouseholdRatingScreen}/>
    </Stack.Navigator>
  );
}
