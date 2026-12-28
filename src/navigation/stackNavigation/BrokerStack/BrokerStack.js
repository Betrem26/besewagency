/**
 * Broker Stack ΓÇö Root navigator for the Broker role
 * Wraps BottomTabBroker + global overlay screens
 */
import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import BottomTabBroker      from '../../tabNavigation/BottomTabBroker';
import BrokerRequestFeed    from '../../../screens/broker/BrokerRequestFeed';
import BrokerProfile        from '../../../screens/broker/BrokerProfile';
import CreateContractScreen from '../../../screens/agent/contracts/CreateContractScreen';
import ContractDetailScreen from '../../../screens/agent/contracts/ContractDetailScreen';
import TrustScoreDashboard  from '../../../screens/agent/trustScore/TrustScoreDashboard';
import WorkerVerification   from '../../../screens/agent/verification/WorkerVerification';
import ReferenceSystem      from '../../../screens/agent/references/ReferenceSystem';
import DisputeScreen        from '../../../screens/agent/disputes/DisputeScreen';
import SalaryTrackerScreen  from '../../../screens/agent/payments/SalaryTrackerScreen';
import AddCandidates        from '../../../screens/agent/candidates/addCandidates/AddCandidates';
import Candidates            from '../../../screens/agent/candidates/Candidates';
import Commisions            from '../../../screens/agent/commisions/Commisions';
import BrokerEditProfileScreen from '../../../screens/broker/BrokerEditProfileScreen';
import EscrowStatusScreen   from '../../../screens/broker/EscrowStatusScreen';
import ReportsAnalyticsScreen from '../../../screens/broker/ReportsAnalyticsScreen';
import BrokerReportsScreen  from '../../../screens/broker/BrokerReportsScreen';
import TransactionHistoryScreen from '../../../screens/broker/TransactionHistoryScreen';

const Stack = createNativeStackNavigator();

export default function BrokerStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown:false}} initialRouteName="broker-tabs">
      {/* Root ΓÇö bottom tab navigator */}
      <Stack.Screen name="broker-tabs"         component={BottomTabBroker}/>

      {/* Global overlays */}
      <Stack.Screen name="broker-requests"     component={BrokerRequestFeed}/>
      <Stack.Screen name="broker-profile"      component={BrokerProfile}/>
      <Stack.Screen name="broker-candidates"   component={Candidates}/>
      <Stack.Screen name="broker-commissions"  component={Commisions}/>
      <Stack.Screen name="broker-contracts"    component={ContractDetailScreen}/>
      <Stack.Screen name="profile"             component={BrokerProfile}/>
      <Stack.Screen name="edit-profile"        component={BrokerEditProfileScreen}/>
      <Stack.Screen name="notification"        component={BrokerRequestFeed}/>
      <Stack.Screen name="broker-add-candidate" component={AddCandidates}/>
      <Stack.Screen name="create-contract"     component={CreateContractScreen}/>
      <Stack.Screen name="contract-detail"     component={ContractDetailScreen}/>
      <Stack.Screen name="trust-score"         component={TrustScoreDashboard}/>
      <Stack.Screen name="worker-verification" component={WorkerVerification}/>
      <Stack.Screen name="health-verification" component={WorkerVerification}/>
      <Stack.Screen name="references"          component={ReferenceSystem}/>
      <Stack.Screen name="dispute"             component={DisputeScreen}/>
      <Stack.Screen name="salary-tracker"      component={SalaryTrackerScreen}/>
      <Stack.Screen name="escrow-status"       component={EscrowStatusScreen}/>
      <Stack.Screen name="reports-analytics"   component={ReportsAnalyticsScreen}/>
      <Stack.Screen name="broker-reports"      component={BrokerReportsScreen}/>
      <Stack.Screen name="transaction-history" component={TransactionHistoryScreen}/>
      {/* Household rating is a household task — not exposed to brokers */}
    </Stack.Navigator>
  );
}
