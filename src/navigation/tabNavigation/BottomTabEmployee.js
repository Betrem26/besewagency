import React from 'react';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import LoginStack from '../stackNavigation/authStack/AuthStack';

import WellcomeStack from '../stackNavigation/welcomeScreens/WellcomeStack';
import {Dimensions, StyleSheet, Text, View} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import FontAwesome from 'react-native-vector-icons/FontAwesome';

import AntDesign from 'react-native-vector-icons/AntDesign';
import Feather from 'react-native-vector-icons/Feather';
import Octicons from 'react-native-vector-icons/Octicons';

import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

import {scale} from 'react-native-size-matters';


import CandidatesStack from '../stackNavigation/AgentStack/candidatesStack/CandidatesStack';
import MatchStack from '../stackNavigation/AgentStack/MatchStack/MatchStack';
import CommisionsStack from '../stackNavigation/AgentStack/CommisionsStack/CommisionsStack';
import HomeStack from '../stackNavigation/EmployeeStack/HomeStack/HomeStack';
import JobsStack from '../stackNavigation/EmployeeStack/Jobs/JobsStack';
import CompaniesStack from '../stackNavigation/EmployeeStack/CompaniesStack/CompaniesStack';
import AccountStack from '../stackNavigation/EmployeeStack/AccountStack/AccountStack';

const Tab = createBottomTabNavigator();

export const NavItem = ({icon, focused, text, showMore}) => {
  return (
    <View
      style={[
        {
          justifyContent: 'center',
          alignItems: 'center',

          width: Dimensions.get('window').width / 5,
        },
      ]}>
      {icon}
      <Text
        style={[
          textStyles.text_regular,
          {color: 'white', fontSize: scale(12)},
        ]}>
        {text}
      </Text>
    </View>
  );
};

function BottomTabEmployee({navigation}) {
  const screenOptions = () => ({
    headerShown: false,
    tabBarHideOnKeyboard: true,
    tabBarShowLabel: false,
    flex: 1,
    justifyContent: 'space-beween',
    flexDirection: 'row',
    tabBarStyle: {
      backgroundColor: color.primary,
      height: 60,
      borderTopLeftRadius: 10,
      borderTopRightRadius: 10,
      paddingHorizontal: 10,
    },
  });
  return (
    <Tab.Navigator screenOptions={screenOptions} initialRouteName="Home">
      <Tab.Screen
        name="Home"
        component={HomeStack}
        options={{
          tabBarIcon: () => {
            return (
              <NavItem
                icon={<AntDesign name="home" size={24} color="white" />}
                text={'Home'}
              />
            );
          },
        }}
      />
      <Tab.Screen
        name="Jobs"
        component={JobsStack}
        options={{
          tabBarIcon: ({color, size}) => (
            <NavItem
              icon={<Feather name="briefcase" size={24} color="white" />}
              text={'Jobs'}
            />
          ),
        }}
      />
      {/* <Tab.Screen
        name="Post"
        component={CandidatesStack}
        options={{
          tabBarIcon: ({color, size}) => (
            <NavItem
              icon={<AntDesign name="pluscircle" size={24} color="white" />}
              text={'Post'}
            />
          ),
        }}
      /> */}
      <Tab.Screen
        name="companies"
        component={CompaniesStack}
        options={{
          tabBarIcon: ({color, size}) => (
            <NavItem
              icon={<MaterialIcons name="event-note" size={24} color="white" />}
              text={'Companies'}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Account"
        component={AccountStack}
        options={{
          tabBarIcon: ({color, size}) => (
            <NavItem
              icon={<Octicons name="person" size={24} color="white" />}
              text={'Account'}
            />
          ),
        }}
      />
    </Tab.Navigator>
  );
}
const styles = StyleSheet.create({
  tabStyle: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    flex: 1,
  },
  invertedBoarder: {
    backgroundColor: color.white,
    position: 'absolute',
    width: 44,
    height: 10,
    top: 25,
    width: 10,
  },
  invertedBoarderInner: {
    backgroundColor: color.primary,
    width: 44,
    height: 10,
    width: 10,
  },
  focusedBtn: {
    position: 'absolute',
    bottom: 35,
    backgroundColor: 'transparent',
    borderColor: 'transparent',
    borderWidth: 5,
    borderRadius: 15,
  },
  focusedIcon: {
    backgroundColor: color.primary,
    padding: 11,
    paddingVertical: 12,
    width: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  focusedIconBack: {
    position: 'absolute',
    left: -5,
    borderColor: color.white,
    backgroundColor: 'transparent',
    bottom: -5,
    width: 54,
    height: 25,
    borderWidth: 5,
    borderTopWidth: 0,
    borderBottomLeftRadius: 15,
    borderBottomRightRadius: 15,
  },
  moreBtn: {
    borderTopWidth: 0.2,
    borderColor: 'rgba(0,0,0,0.08)',
    justifyContent: 'center',
    height: 50,
    borderWidth: 1.8,
    alignItems: 'center',
    borderRadius: 10,
    flexDirection: 'row',
    gap: 5,
  },
});
export default BottomTabEmployee;
