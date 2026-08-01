import React, {useContext, useMemo} from 'react';
import {View, Text, TouchableOpacity, StyleSheet, Linking} from 'react-native';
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
import {color}                from '../styles/Styles';
import {scale}                from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

// Household users are directed to the web platform
function HouseholdWebScreen() {
  const {logout} = useContext(AuthContext);
  return (
    <View style={hw.root}>
      <MaterialCommunityIcons name="web" size={64} color={color.primary} />
      <Text style={hw.title}>Household Access</Text>
      <Text style={hw.sub}>
        The household features have moved to our web platform. Please visit
        besewonline.com to post requests, view proposals and manage placements.
      </Text>
      <TouchableOpacity
        style={hw.btn}
        onPress={() => Linking.openURL('https://besewonline.com')}>
        <MaterialCommunityIcons name="open-in-new" size={18} color="#fff" />
        <Text style={hw.btnText}>Open besewonline.com</Text>
      </TouchableOpacity>
      <TouchableOpacity style={hw.logoutBtn} onPress={logout}>
        <Text style={hw.logoutText}>Sign out</Text>
      </TouchableOpacity>
    </View>
  );
}

const hw = StyleSheet.create({
  root:       {flex:1, alignItems:'center', justifyContent:'center', padding:32, backgroundColor:'#F4F6FB'},
  title:      {fontSize:scale(22), fontFamily:'Nunito-Bold', color:'#111827', marginTop:16, marginBottom:8},
  sub:        {fontSize:scale(13), fontFamily:'Kanit-Regular', color:'#6B7280', textAlign:'center', lineHeight:20, marginBottom:28},
  btn:        {flexDirection:'row', alignItems:'center', gap:8, backgroundColor:color.primary, borderRadius:14, paddingVertical:14, paddingHorizontal:24, elevation:4},
  btnText:    {fontSize:scale(14), fontFamily:'Nunito-Bold', color:'#fff'},
  logoutBtn:  {marginTop:20},
  logoutText: {fontSize:scale(13), fontFamily:'Kanit-Regular', color:'#9CA3AF'},
});

const Stack = createNativeStackNavigator();

/** Map any stored role string → navigator branch
 * agency ≠ broker — they are separate roles with separate screens
 */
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
    accountType === 2 ||
    accountType === '2'
  ) {
    return 'broker';
  }
  // agent | agency | employee (account_type 1 or 3) → agent screens
  return 'agent';
}

export default function TopLevelStack() {
  const {loggedIn, accountType, userInfo} = useContext(AuthContext);
  const role = accountType || userInfo?.appRole;
  const isLoggedIn = loggedIn === 'true';
  const navRole = useMemo(() => resolveNavRole(role), [role]);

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
        <Stack.Screen name="household-web" component={HouseholdWebScreen} />
      ) : navRole === 'broker' ? (
        <Stack.Screen name="broker" component={BrokerStack} />
      ) : (
        <Stack.Screen name="agent" component={BottomTabAgent} />
      )}
    </Stack.Navigator>
  );
}
