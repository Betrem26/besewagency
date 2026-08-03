/**
 * Household Stack — broker-mediated recruitment (no direct candidate browse)
 */
import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import BottomTabHousehold from '../../tabNavigation/BottomTabHousehold';

import PostJobRequest from '../../../screens/household/PostJobRequest';
import RequestTracker from '../../../screens/household/RequestTracker';
import RequestDetails from '../../../screens/household/RequestDetails';
import ProposalView from '../../../screens/household/ProposalView';
import HouseholdProfile from '../../../screens/household/HouseholdProfile';
import HouseholdPaymentsScreen from '../../../screens/household/HouseholdPaymentsScreen';
import ContractScreen from '../../../screens/household/ContractScreen';
import ActiveContractDetails from '../../../screens/household/ActiveContractDetails';
import ReportIssue from '../../../screens/household/ReportIssue';
import HouseholdRatingScreen from '../../../screens/agent/feedback/HouseholdRatingScreen';
import WorkerRatingScreen from '../../../screens/agent/feedback/WorkerRatingScreen';
import FeedbackHistoryScreen from '../../../screens/agent/feedback/FeedbackHistoryScreen';
import DisputeScreen from '../../../screens/agent/disputes/DisputeScreen';
import PaymentPage from '../../../screens/agent/home/PaymentPage';
import FindBrokerScreen from '../../../screens/household/FindBrokerScreen';

const Stack = createNativeStackNavigator();

export default function HouseholdStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}} initialRouteName="household-tabs">
      <Stack.Screen name="household-tabs" component={BottomTabHousehold} />

      <Stack.Screen name="post-request" component={PostJobRequest} />
      <Stack.Screen name="request-tracker" component={RequestTracker} />
      <Stack.Screen name="request-details" component={RequestDetails} />
      <Stack.Screen name="proposal-view" component={ProposalView} />
      <Stack.Screen name="profile" component={HouseholdProfile} />
      <Stack.Screen name="household-payments" component={HouseholdPaymentsScreen} />
      <Stack.Screen name="contract-screen" component={ContractScreen} />
      <Stack.Screen name="active-contract" component={ActiveContractDetails} />
      <Stack.Screen name="report-issue" component={ReportIssue} />
      <Stack.Screen name="household-rating" component={HouseholdRatingScreen} />
      <Stack.Screen name="worker-rating" component={WorkerRatingScreen} />
      <Stack.Screen name="feedback-history" component={FeedbackHistoryScreen} />
      <Stack.Screen name="dispute" component={DisputeScreen} />
      <Stack.Screen name="payment" component={PaymentPage} />
      <Stack.Screen name="notification" component={RequestTracker} />
      <Stack.Screen name="find-broker" component={FindBrokerScreen} />
    </Stack.Navigator>
  );
}
