import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import RequestTracker from '../../../../screens/household/RequestTracker';
import RequestDetails from '../../../../screens/household/RequestDetails';
import ProposalView from '../../../../screens/household/ProposalView';
import PostJobRequest from '../../../../screens/household/PostJobRequest';
import ReportIssue from '../../../../screens/household/ReportIssue';
import ContractScreen from '../../../../screens/household/ContractScreen';
import ActiveContractDetails from '../../../../screens/household/ActiveContractDetails';
import DisputeScreen from '../../../../screens/agent/disputes/DisputeScreen';

const Stack = createNativeStackNavigator();
export default function RequestsStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      <Stack.Screen name="requests-home" component={RequestTracker} />
      <Stack.Screen name="request-details" component={RequestDetails} />
      <Stack.Screen name="proposal-view" component={ProposalView} />
      <Stack.Screen name="post-request" component={PostJobRequest} />
      <Stack.Screen name="contract-screen" component={ContractScreen} />
      <Stack.Screen name="active-contract" component={ActiveContractDetails} />
      <Stack.Screen name="report-issue" component={ReportIssue} />
      <Stack.Screen name="dispute" component={DisputeScreen} />
    </Stack.Navigator>
  );
}
