import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import HouseholdProfile      from '../../../../screens/household/HouseholdProfile';
import HouseholdRatingScreen from '../../../../screens/agent/feedback/HouseholdRatingScreen';
import WorkerRatingScreen    from '../../../../screens/agent/feedback/WorkerRatingScreen';
import FeedbackHistoryScreen from '../../../../screens/agent/feedback/FeedbackHistoryScreen';
import DisputeScreen         from '../../../../screens/agent/disputes/DisputeScreen';

const Stack = createNativeStackNavigator();
export default function AccountStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown:false}}>
      <Stack.Screen name="account-home"     component={HouseholdProfile} />
      <Stack.Screen name="household-rating" component={HouseholdRatingScreen} />
      <Stack.Screen name="worker-rating"    component={WorkerRatingScreen} />
      <Stack.Screen name="feedback-history" component={FeedbackHistoryScreen} />
      <Stack.Screen name="dispute"          component={DisputeScreen} />
    </Stack.Navigator>
  );
}
