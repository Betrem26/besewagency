/**
 * Household Stack — entry point
 * Wraps BottomTabHousehold inside a root stack so modals/overlays work correctly
 */
import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import BottomTabHousehold from '../../tabNavigation/BottomTabHousehold';

// Screens that can be pushed on top of all tabs (full-screen overlays)
import PostJobRequest        from '../../../screens/household/PostJobRequest';
import RequestTracker        from '../../../screens/household/RequestTracker';
import HouseholdProfile      from '../../../screens/household/HouseholdProfile';
import HouseholdPaymentsScreen from '../../../screens/household/HouseholdPaymentsScreen';
import ContractDetailScreen  from '../../../screens/agent/contracts/ContractDetailScreen';
import CreateContractScreen  from '../../../screens/agent/contracts/CreateContractScreen';
import HouseholdRatingScreen from '../../../screens/agent/feedback/HouseholdRatingScreen';
import WorkerRatingScreen    from '../../../screens/agent/feedback/WorkerRatingScreen';
import FeedbackHistoryScreen from '../../../screens/agent/feedback/FeedbackHistoryScreen';
import DisputeScreen         from '../../../screens/agent/disputes/DisputeScreen';
import PaymentPage           from '../../../screens/agent/home/PaymentPage';

const Stack = createNativeStackNavigator();

export default function HouseholdStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown:false}} initialRouteName="household-tabs">
      {/* Root — bottom tab navigator */}
      <Stack.Screen name="household-tabs"     component={BottomTabHousehold} />

      {/* Global overlays accessible from any tab */}
      <Stack.Screen name="post-request"       component={PostJobRequest} />
      <Stack.Screen name="request-tracker"    component={RequestTracker} />
      <Stack.Screen name="profile"            component={HouseholdProfile} />
      <Stack.Screen name="household-payments" component={HouseholdPaymentsScreen} />
      <Stack.Screen name="household-contracts" component={ContractDetailScreen} />
      <Stack.Screen name="contract-detail"    component={ContractDetailScreen} />
      <Stack.Screen name="create-contract"    component={CreateContractScreen} />
      <Stack.Screen name="household-rating"   component={HouseholdRatingScreen} />
      <Stack.Screen name="worker-rating"      component={WorkerRatingScreen} />
      <Stack.Screen name="feedback-history"   component={FeedbackHistoryScreen} />
      <Stack.Screen name="dispute"            component={DisputeScreen} />
      <Stack.Screen name="payment"            component={PaymentPage} />
      <Stack.Screen name="notification"       component={RequestTracker} />
    </Stack.Navigator>
  );
}
