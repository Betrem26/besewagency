import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import RequestTracker from '../../../../screens/household/RequestTracker';
import PostJobRequest from '../../../../screens/household/PostJobRequest';
import DisputeScreen  from '../../../../screens/agent/disputes/DisputeScreen';

const Stack = createNativeStackNavigator();
export default function RequestsStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown:false}}>
      <Stack.Screen name="requests-home" component={RequestTracker} />
      <Stack.Screen name="post-request"  component={PostJobRequest} />
      <Stack.Screen name="dispute"       component={DisputeScreen} />
    </Stack.Navigator>
  );
}
