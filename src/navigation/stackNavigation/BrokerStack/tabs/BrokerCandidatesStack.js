/**
 * BrokerCandidatesStack — "My Workers" tab
 * Root screen is MyWorkers (domestic workers the broker registered).
 * NOT the job-agency Candidates screen.
 */
import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import BrokerCandidates      from '../../../../screens/broker/BrokerCandidates';
import BrokerAddCandidate    from '../../../../screens/broker/BrokerAddCandidate';
import TrustScoreDashboard   from '../../../../screens/agent/trustScore/TrustScoreDashboard';
import WorkerVerification    from '../../../../screens/agent/verification/WorkerVerification';
import ReferenceSystem       from '../../../../screens/agent/references/ReferenceSystem';
import TrainingScreen        from '../../../../screens/agent/training/TrainingScreen';
import FeedbackHistoryScreen from '../../../../screens/agent/feedback/FeedbackHistoryScreen';
import HouseholdRatingScreen from '../../../../screens/agent/feedback/HouseholdRatingScreen';
import WorkerRatingScreen    from '../../../../screens/agent/feedback/WorkerRatingScreen';
import DisputeScreen         from '../../../../screens/agent/disputes/DisputeScreen';

const Stack = createNativeStackNavigator();

export default function BrokerCandidatesStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      <Stack.Screen name="broker-cand-home"     component={BrokerCandidates} />
      <Stack.Screen name="broker-add-candidate" component={BrokerAddCandidate} />
      <Stack.Screen name="trust-score"          component={TrustScoreDashboard} />
      <Stack.Screen name="worker-verification"  component={WorkerVerification} />
      <Stack.Screen name="health-verification"  component={WorkerVerification} />
      <Stack.Screen name="references"           component={ReferenceSystem} />
      <Stack.Screen name="feedback-history"     component={FeedbackHistoryScreen} />
      <Stack.Screen name="household-rating"     component={HouseholdRatingScreen} />
      <Stack.Screen name="worker-rating"        component={WorkerRatingScreen} />
      <Stack.Screen name="training"             component={TrainingScreen} />
    </Stack.Navigator>
  );
}
