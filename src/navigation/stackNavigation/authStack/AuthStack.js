import React from 'react'
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import HomeScreen from '../../../screens/agent/home/HomeScreen';
import SignUp from '../../../screens/auth/SignUp';
import Boarding from '../../../screens/Wellcome/Boarding';
import AgentBoarding from '../../../screens/Wellcome/AgentBoarding';
import ChooseSpeciality from '../../../screens/Wellcome/ChooseSpeciality';
const Stack = createNativeStackNavigator();

function LoginStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      <Stack.Screen name="home-screen" component={HomeScreen} />
      
      {/* <Stack.Screen name="signup" component={SignUp} />
      <Stack.Screen name="board" component={Boarding} />
      <Stack.Screen name="agboard" component={AgentBoarding} />
      <Stack.Screen name="choose" component={ChooseSpeciality} /> */}
    </Stack.Navigator>
  );
}

export default LoginStack