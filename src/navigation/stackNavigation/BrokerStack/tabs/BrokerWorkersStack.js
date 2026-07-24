import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';

import MyWorkers from '../../../../screens/agent/household/MyWorkers';
import RegisterDomesticWorker from '../../../../screens/agent/household/RegisterDomesticWorker';
import WorkerProfile from '../../../../screens/agent/household/WorkerProfile';
import AssignWorker from '../../../../screens/agent/household/AssignWorker';
import HouseholdRequests from '../../../../screens/agent/household/HouseholdRequests';
import TrustScoreDashboard from '../../../../screens/agent/trustScore/TrustScoreDashboard';
import WorkerVerification from '../../../../screens/agent/verification/WorkerVerification';
import ReferenceSystem from '../../../../screens/agent/references/ReferenceSystem';
import TrainingScreen from '../../../../screens/agent/training/TrainingScreen';
import DisputeScreen from '../../../../screens/agent/disputes/DisputeScreen';

const Stack = createNativeStackNavigator();

export default function BrokerWorkersStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      <Stack.Screen name="my-domestic-workers" component={MyWorkers} />
      <Stack.Screen name="worker-profile" component={WorkerProfile} />
      <Stack.Screen name="register-domestic-worker" component={RegisterDomesticWorker} />
      <Stack.Screen name="assign-worker" component={AssignWorker} />
      <Stack.Screen name="household-requests-broker" component={HouseholdRequests} />
      <Stack.Screen name="trust-score" component={TrustScoreDashboard} />
      <Stack.Screen name="worker-verification" component={WorkerVerification} />
      <Stack.Screen name="references" component={ReferenceSystem} />
      <Stack.Screen name="training" component={TrainingScreen} />
      <Stack.Screen name="dispute" component={DisputeScreen} />
    </Stack.Navigator>
  );
}
