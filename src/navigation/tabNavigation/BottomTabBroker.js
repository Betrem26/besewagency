import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import BrokerHomeStack from '../stackNavigation/BrokerStack/tabs/BrokerHomeStack';
import BrokerRequestsStack from '../stackNavigation/BrokerStack/tabs/BrokerRequestsStack';
import BrokerCandidatesStack from '../stackNavigation/BrokerStack/tabs/BrokerCandidatesStack';
import BrokerContractsStack from '../stackNavigation/BrokerStack/tabs/BrokerContractsStack';
import BrokerAccountStack from '../stackNavigation/BrokerStack/tabs/BrokerAccountStack';
import {hh} from '../../styles/householdTheme';

const Tab = createBottomTabNavigator();

const NavItem = ({icon, label, focused}) => (
  <View style={s.item} pointerEvents="none">
    {icon}
    <Text style={[s.label, {color: focused ? hh.primary : hh.faint}]}>{label}</Text>
  </View>
);

export default function BottomTabBroker() {
  return (
    <Tab.Navigator
      initialRouteName="broker-home-tab"
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarShowLabel: false,
        tabBarStyle: {
          backgroundColor: hh.card,
          height: 64,
          borderTopWidth: 1,
          borderTopColor: hh.line,
          paddingHorizontal: 6,
          elevation: 8,
        },
      }}>
      <Tab.Screen
        name="broker-home-tab"
        component={BrokerHomeStack}
        options={{
          tabBarIcon: ({focused}) => (
            <NavItem
              icon={
                <AntDesign
                  name="home"
                  size={22}
                  color={focused ? hh.primary : hh.faint}
                />
              }
              label="Home"
              focused={focused}
            />
          ),
        }}
      />
      <Tab.Screen
        name="broker-req-tab"
        component={BrokerRequestsStack}
        options={{
          tabBarIcon: ({focused}) => (
            <NavItem
              icon={
                <MaterialCommunityIcons
                  name="inbox-outline"
                  size={22}
                  color={focused ? hh.primary : hh.faint}
                />
              }
              label="Requests"
              focused={focused}
            />
          ),
        }}
      />
      <Tab.Screen
        name="broker-cand-tab"
        component={BrokerCandidatesStack}
        options={{
          tabBarIcon: ({focused}) => (
            <NavItem
              icon={
                <MaterialCommunityIcons
                  name="account-group-outline"
                  size={22}
                  color={focused ? hh.primary : hh.faint}
                />
              }
              label="Candidates"
              focused={focused}
            />
          ),
        }}
      />
      <Tab.Screen
        name="broker-cont-tab"
        component={BrokerContractsStack}
        options={{
          tabBarIcon: ({focused}) => (
            <NavItem
              icon={
                <MaterialCommunityIcons
                  name="cash-check"
                  size={22}
                  color={focused ? hh.primary : hh.faint}
                />
              }
              label="Commission"
              focused={focused}
            />
          ),
        }}
      />
      <Tab.Screen
        name="broker-acc-tab"
        component={BrokerAccountStack}
        options={{
          tabBarIcon: ({focused}) => (
            <NavItem
              icon={
                <MaterialCommunityIcons
                  name="account-outline"
                  size={22}
                  color={focused ? hh.primary : hh.faint}
                />
              }
              label="Account"
              focused={focused}
            />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

const s = StyleSheet.create({
  item: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 56,
    paddingHorizontal: 2,
    paddingVertical: 2,
  },
  label: {fontFamily: 'Kanit-Regular', fontSize: scale(10), marginTop: 2},
});
