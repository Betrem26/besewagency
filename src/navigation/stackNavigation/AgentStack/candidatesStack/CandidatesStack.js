import React from 'react'
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Candidates from '../../../../screens/agent/candidates/Candidates';
import TransferJob from '../../../../screens/agent/candidates/transferJob/TransferJob';
import PostCandidates from '../../../../screens/agent/candidates/PostCandidates/PostCandidates';
import AddCandidates from '../../../../screens/agent/candidates/addCandidates/AddCandidates';
import TransferAgency from '../../../../screens/agent/candidates/transferAgency/TransferAgency';
import EditCandidate from '../../../../screens/agent/candidates/editCandidate/EditCandidate';
import FeedBack from '../../../../screens/agent/candidates/FeedBack';
import TrustScoreDashboard from '../../../../screens/agent/trustScore/TrustScoreDashboard';
import WorkerVerification from '../../../../screens/agent/verification/WorkerVerification';
import ReferenceSystem from '../../../../screens/agent/references/ReferenceSystem';
import HouseholdRatingScreen from '../../../../screens/agent/feedback/HouseholdRatingScreen';
import WorkerRatingScreen from '../../../../screens/agent/feedback/WorkerRatingScreen';
import FeedbackHistoryScreen from '../../../../screens/agent/feedback/FeedbackHistoryScreen';
import CreateContractScreen from '../../../../screens/agent/contracts/CreateContractScreen';
import ContractDetailScreen from '../../../../screens/agent/contracts/ContractDetailScreen';
import DisputeScreen from '../../../../screens/agent/disputes/DisputeScreen';

const Stack = createNativeStackNavigator();
function CandidatesStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      <Stack.Screen name="candidates-screen" component={Candidates} />
      <Stack.Screen name="edit-candidate" component={EditCandidate} />
      <Stack.Screen name="transfer-job" component={TransferJob} />
      <Stack.Screen name="post-candidates" component={PostCandidates} />
      <Stack.Screen name="add-candidate" component={AddCandidates} />
      <Stack.Screen name="transfer-agency" component={TransferAgency} />
      <Stack.Screen name="feedback-candidate" component={FeedBack} />
      <Stack.Screen name="trust-score" component={TrustScoreDashboard} />
      <Stack.Screen name="worker-verification" component={WorkerVerification} />
      <Stack.Screen name="health-verification" component={WorkerVerification} />
      <Stack.Screen name="references" component={ReferenceSystem} />
      <Stack.Screen name="household-rating" component={HouseholdRatingScreen} />
      <Stack.Screen name="worker-rating" component={WorkerRatingScreen} />
      <Stack.Screen name="feedback-history" component={FeedbackHistoryScreen} />
      <Stack.Screen name="create-contract"  component={CreateContractScreen} />
      <Stack.Screen name="contract-detail"  component={ContractDetailScreen} />
      <Stack.Screen name="dispute"          component={DisputeScreen} />
    </Stack.Navigator>
  );
}

export default CandidatesStack