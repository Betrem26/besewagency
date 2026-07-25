import React, {useContext, useMemo} from 'react';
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

/** Map any stored role string → navigator branch */
function resolveNavRole(accountType) {
  if (
    accountType === 'household' ||
    accountType === 'user' ||
    accountType === 4 ||
    accountType === '4'
  ) {
    return 'household';
  }
  if (
    accountType === 'broker' ||
    accountType === 'employee' ||
    accountType === 2 ||
    accountType === '2' ||
    accountType === 3 ||
    accountType === '3'
  ) {
    return 'broker';
  }
  // agency / agent / missing → agent (never leave navigator empty)
  return 'agent';
}

export default function TopLevelStack() {
  const {loggedIn, accountType, userInfo} = useContext(AuthContext);
  const role = accountType || userInfo?.appRole;
  const isLoggedIn = loggedIn === 'true';
  const navRole = useMemo(() => resolveNavRole(accountType), [accountType]);

  // key forces a full remount when auth flips — required for reliable logout
  return (
    <Stack.Navigator
      key={isLoggedIn ? `app-${navRole}` : 'auth'}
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
      ) : navRole === 'household' ? (
        <Stack.Screen name="household" component={HouseholdStack} />
      ) : navRole === 'broker' ? (
        <Stack.Screen name="broker" component={BrokerStack} />
      ) : (
        <Stack.Screen name="agent" component={BottomTabAgent} />
      )}
    </Stack.Navigator>
  );
}
