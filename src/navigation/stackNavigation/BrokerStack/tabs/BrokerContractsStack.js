import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Commisions           from '../../../../screens/agent/commisions/Commisions';
import CommissionDetails    from '../../../../screens/agent/commisions/CommissionDetails';
import CreateContractScreen from '../../../../screens/agent/contracts/CreateContractScreen';
import ContractDetailScreen from '../../../../screens/agent/contracts/ContractDetailScreen';
import SalaryTrackerScreen  from '../../../../screens/agent/payments/SalaryTrackerScreen';
import DisputeScreen        from '../../../../screens/agent/disputes/DisputeScreen';

const Stack = createNativeStackNavigator();
export default function BrokerContractsStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown:false}}>
      <Stack.Screen name="broker-comm-home"  component={Commisions}/>
      <Stack.Screen name="broker-commissions" component={Commisions}/>
      <Stack.Screen name="commission-screen"  component={Commisions}/>
      <Stack.Screen name="commission-details" component={CommissionDetails}/>
      <Stack.Screen name="broker-contracts"  component={ContractDetailScreen}/>
      <Stack.Screen name="create-contract"   component={CreateContractScreen}/>
      <Stack.Screen name="contract-detail"   component={ContractDetailScreen}/>
      <Stack.Screen name="salary-tracker"    component={SalaryTrackerScreen}/>
      <Stack.Screen name="dispute"           component={DisputeScreen}/>
    </Stack.Navigator>
  );
}
