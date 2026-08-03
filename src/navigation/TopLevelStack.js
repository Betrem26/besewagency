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
import BrokerStack            from './stackNavigation/BrokerStack/BrokerStack';

const Stack = createNativeStackNavigator();

/**
 * Map stored role → navigator branch.
 * Only broker and agent are valid in this app.
 * Household accounts are blocked at login — they never reach here.
 */
function resolveNavRole(accountType) {
  if (accountType === 'broker' || accountType === 2 || accountType === '2') return 'broker';
  if (accountType === 'agent'  || accountType === 1 || accountType === '1' ||
      accountType === 'agency' || accountType === 3 || accountType === '3') return 'agent';
  return 'broker'; // safe default — login already validated the role
}

export default function TopLevelStack() {
  const {loggedIn, accountType, userInfo} = useContext(AuthContext);
  const role = accountType || userInfo?.appRole;
  const isLoggedIn = loggedIn === 'true';
  const navRole = useMemo(() => resolveNavRole(role), [role]);

  return (
    <Stack.Navigator
      key={isLoggedIn ? `app-${navRole}` : 'auth'}
      screenOptions={{headerShown: false}}>
      {!isLoggedIn ? (
        <>
          <Stack.Screen name="welcome"         component={Wellcome} />
          <Stack.Screen name="login"           component={LogIn} />
          <Stack.Screen name="google-auth"     component={GoogleAuthScreen} />
          <Stack.Screen name="forgot-password" component={ForgotPassword} />
          <Stack.Screen name="terms"           component={TermsAndConditions} />
          <Stack.Screen name="signup"          component={SignUp} />
          <Stack.Screen name="board"           component={Boarding} />
          <Stack.Screen name="agboard"         component={AgentBoarding} />
          <Stack.Screen name="choose"          component={ChooseSpeciality} />
        </>
      ) : navRole === 'broker' ? (
        <Stack.Screen name="broker" component={BrokerStack} />
      ) : (
        <Stack.Screen name="agent"  component={BottomTabAgent} />
      )}
    </Stack.Navigator>
  );
}
