/**
 * BrokerWorkersStack — "My Workers" tab
 *
 * Broker workflow for building a worker roster:
 *  Step 1: Register worker        → RegisterDomesticWorker
 *  Step 2: View worker profile    → WorkerProfile (hub for all worker actions)
 *  Step 3: Verify identity        → WorkerVerification (ID tab)
 *  Step 3: Verify health          → WorkerVerification (Health tab)
 *  Step 4: Add references         → ReferenceSystem (4 layers)
 *  Step 5: Complete training      → TrainingScreen
 *  Step 6: View trust score       → TrustScoreDashboard
 *  Step 7: Assign to household    → navigate to HH Requests tab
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
import SelectRequestForWorker from '../../../../screens/agent/household/SelectRequestForWorker';
import AssignWorker           from '../../../../screens/agent/household/AssignWorker';
import ProposalReview         from '../../../../screens/agent/household/ProposalReview';

const Stack = createNativeStackNavigator();

export default function BrokerWorkersStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>

      {/* ── Root: Broker's worker roster ── */}
      <Stack.Screen name="my-domestic-workers"      component={MyWorkers} />

      {/* ── Step 1: Register a new domestic worker ── */}
      <Stack.Screen name="register-domestic-worker" component={RegisterDomesticWorker} />

      {/* ── Step 2: Worker hub (profile + all actions) ── */}
      <Stack.Screen name="worker-profile"           component={WorkerProfile} />

      {/* ── Assign worker to a request ── */}
      <Stack.Screen name="assign-worker-from-roster" component={SelectRequestForWorker} />
      <Stack.Screen name="assign-worker"             component={AssignWorker} />
      <Stack.Screen name="proposal-review"           component={ProposalReview} />

      {/* ── Edit worker placement info ── */}
      <Stack.Screen name="edit-worker"              component={EditWorkerScreen} />

      {/* ── Step 3: ID & Health Verification (includes police clearance) ── */}
      <Stack.Screen name="worker-verification"      component={WorkerVerification} />
      <Stack.Screen name="health-verification"      component={WorkerVerification} />
      {/* background-check redirects to ID verification where police clearance now lives */}
      <Stack.Screen name="background-check"         component={WorkerVerification} />

      {/* ── Step 4: References (family, employer, community, peer) ── */}
      <Stack.Screen name="references"               component={ReferenceSystem} />

      {/* ── Step 5: Training & Certification ── */}
      <Stack.Screen name="training"                 component={TrainingScreen} />

      {/* ── Step 6: Trust Score Dashboard ── */}
      <Stack.Screen name="trust-score"              component={TrustScoreDashboard} />

      {/* ── Post-assignment: Feedback, Ratings, Dispute, Contract ── */}
      <Stack.Screen name="feedback-history"         component={FeedbackHistoryScreen} />
      {/* household-rating & worker-rating are household/worker tasks — not exposed here */}
      <Stack.Screen name="dispute"                  component={DisputeScreen} />
      <Stack.Screen name="contract-detail"          component={ContractDetailScreen} />
      <Stack.Screen name="create-contract"          component={CreateContractScreen} />

    </Stack.Navigator>
  );
}
