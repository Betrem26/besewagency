import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import BrokerDashboard   from '../../../../screens/broker/BrokerDashboard';
import BrokerRequestFeed from '../../../../screens/broker/BrokerRequestFeed';
import BrokerProfile     from '../../../../screens/broker/BrokerProfile';
import CreateContractScreen from '../../../../screens/agent/contracts/CreateContractScreen';
import ContractDetailScreen from '../../../../screens/agent/contracts/ContractDetailScreen';
import TrustScoreDashboard  from '../../../../screens/agent/trustScore/TrustScoreDashboard';
import WorkerVerification   from '../../../../screens/agent/verification/WorkerVerification';
import ReferenceSystem      from '../../../../screens/agent/references/ReferenceSystem';
import HouseholdRatingScreen from '../../../../screens/agent/feedback/HouseholdRatingScreen';
import WorkerRatingScreen   from '../../../../screens/agent/feedback/WorkerRatingScreen';
import FeedbackHistoryScreen from '../../../../screens/agent/feedback/FeedbackHistoryScreen';
import SalaryTrackerScreen  from '../../../../screens/agent/payments/SalaryTrackerScreen';
import DisputeScreen        from '../../../../screens/agent/disputes/DisputeScreen';
import TrainingScreen       from '../../../../screens/agent/training/TrainingScreen';
import IncomingJobRequests  from '../../../../screens/agent/requests/IncomingJobRequests';
import AddCandidates        from '../../../../screens/agent/candidates/addCandidates/AddCandidates';
import Candidates           from '../../../../screens/agent/candidates/Candidates';
import Commisions           from '../../../../screens/agent/commisions/Commisions';

const Stack = createNativeStackNavigator();
export default function BrokerHomeStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown:false}}>
      <Stack.Screen name="broker-home"          component={BrokerDashboard}/>
      <Stack.Screen name="broker-requests"      component={BrokerRequestFeed}/>
      <Stack.Screen name="household-requests"   component={IncomingJobRequests}/>
      <Stack.Screen name="broker-candidates"    component={Candidates}/>
      <Stack.Screen name="broker-commissions"   component={Commisions}/>
      <Stack.Screen name="broker-profile"       component={BrokerProfile}/>
      <Stack.Screen name="notification"         component={BrokerRequestFeed}/>
      <Stack.Screen name="profile"              component={BrokerProfile}/>
      <Stack.Screen name="create-contract"      component={CreateContractScreen}/>
      <Stack.Screen name="contract-detail"      component={ContractDetailScreen}/>
      <Stack.Screen name="trust-score"          component={TrustScoreDashboard}/>
      <Stack.Screen name="worker-verification"  component={WorkerVerification}/>
      <Stack.Screen name="health-verification"  component={WorkerVerification}/>
      <Stack.Screen name="references"           component={ReferenceSystem}/>
      <Stack.Screen name="household-rating"     component={HouseholdRatingScreen}/>
      <Stack.Screen name="worker-rating"        component={WorkerRatingScreen}/>
      <Stack.Screen name="feedback-history"     component={FeedbackHistoryScreen}/>
      <Stack.Screen name="salary-tracker"       component={SalaryTrackerScreen}/>
      <Stack.Screen name="dispute"              component={DisputeScreen}/>
      <Stack.Screen name="training"             component={TrainingScreen}/>
      <Stack.Screen name="broker-add-candidate" component={AddCandidates}/>
    </Stack.Navigator>
  );
}
