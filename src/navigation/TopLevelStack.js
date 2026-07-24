import React, {useContext} from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {AuthContext}          from '../Hooks/useContext/AuthContext';
import Wellcome               from '../screens/Wellcome/Wellcome';
import LogIn                  from '../screens/auth/LogIn';
import ForgotPassword         from '../screens/auth/ForgotPassword';
import BottomTabAgent         from './tabNavigation/BottomTabAgent';
import TermsAndConditions     from '../screens/Wellcome/TermsAndConditions';
import SignUp                 from '../screens/auth/SignUp';
import GoogleAuthScreen       from '../screens/auth/GoogleAuthScreen';
import Boarding               from '../screens/Wellcome/Boarding';
import AgentBoarding          from '../screens/Wellcome/AgentBoarding';
import ChooseSpeciality       from '../screens/Wellcome/ChooseSpeciality';
import HouseholdStack         from './stackNavigation/HouseholdStack/HouseholdStack';
import BrokerStack            from './stackNavigation/BrokerStack/BrokerStack';

const Stack = createNativeStackNavigator();

export default function TopLevelStack() {
  const {loggedIn, accountType, userInfo} = useContext(AuthContext);
  const role = accountType || userInfo?.appRole;
  const isLoggedIn = loggedIn === 'true';

  // key forces a full remount when auth flips — required for reliable logout
  return (
    <Stack.Navigator
      key={isLoggedIn ? `app-${role || 'agent'}` : 'auth'}
      screenOptions={{headerShown: false}}>
      {!isLoggedIn ? (
        <>
          <Stack.Screen name="welcome"          component={Wellcome} />
          <Stack.Screen name="login"            component={LogIn} />
          <Stack.Screen name="google-auth"      component={GoogleAuthScreen} />
          <Stack.Screen name="forgot-password"  component={ForgotPassword} />
          <Stack.Screen name="terms"            component={TermsAndConditions} />
          <Stack.Screen name="signup"           component={SignUp} />
          <Stack.Screen name="board"            component={Boarding} />
          <Stack.Screen name="agboard"          component={AgentBoarding} />
          <Stack.Screen name="choose"           component={ChooseSpeciality} />
        </>
      ) : (
        <>
          {(role === 'agent' || !role) && (
            <Stack.Screen name="agent" component={BottomTabAgent} />
          )}
          {role === 'broker' && (
            <Stack.Screen name="broker" component={BrokerStack} />
          )}
          {role === 'household' && (
            <Stack.Screen name="household" component={HouseholdStack} />
          )}
        </>
      )}
    </Stack.Navigator>
  );
}
