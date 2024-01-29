import React from 'react'



import AccountType from '../../../screens/Wellcome/AccountType';
import Wellcome from '../../../screens/Wellcome/Wellcome';
import TermsAndConditions from '../../../screens/Wellcome/TermsAndConditions';
import SignUp from '../../../screens/auth/SignUp';
import Boarding from '../../../screens/Wellcome/Boarding';
import AgentBoarding from '../../../screens/Wellcome/AgentBoarding';
import ChooseSpeciality from '../../../screens/Wellcome/ChooseSpeciality';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import LogIn from '../../../screens/auth/LogIn';
import Home from '../../../screens/agent/home/Home';
import HomeStack from '../AgentStack/HomeStack/HomeStack';
import BottomTabAgent from '../../tabNavigation/BottomTabAgent';

const Stack = createNativeStackNavigator();

function WellcomeStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      {/* <Stack.Screen name="AccountType" component={AccountType} /> */}
      <Stack.Screen name="Wellcome" component={Wellcome} />
      <Stack.Screen name="login" component={LogIn} />

      <Stack.Screen name="terms" component={TermsAndConditions} />
      <Stack.Screen name="signup" component={SignUp} />
      <Stack.Screen name="board" component={Boarding} />

      <Stack.Screen name="agboard" component={AgentBoarding} />
      <Stack.Screen name="choose" component={ChooseSpeciality} />
      <Stack.Screen name="home-stack" component={BottomTabAgent} />
    </Stack.Navigator>
  );
}

export default WellcomeStack