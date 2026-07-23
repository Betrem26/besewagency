import React, {useContext} from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {AuthContext}          from '../Hooks/useContext/AuthContext';
import Wellcome               from '../screens/Wellcome/Wellcome';
import LogIn                  from '../screens/auth/LogIn';
import ForgotPassword         from '../screens/auth/ForgotPassword';
import BottomTabAgent         from './tabNavigation/BottomTabAgent';
import TermsAndConditions     from '../screens/Wellcome/TermsAndConditions';
import SignUp                 from '../screens/auth/SignUp';
import Boarding               from '../screens/Wellcome/Boarding';
import AgentBoarding          from '../screens/Wellcome/AgentBoarding';
import ChooseSpeciality       from '../screens/Wellcome/ChooseSpeciality';
import HouseholdStack         from './stackNavigation/HouseholdStack/HouseholdStack';
import BrokerStack            from './stackNavigation/BrokerStack/BrokerStack';

const Stack = createNativeStackNavigator();

export default function TopLevelStack() {
  const {loggedIn, accountType} = useContext(AuthContext);
  const isLoggedIn = loggedIn === 'true';

  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      {!isLoggedIn ? (
        // ── Auth / Onboarding flow ──────────────────────────────────
        <>
          <Stack.Screen name="welcome"          component={Wellcome} />
          <Stack.Screen name="login"            component={LogIn} />
          <Stack.Screen name="forgot-password"  component={ForgotPassword} />
          <Stack.Screen name="terms"            component={TermsAndConditions} />
          <Stack.Screen name="signup"     component={SignUp} />
          <Stack.Screen name="board"      component={Boarding} />
          <Stack.Screen name="agboard"    component={AgentBoarding} />
          <Stack.Screen name="choose"     component={ChooseSpeciality} />
          {/* Post-signup direct navigation */}
          <Stack.Screen name="home-stack" component={BottomTabAgent} />
          <Stack.Screen name="household"  component={HouseholdStack} />
          <Stack.Screen name="broker"     component={BrokerStack} />
        </>
      ) : (
        // ── Logged-in: 3 roles only ─────────────────────────────────
        <>
          {(accountType === 'agent' || !accountType) && (
            <Stack.Screen name="agent"     component={BottomTabAgent} />
          )}
          {accountType === 'broker' && (
            <Stack.Screen name="broker"    component={BrokerStack} />
          )}
          {accountType === 'household' && (
            <Stack.Screen name="household" component={HouseholdStack} />
          )}
        </>
      )}
    </Stack.Navigator>
  );
}
