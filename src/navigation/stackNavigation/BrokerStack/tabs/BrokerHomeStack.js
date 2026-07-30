import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';

// Broker core screens
import BrokerDashboard       from '../../../../screens/broker/BrokerDashboard';
import BrokerRequestFeed     from '../../../../screens/broker/BrokerRequestFeed';
import BrokerProfile         from '../../../../screens/broker/BrokerProfile';

// Domestic worker management (broker side)
import HouseholdRequests      from '../../../../screens/agent/household/HouseholdRequests';
import MyWorkers              from '../../../../screens/agent/household/MyWorkers';
import AssignWorker           from '../../../../screens/agent/household/AssignWorker';
import RegisterDomesticWorker from '../../../../screens/agent/household/RegisterDomesticWorker';
import WorkerProfile         from '../../../../screens/agent/household/WorkerProfile';
import EditWorkerScreen      from '../../../../screens/agent/household/EditWorkerScreen';

// Incoming requests (teammate's screen — full proposal flow)
import IncomingJobRequests    from '../../../../screens/agent/requests/IncomingJobRequests';

// Worker roster
import Candidates    from '../../../../screens/agent/candidates/Candidates';
import AddCandidates from '../../../../screens/agent/candidates/addCandidates/AddCandidates';
import Commisions    from '../../../../screens/agent/commisions/Commisions';

// Verification, trust, feedback
import TrustScoreDashboard   from '../../../../screens/agent/trustScore/TrustScoreDashboard';
import WorkerVerification    from '../../../../screens/agent/verification/WorkerVerification';
import ReferenceSystem       from '../../../../screens/agent/references/ReferenceSystem';
import HouseholdRatingScreen from '../../../../screens/agent/feedback/HouseholdRatingScreen';
import WorkerRatingScreen    from '../../../../screens/agent/feedback/WorkerRatingScreen';
import FeedbackHistoryScreen from '../../../../screens/agent/feedback/FeedbackHistoryScreen';

// Contracts, salary, disputes, training
import CreateContractScreen  from '../../../../screens/agent/contracts/CreateContractScreen';
import ContractDetailScreen  from '../../../../screens/agent/contracts/ContractDetailScreen';
import SalaryTrackerScreen   from '../../../../screens/agent/payments/SalaryTrackerScreen';
import DisputeScreen         from '../../../../screens/agent/disputes/DisputeScreen';
import TrainingScreen        from '../../../../screens/agent/training/TrainingScreen';

const Stack = createNativeStackNavigator();

export default function BrokerHomeStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>

      {/* ── Main dashboard ── */}
      <Stack.Screen name="broker-home"       component={BrokerDashboard}/>
      <Stack.Screen name="broker-profile"    component={BrokerProfile}/>
      <Stack.Screen name="profile"           component={BrokerProfile}/>
      <Stack.Screen name="notification"      component={BrokerRequestFeed}/>

      {/* ── Household placement requests ── */}
      <Stack.Screen name="broker-requests"         component={BrokerRequestFeed}/>
      <Stack.Screen name="household-requests"      component={IncomingJobRequests}/>
      <Stack.Screen name="household-requests-broker" component={HouseholdRequests}/>

      {/* ── Domestic worker roster ── */}
      <Stack.Screen name="broker-candidates"       component={Candidates}/>
      <Stack.Screen name="broker-add-candidate"    component={AddCandidates}/>
      <Stack.Screen name="broker-commissions"      component={Commisions}/>

      {/* ── Your household marketplace screens ── */}
      <Stack.Screen name="my-domestic-workers"        component={MyWorkers}/>
      <Stack.Screen name="worker-profile"             component={WorkerProfile}/>
      <Stack.Screen name="edit-worker"               component={EditWorkerScreen}/>
      <Stack.Screen name="assign-worker"              component={AssignWorker}/>
      <Stack.Screen name="register-domestic-worker"   component={RegisterDomesticWorker}/>

      {/* ── Worker verification & trust ── */}
      <Stack.Screen name="trust-score"          component={TrustScoreDashboard}/>
      <Stack.Screen name="worker-verification"  component={WorkerVerification}/>
      <Stack.Screen name="health-verification"  component={WorkerVerification}/>
      <Stack.Screen name="references"           component={ReferenceSystem}/>

      {/* ── Feedback & ratings ── */}
      <Stack.Screen name="household-rating"     component={HouseholdRatingScreen}/>
      <Stack.Screen name="worker-rating"        component={WorkerRatingScreen}/>
      <Stack.Screen name="feedback-history"     component={FeedbackHistoryScreen}/>

      {/* ── Contracts, salary, disputes, training ── */}
      <Stack.Screen name="create-contract"      component={CreateContractScreen}/>
      <Stack.Screen name="contract-detail"      component={ContractDetailScreen}/>
      <Stack.Screen name="broker-contracts"     component={ContractDetailScreen}/>
      <Stack.Screen name="salary-tracker"       component={SalaryTrackerScreen}/>
      <Stack.Screen name="dispute"              component={DisputeScreen}/>
      <Stack.Screen name="training"             component={TrainingScreen}/>

    </Stack.Navigator>
  );
}
