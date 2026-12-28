import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Commisions           from '../../../../screens/agent/commisions/Commisions';
import CommissionDetails    from '../../../../screens/agent/commisions/CommissionDetails';
import BrokerContractsList  from '../../../../screens/agent/contracts/BrokerContractsList';
import CreateContractScreen from '../../../../screens/agent/contracts/CreateContractScreen';
import ContractDetailScreen from '../../../../screens/agent/contracts/ContractDetailScreen';
import SalaryTrackerScreen  from '../../../../screens/agent/payments/SalaryTrackerScreen';
import DisputeScreen        from '../../../../screens/agent/disputes/DisputeScreen';
import BrokerWallet         from '../../../../screens/broker/BrokerWallet';
import TransactionHistoryScreen from '../../../../screens/broker/TransactionHistoryScreen';

const Stack = createNativeStackNavigator();
export default function BrokerContractsStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown:false}}>
      {/* ── Initial screen: Commissions (tab is labelled "Commission") ── */}
      <Stack.Screen name="broker-comm-home"   component={Commisions}/>
      <Stack.Screen name="broker-commissions" component={Commisions}/>
      <Stack.Screen name="commission-screen"  component={Commisions}/>
      <Stack.Screen name="commission-details" component={CommissionDetails}/>
      {/* ── Wallet — navigated to from Commissions screen ── */}
      <Stack.Screen name="broker-wallet"      component={BrokerWallet}/>
      {/* ── Contracts (navigated to from Commissions screen) ── */}
      <Stack.Screen name="broker-contracts"   component={BrokerContractsList}/>
      <Stack.Screen name="contract-detail"    component={ContractDetailScreen}/>
      <Stack.Screen name="create-contract"    component={CreateContractScreen}/>
      {/* ── Other ── */}
      <Stack.Screen name="salary-tracker"       component={SalaryTrackerScreen}/>
      <Stack.Screen name="dispute"             component={DisputeScreen}/>
      <Stack.Screen name="transaction-history" component={TransactionHistoryScreen}/>
    </Stack.Navigator>
  );
}
