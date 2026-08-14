import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Commisions           from '../../../../screens/agent/commisions/Commisions';
import CommissionDetails    from '../../../../screens/agent/commisions/CommissionDetails';
import BrokerContractsList  from '../../../../screens/agent/contracts/BrokerContractsList';
import CreateContractScreen from '../../../../screens/agent/contracts/CreateContractScreen';
import ContractDetailScreen from '../../../../screens/agent/contracts/ContractDetailScreen';
import SalaryTrackerScreen  from '../../../../screens/agent/payments/SalaryTrackerScreen';
import DisputeScreen        from '../../../../screens/agent/disputes/DisputeScreen';

const Stack = createNativeStackNavigator();
export default function BrokerContractsStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown:false}}>
      {/* ── Initial screen: contracts list ── */}
      <Stack.Screen name="broker-contracts"   component={BrokerContractsList}/>
      {/* ── Contract detail (requires contractId param) ── */}
      <Stack.Screen name="contract-detail"    component={ContractDetailScreen}/>
      <Stack.Screen name="create-contract"    component={CreateContractScreen}/>
      {/* ── Commissions ── */}
      <Stack.Screen name="broker-comm-home"   component={Commisions}/>
      <Stack.Screen name="broker-commissions" component={Commisions}/>
      <Stack.Screen name="commission-screen"  component={Commisions}/>
      <Stack.Screen name="commission-details" component={CommissionDetails}/>
      {/* ── Other ── */}
      <Stack.Screen name="salary-tracker"     component={SalaryTrackerScreen}/>
      <Stack.Screen name="dispute"            component={DisputeScreen}/>
    </Stack.Navigator>
  );
}
