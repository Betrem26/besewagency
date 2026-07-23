/**
 * Household Bottom Tab Navigator
 * Tabs: Home · Requests · Contracts · Payments · Account
 */
import React from 'react';
import {View, Text, StyleSheet, Dimensions} from 'react-native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

// ── Stack imports ─────────────────────────────────────────────────────────
import HouseholdHomeStack  from '../stackNavigation/HouseholdStack/tabs/HomeStack';
import HouseholdReqStack   from '../stackNavigation/HouseholdStack/tabs/RequestsStack';
import HouseholdContStack  from '../stackNavigation/HouseholdStack/tabs/ContractsStack';
import HouseholdPayStack   from '../stackNavigation/HouseholdStack/tabs/PaymentsStack';
import HouseholdAccStack   from '../stackNavigation/HouseholdStack/tabs/AccountStack';

const Tab = createBottomTabNavigator();

const NavItem = ({icon, label, focused}) => (
  <View style={styles.navItem}>
    {icon}
    <Text style={[styles.navLabel, {color: focused ? color.white : 'rgba(255,255,255,0.6)'}]}>
      {label}
    </Text>
  </View>
);

export default function BottomTabHousehold() {
  const screenOptions = () => ({
    headerShown: false,
    tabBarHideOnKeyboard: true,
    tabBarShowLabel: false,
    tabBarStyle: {
      backgroundColor: color.primary,
      height: 62,
      borderTopLeftRadius: 14,
      borderTopRightRadius: 14,
      paddingHorizontal: 6,
      elevation: 12,
      shadowColor: '#000',
      shadowOffset: {width:0, height:-2},
      shadowOpacity: 0.15,
      shadowRadius: 8,
    },
  });

  return (
    <Tab.Navigator screenOptions={screenOptions} initialRouteName="hh-home">

      {/* 1 — Home */}
      <Tab.Screen
        name="hh-home"
        component={HouseholdHomeStack}
        options={{
          tabBarIcon: ({focused}) => (
            <NavItem
              icon={<AntDesign name="home" size={24} color={focused?color.white:'rgba(255,255,255,0.6)'} />}
              label="Home"
              focused={focused}
            />
          ),
        }}
      />

      {/* 2 — Requests */}
      <Tab.Screen
        name="hh-requests"
        component={HouseholdReqStack}
        options={{
          tabBarIcon: ({focused}) => (
            <NavItem
              icon={<MaterialCommunityIcons name="clipboard-list-outline" size={24}
                color={focused?color.white:'rgba(255,255,255,0.6)'} />}
              label="Requests"
              focused={focused}
            />
          ),
        }}
      />

      {/* 3 — Contracts */}
      <Tab.Screen
        name="hh-contracts"
        component={HouseholdContStack}
        options={{
          tabBarIcon: ({focused}) => (
            <NavItem
              icon={<MaterialCommunityIcons name="file-document-outline" size={24}
                color={focused?color.white:'rgba(255,255,255,0.6)'} />}
              label="Contracts"
              focused={focused}
            />
          ),
        }}
      />

      {/* 4 — Payments */}
      <Tab.Screen
        name="hh-payments"
        component={HouseholdPayStack}
        options={{
          tabBarIcon: ({focused}) => (
            <NavItem
              icon={<MaterialCommunityIcons name="cash-multiple" size={24}
                color={focused?color.white:'rgba(255,255,255,0.6)'} />}
              label="Payments"
              focused={focused}
            />
          ),
        }}
      />

      {/* 5 — Account */}
      <Tab.Screen
        name="hh-account"
        component={HouseholdAccStack}
        options={{
          tabBarIcon: ({focused}) => (
            <NavItem
              icon={<MaterialCommunityIcons name="account-outline" size={24}
                color={focused?color.white:'rgba(255,255,255,0.6)'} />}
              label="Account"
              focused={focused}
            />
          ),
        }}
      />

    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    width: Dimensions.get('window').width / 5,
    paddingVertical: 4,
  },
  navLabel: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(10),
    marginTop: 2,
  },
});
