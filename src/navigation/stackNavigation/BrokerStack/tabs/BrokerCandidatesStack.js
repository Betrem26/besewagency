import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Candidates            from '../../../../screens/agent/candidates/Candidates';
import AddCandidates         from '../../../../screens/agent/candidates/addCandidates/AddCandidates';
import EditCandidate         from '../../../../screens/agent/candidates/editCandidate/EditCandidate';
import TrustScoreDashboard   from '../../../../screens/agent/trustScore/TrustScoreDashboard';
import WorkerVerification    from '../../../../screens/agent/verification/WorkerVerification';
import ReferenceSystem       from '../../../../screens/agent/references/ReferenceSystem';
import FeedbackHistoryScreen from '../../../../screens/agent/feedback/FeedbackHistoryScreen';
import HouseholdRatingScreen from '../../../../screens/agent/feedback/HouseholdRatingScreen';
import WorkerRatingScreen    from '../../../../screens/agent/feedback/WorkerRatingScreen';
import TrainingScreen        from '../../../../screens/agent/training/TrainingScreen';

const Stack = createNativeStackNavigator();
export default function BrokerCandidatesStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown:false}}>
<<<<<<< HEAD
      <Stack.Screen name="broker-cand-home"    component={Candidates}/>
      <Stack.Screen name="broker-candidates"   component={Candidates}/>
=======
      <Stack.Screen name="broker-cand-home"     component={Candidates}/>
>>>>>>> origin/broker-role-and-party-wire
      <Stack.Screen name="broker-add-candidate" component={AddCandidates}/>
      <Stack.Screen name="edit-candidate"       component={EditCandidate}/>
      <Stack.Screen name="trust-score"          component={TrustScoreDashboard}/>
      <Stack.Screen name="worker-verification"  component={WorkerVerification}/>
      <Stack.Screen name="health-verification"  component={WorkerVerification}/>
      <Stack.Screen name="references"           component={ReferenceSystem}/>
      <Stack.Screen name="feedback-history"     component={FeedbackHistoryScreen}/>
      <Stack.Screen name="household-rating"     component={HouseholdRatingScreen}/>
      <Stack.Screen name="worker-rating"        component={WorkerRatingScreen}/>
      <Stack.Screen name="training"             component={TrainingScreen}/>
    </Stack.Navigator>
  );
}
