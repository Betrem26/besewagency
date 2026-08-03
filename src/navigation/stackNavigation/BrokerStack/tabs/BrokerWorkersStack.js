/**
 * BrokerWorkersStack ΓÇö "My Workers" tab
 *
 * Broker workflow for building a worker roster:
 *  Step 1: Register worker        ΓåÆ RegisterDomesticWorker
 *  Step 2: View worker profile    ΓåÆ WorkerProfile (hub for all worker actions)
 *  Step 3: Verify identity        ΓåÆ WorkerVerification (ID tab)
 *  Step 3: Verify health          ΓåÆ WorkerVerification (Health tab)
 *  Step 4: Add references         ΓåÆ ReferenceSystem (4 layers)
 *  Step 5: Complete training      ΓåÆ TrainingScreen
 *  Step 6: View trust score       ΓåÆ TrustScoreDashboard
 *  Step 7: Assign to household    ΓåÆ navigate to HH Requests tab
 */
import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';

import MyWorkers              from '../../../../screens/agent/household/MyWorkers';
import RegisterDomesticWorker from '../../../../screens/agent/household/RegisterDomesticWorker';
import WorkerProfile          from '../../../../screens/agent/household/WorkerProfile';
import EditWorkerScreen       from '../../../../screens/agent/household/EditWorkerScreen';
import WorkerVerification     from '../../../../screens/agent/verification/WorkerVerification';
import ReferenceSystem        from '../../../../screens/agent/references/ReferenceSystem';
import TrainingScreen         from '../../../../screens/agent/training/TrainingScreen';
import TrustScoreDashboard    from '../../../../screens/agent/trustScore/TrustScoreDashboard';
import FeedbackHistoryScreen  from '../../../../screens/agent/feedback/FeedbackHistoryScreen';
import DisputeScreen          from '../../../../screens/agent/disputes/DisputeScreen';
import ContractDetailScreen   from '../../../../screens/agent/contracts/ContractDetailScreen';
import CreateContractScreen   from '../../../../screens/agent/contracts/CreateContractScreen';

const Stack = createNativeStackNavigator();

export default function BrokerWorkersStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>

      {/* ΓöÇΓöÇ Root: Broker's worker roster ΓöÇΓöÇ */}
      <Stack.Screen name="my-domestic-workers"      component={MyWorkers} />

      {/* ΓöÇΓöÇ Step 1: Register a new domestic worker ΓöÇΓöÇ */}
      <Stack.Screen name="register-domestic-worker" component={RegisterDomesticWorker} />

      {/* ΓöÇΓöÇ Step 2: Worker hub (profile + all actions) ΓöÇΓöÇ */}
      <Stack.Screen name="worker-profile"           component={WorkerProfile} />

      {/* ΓöÇΓöÇ Edit worker placement info ΓöÇΓöÇ */}
      <Stack.Screen name="edit-worker"              component={EditWorkerScreen} />

      {/* ΓöÇΓöÇ Step 3: ID & Health Verification ΓöÇΓöÇ */}
      <Stack.Screen name="worker-verification"      component={WorkerVerification} />
      <Stack.Screen name="health-verification"      component={WorkerVerification} />

      {/* ΓöÇΓöÇ Step 4: References (family, employer, community, peer) ΓöÇΓöÇ */}
      <Stack.Screen name="references"               component={ReferenceSystem} />

      {/* ΓöÇΓöÇ Step 5: Training & Certification ΓöÇΓöÇ */}
      <Stack.Screen name="training"                 component={TrainingScreen} />

      {/* ΓöÇΓöÇ Step 6: Trust Score Dashboard ΓöÇΓöÇ */}
      <Stack.Screen name="trust-score"              component={TrustScoreDashboard} />

      {/* ΓöÇΓöÇ Post-assignment: Feedback, Ratings, Dispute, Contract ΓöÇΓöÇ */}
      <Stack.Screen name="feedback-history"         component={FeedbackHistoryScreen} />
      {/* household-rating & worker-rating are household/worker tasks ΓÇö not exposed here */}
      <Stack.Screen name="dispute"                  component={DisputeScreen} />
      <Stack.Screen name="contract-detail"          component={ContractDetailScreen} />
      <Stack.Screen name="create-contract"          component={CreateContractScreen} />

    </Stack.Navigator>
  );
}
