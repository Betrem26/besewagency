import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import BrokerRequestFeed          from '../../../../screens/broker/BrokerRequestFeed';
import RequestDetailSheet         from '../../../../screens/broker/RequestDetailSheet';
import CreateContractScreen       from '../../../../screens/agent/contracts/CreateContractScreen';
import ContractDetailScreen       from '../../../../screens/agent/contracts/ContractDetailScreen';
import RegisterDomesticWorker     from '../../../../screens/agent/household/RegisterDomesticWorker';
import WorkerProfile              from '../../../../screens/agent/household/WorkerProfile';
import AssignWorker               from '../../../../screens/agent/household/AssignWorker';
import ProposalReview             from '../../../../screens/agent/household/ProposalReview';
import TrustScoreDashboard        from '../../../../screens/agent/trustScore/TrustScoreDashboard';
import WorkerVerification         from '../../../../screens/agent/verification/WorkerVerification';
import DisputeScreen              from '../../../../screens/agent/disputes/DisputeScreen';

const Stack = createNativeStackNavigator();

export default function BrokerRequestsStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      {/* Requests feed */}
      <Stack.Screen name="broker-req-home"          component={BrokerRequestFeed}/>

      {/* ── NEW: Accept & Upload signed contract (replaces legacy proposal flow) ── */}
      <Stack.Screen name="request-detail"           component={RequestDetailSheet}/>

      {/* Contract management */}
      <Stack.Screen name="create-contract"          component={CreateContractScreen}/>
      <Stack.Screen name="contract-detail"          component={ContractDetailScreen}/>

      {/* Worker management reachable from requests */}
      <Stack.Screen name="register-domestic-worker" component={RegisterDomesticWorker}/>
      <Stack.Screen name="worker-profile"           component={WorkerProfile}/>
      <Stack.Screen name="assign-worker"            component={AssignWorker}/>
      <Stack.Screen name="proposal-review"          component={ProposalReview}/>
      <Stack.Screen name="trust-score"              component={TrustScoreDashboard}/>
      <Stack.Screen name="worker-verification"      component={WorkerVerification}/>
      <Stack.Screen name="dispute"                  component={DisputeScreen}/>
    </Stack.Navigator>
  );
}
