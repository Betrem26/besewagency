import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import BrokerProfile        from '../../../../screens/broker/BrokerProfile';
import BrokerDashboard      from '../../../../screens/broker/BrokerDashboard';
import BrokerRequestFeed    from '../../../../screens/broker/BrokerRequestFeed';
import RequestDetailSheet   from '../../../../screens/broker/RequestDetailSheet';
import BrokerVerifyPhone    from '../../../../screens/broker/BrokerVerifyPhone';
import BrokerContractsList  from '../../../../screens/agent/contracts/BrokerContractsList';
import ContractDetailScreen from '../../../../screens/agent/contracts/ContractDetailScreen';
import CreateContractScreen from '../../../../screens/agent/contracts/CreateContractScreen';
import BrokerWallet         from '../../../../screens/broker/BrokerWallet';
import BrokerReportsScreen  from '../../../../screens/broker/BrokerReportsScreen';
import BrokerEditProfileScreen from '../../../../screens/broker/BrokerEditProfileScreen';
import TransactionHistoryScreen from '../../../../screens/broker/TransactionHistoryScreen';

const Stack = createNativeStackNavigator();
export default function BrokerAccountStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown:false}}>
      <Stack.Screen name="broker-acc-home"   component={BrokerProfile}/>
      <Stack.Screen name="verify-phone"      component={BrokerVerifyPhone}/>
      <Stack.Screen name="broker-home"       component={BrokerDashboard}/>
      <Stack.Screen name="broker-requests"   component={BrokerRequestFeed}/>
      {/* My Contracts reachable from profile quick actions */}
      <Stack.Screen name="broker-contracts"  component={BrokerContractsList}/>
      <Stack.Screen name="request-detail"    component={RequestDetailSheet}/>
      <Stack.Screen name="contract-detail"   component={ContractDetailScreen}/>
      <Stack.Screen name="create-contract"   component={CreateContractScreen}/>
      {/* Broker Wallet & Payout Management */}
      <Stack.Screen name="broker-wallet"     component={BrokerWallet}/>
      {/* Reports — linked from trust score card and profile */}
      <Stack.Screen name="broker-reports"    component={BrokerReportsScreen}/>
      {/* Edit profile */}
      <Stack.Screen name="edit-profile"      component={BrokerEditProfileScreen}/>
      {/* Transaction history */}
      <Stack.Screen name="transaction-history" component={TransactionHistoryScreen}/>
    </Stack.Navigator>
  );
}
