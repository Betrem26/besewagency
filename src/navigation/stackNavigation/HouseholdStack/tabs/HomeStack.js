import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import HouseholdDashboard   from '../../../../screens/household/HouseholdDashboard';
import PostJobRequest        from '../../../../screens/household/PostJobRequest';
import RequestTracker        from '../../../../screens/household/RequestTracker';
import HouseholdProfile      from '../../../../screens/household/HouseholdProfile';
import HouseholdRatingScreen from '../../../../screens/agent/feedback/HouseholdRatingScreen';
import WorkerRatingScreen    from '../../../../screens/agent/feedback/WorkerRatingScreen';
import DisputeScreen         from '../../../../screens/agent/disputes/DisputeScreen';

const Stack = createNativeStackNavigator();
export default function HomeStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown:false}}>
      <Stack.Screen name="household-home"   component={HouseholdDashboard} />
      <Stack.Screen name="profile"          component={HouseholdProfile} />
      <Stack.Screen name="post-request"     component={PostJobRequest} />
      <Stack.Screen name="request-tracker"  component={RequestTracker} />
      <Stack.Screen name="household-rating" component={HouseholdRatingScreen} />
      <Stack.Screen name="worker-rating"    component={WorkerRatingScreen} />
      <Stack.Screen name="dispute"          component={DisputeScreen} />
      <Stack.Screen name="notification"     component={RequestTracker} />
    </Stack.Navigator>
  );
}
