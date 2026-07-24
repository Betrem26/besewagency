/**
 * BrokerCandidatesStack — "My Workers" tab
 * Root screen is MyWorkers (domestic workers the broker registered).
 * NOT the job-agency Candidates screen.
 */
import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';

import MyWorkers              from '../../../../screens/agent/household/MyWorkers';
import WorkerProfile          from '../../../../screens/agent/household/WorkerProfile';
import RegisterDomesticWorker from '../../../../screens/agent/household/RegisterDomesticWorker';
import AssignWorker           from '../../../../screens/agent/household/AssignWorker';
import HouseholdRequests      from '../../../../screens/agent/household/HouseholdRequests';

import WorkerVerification    from '../../../../screens/agent/verification/WorkerVerification';
import TrustScoreDashboard   from '../../../../screens/agent/trustScore/TrustScoreDashboard';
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
      {/* Root — My Domestic Workers list */}
      <Stack.Screen name="broker-cand-home"         component={MyWorkers}/>

      {/* Worker hub — tap any worker card to open this */}
      <Stack.Screen name="worker-profile"           component={WorkerProfile}/>

      {/* Register a new domestic worker */}
      <Stack.Screen name="register-domestic-worker" component={RegisterDomesticWorker}/>

      {/* Assign a worker to a household request */}
      <Stack.Screen name="assign-worker"            component={AssignWorker}/>
      <Stack.Screen name="household-requests-broker" component={HouseholdRequests}/>

      {/* Verification & trust (reached from WorkerProfile) */}
      <Stack.Screen name="worker-verification"      component={WorkerVerification}/>
      <Stack.Screen name="health-verification"      component={WorkerVerification}/>
      <Stack.Screen name="trust-score"              component={TrustScoreDashboard}/>
      <Stack.Screen name="references"               component={ReferenceSystem}/>
      <Stack.Screen name="training"                 component={TrainingScreen}/>

      {/* Feedback */}
      <Stack.Screen name="feedback-history"         component={FeedbackHistoryScreen}/>
      <Stack.Screen name="household-rating"         component={HouseholdRatingScreen}/>
      <Stack.Screen name="worker-rating"            component={WorkerRatingScreen}/>

      {/* Dispute */}
      <Stack.Screen name="dispute"                  component={DisputeScreen}/>
    </Stack.Navigator>
  );
}
