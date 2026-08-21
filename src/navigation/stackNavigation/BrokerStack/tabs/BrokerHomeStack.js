import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';

// Broker core screens
import BrokerDashboard         from '../../../../screens/broker/BrokerDashboard';
import EnhancedHomeScreen      from '../../../../screens/EnhancedHomeScreen';
import BrokerRequestFeed       from '../../../../screens/broker/BrokerRequestFeed';
import RequestDetailSheet      from '../../../../screens/broker/RequestDetailSheet';
import BrokerProfile           from '../../../../screens/broker/BrokerProfile';
import ReportsAnalyticsScreen  from '../../../../screens/broker/ReportsAnalyticsScreen';
import BrokerReportsScreen     from '../../../../screens/broker/BrokerReportsScreen';
import EscrowStatusScreen      from '../../../../screens/broker/EscrowStatusScreen';

// Domestic worker management (broker side)
import MyWorkers              from '../../../../screens/agent/household/MyWorkers';
import AssignWorker           from '../../../../screens/agent/household/AssignWorker';
import ProposalReview         from '../../../../screens/agent/household/ProposalReview';
import RegisterDomesticWorker from '../../../../screens/agent/household/RegisterDomesticWorker';
import WorkerProfile         from '../../../../screens/agent/household/WorkerProfile';
import EditWorkerScreen      from '../../../../screens/agent/household/EditWorkerScreen';

// Incoming requests ΓÇö broker sees these from BrokerRequestFeed

// Worker roster
import Candidates    from '../../../../screens/agent/candidates/Candidates';
import AddCandidates from '../../../../screens/agent/candidates/addCandidates/AddCandidates';
import Commisions    from '../../../../screens/agent/commisions/Commisions';

// Verification, trust, feedback
import TrustScoreDashboard   from '../../../../screens/agent/trustScore/TrustScoreDashboard';
import WorkerVerification    from '../../../../screens/agent/verification/WorkerVerification';
import ReferenceSystem       from '../../../../screens/agent/references/ReferenceSystem';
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

      {/* ΓöÇΓöÇ Main dashboard ΓöÇΓöÇ */}
      <Stack.Screen name="broker-home"       component={EnhancedHomeScreen}/>
      <Stack.Screen name="broker-dashboard"  component={BrokerDashboard}/>
      <Stack.Screen name="broker-profile"    component={BrokerProfile}/>
      <Stack.Screen name="profile"           component={BrokerProfile}/>
      <Stack.Screen name="notification"      component={BrokerRequestFeed}/>

      {/* ── Household placement requests ── */}
      <Stack.Screen name="broker-requests"           component={BrokerRequestFeed}/>
      <Stack.Screen name="broker-req-home"           component={BrokerRequestFeed}/>
      <Stack.Screen name="household-requests-broker" component={BrokerRequestFeed}/>
      <Stack.Screen name="HouseholdRequests"         component={BrokerRequestFeed}/>
      <Stack.Screen name="RequestDetails"            component={BrokerRequestFeed}/>
      {/* NEW: Accept & Upload signed contract flow */}
      <Stack.Screen name="request-detail"            component={RequestDetailSheet}/>
      <Stack.Screen name="SelectCandidate"           component={AddCandidates}/>

      {/* ΓöÇΓöÇ Navigation screens for enhanced home ΓöÇΓöÇ */}
      <Stack.Screen name="Candidates"              component={Candidates}/>
      <Stack.Screen name="Placements"              component={MyWorkers}/>
      <Stack.Screen name="Requests"                component={BrokerRequestFeed}/>
      <Stack.Screen name="Earnings"                component={Commisions}/>
      <Stack.Screen name="RegisterCandidate"       component={AddCandidates}/>
      <Stack.Screen name="PostJob"                 component={BrokerRequestFeed}/>
      <Stack.Screen name="SearchCandidates"        component={Candidates}/>
      <Stack.Screen name="Reports"                 component={ReportsAnalyticsScreen}/>
      <Stack.Screen name="reports-analytics"       component={ReportsAnalyticsScreen}/>
      <Stack.Screen name="broker-reports"          component={BrokerReportsScreen}/>
      <Stack.Screen name="escrow-status"           component={EscrowStatusScreen}/>

      {/* ΓöÇΓöÇ Domestic worker roster ΓöÇΓöÇ */}
      <Stack.Screen name="broker-candidates"       component={Candidates}/>
      <Stack.Screen name="broker-add-candidate"    component={AddCandidates}/>
      <Stack.Screen name="broker-commissions"      component={Commisions}/>

      {/* ΓöÇΓöÇ Your household marketplace screens ΓöÇΓöÇ */}
      <Stack.Screen name="my-domestic-workers"        component={MyWorkers}/>
      <Stack.Screen name="worker-profile"             component={WorkerProfile}/>
      <Stack.Screen name="edit-worker"               component={EditWorkerScreen}/>
      <Stack.Screen name="assign-worker"              component={AssignWorker}/>
      <Stack.Screen name="proposal-review"            component={ProposalReview}/>
      <Stack.Screen name="register-domestic-worker"   component={RegisterDomesticWorker}/>

      {/* ΓöÇΓöÇ Worker verification & trust ΓöÇΓöÇ */}
      <Stack.Screen name="trust-score"          component={TrustScoreDashboard}/>
      <Stack.Screen name="worker-verification"  component={WorkerVerification}/>
      <Stack.Screen name="health-verification"  component={WorkerVerification}/>
      <Stack.Screen name="references"           component={ReferenceSystem}/>

      {/* ΓöÇΓöÇ Feedback & ratings (handled in HouseholdStack / AgentStack) ΓöÇΓöÇ */}
      <Stack.Screen name="feedback-history"     component={FeedbackHistoryScreen}/>

      {/* ΓöÇΓöÇ Contracts, salary, disputes, training ΓöÇΓöÇ */}
      <Stack.Screen name="create-contract"      component={CreateContractScreen}/>
      <Stack.Screen name="contract-detail"      component={ContractDetailScreen}/>
      <Stack.Screen name="broker-contracts"     component={ContractDetailScreen}/>
      <Stack.Screen name="salary-tracker"       component={SalaryTrackerScreen}/>
      <Stack.Screen name="dispute"              component={DisputeScreen}/>
      <Stack.Screen name="training"             component={TrainingScreen}/>

    </Stack.Navigator>
  );
}
