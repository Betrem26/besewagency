import React from 'react'
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Commisions from '../../../../screens/agent/commisions/Commisions';
import Report from '../../../../screens/agent/commisions/Report';
import CommissionDetails from '../../../../screens/agent/commisions/CommissionDetails';

const Stack = createNativeStackNavigator();
function CommisionsStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      <Stack.Screen name="commmision-screen" component={Commisions} />
      <Stack.Screen name="reporte" component={Report} />
      <Stack.Screen name="commission-details" component={CommissionDetails} />
    </Stack.Navigator>
  );
}

export default CommisionsStack