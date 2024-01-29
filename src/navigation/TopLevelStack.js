
import React, { useContext } from 'react';
import { Text, View } from 'react-native';
// import {createStackNavigator} from '@react-navigation/stack';
// const Stack = createStackNavigator();
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import LoginStack from './stackNavigation/authStack/AuthStack';

import WellcomeStack from './stackNavigation/welcomeScreens/WellcomeStack';

import { AuthContext } from '../Hooks/useContext/AuthContext';

import LogIn from '../screens/auth/LogIn';

import Notification from '../screens/agent/home/NotificationDetails';
import Profile from '../screens/agent/account/Profile';
import JobDetails from '../screens/agent/jobs/JobDetails';
import Home from '../screens/agent/home/Home';
import HomeStack from './stackNavigation/AgentStack/HomeStack/HomeStack';
import BottomTab from './tabNavigation/BottomTabAgent';

import Wellcome from '../screens/Wellcome/Wellcome';
import BottomTabAgent from './tabNavigation/BottomTabAgent';
import BottomTabEmployee from './tabNavigation/BottomTabEmployee';
import TermsAndConditions from '../screens/Wellcome/TermsAndConditions';
import SignUp from '../screens/auth/SignUp';
import Boarding from '../screens/Wellcome/Boarding';
import AgentBoarding from '../screens/Wellcome/AgentBoarding';
import ChooseSpeciality from '../screens/Wellcome/ChooseSpeciality';

const Stack = createNativeStackNavigator();

function TopLevelStack() {
  const {wellcomeShown,userId,loggedIn, accountType} = useContext(AuthContext);
console.log(wellcomeShown)
console.log(loggedIn)

  console.log({'accountType': accountType});
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      {loggedIn!='true' || wellcomeShown!='true' ?(
        <>
          {/* <Stack.Screen name="Wellcome" component={Wellcome} />
          <Stack.Screen name="login" component={LogIn} /> */}
          <Stack.Screen name="home-stack" component={BottomTabAgent} />
          <Stack.Screen name="employee" component={BottomTabEmployee} />
          <Stack.Screen name="terms" component={TermsAndConditions} />
          <Stack.Screen name="signup" component={SignUp} />
          <Stack.Screen name="board" component={Boarding} />
          <Stack.Screen name="agboard" component={AgentBoarding} />
      <Stack.Screen name="choose" component={ChooseSpeciality} /> 
      <Stack.Screen name="home-screen" component={BottomTabAgent} />
      {/* {accountType && accountType == 'agent' ? (
            <Stack.Screen name="agent" component={BottomTabAgent} />
          ) : null}

          {accountType && accountType == 'employee' ? (
            <Stack.Screen name="employee" component={BottomTabEmployee} />
          ) : null} */}

        </>
      ) : (
        // <Stack.Screen name="wellcome" component={WellcomeStack} />
        <>
          {accountType && accountType == 'agent' ? (
            <Stack.Screen name="agent" component={BottomTabAgent} />
          ) : null}

          {accountType && accountType == 'employee' ? (
            <Stack.Screen name="employee" component={BottomTabEmployee} />
          ) : null}
          {/* <Stack.Screen name="Wellcome" component={Wellcome} /> */}

          {/* <Stack.Screen name="home-screen" component={HomeStack} /> */}
          {/* <Stack.Screen name="login" component={LogIn} />
          <Stack.Screen name="notification" component={Notification} />
          <Stack.Screen name="user-package" component={Profile} />
          <Stack.Screen name="jobdetail" component={JobDetails} /> */}
        </>
      )}
    </Stack.Navigator>
  );
}

export default TopLevelStack;
