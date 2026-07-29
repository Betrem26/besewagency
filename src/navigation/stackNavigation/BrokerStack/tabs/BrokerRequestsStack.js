import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import BrokerRequestFeed    from '../../../../screens/broker/BrokerRequestFeed';
import CreateContractScreen from '../../../../screens/agent/contracts/CreateContractScreen';
import ContractDetailScreen from '../../../../screens/agent/contracts/ContractDetailScreen';
import BrokerAddCandidate   from '../../../../screens/broker/BrokerAddCandidate';

const Stack = createNativeStackNavigator();
export default function BrokerRequestsStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      <Stack.Screen name="broker-req-home"      component={BrokerRequestFeed} />
      <Stack.Screen name="broker-add-candidate" component={BrokerAddCandidate} />
      <Stack.Screen name="create-contract"      component={CreateContractScreen} />
      <Stack.Screen name="contract-detail"      component={ContractDetailScreen} />
    </Stack.Navigator>
  );
}
