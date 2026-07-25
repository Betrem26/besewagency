import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import BrokerHomeStack        from '../stackNavigation/BrokerStack/tabs/BrokerHomeStack';
import BrokerRequestsStack    from '../stackNavigation/BrokerStack/tabs/BrokerRequestsStack';
import BrokerWorkersStack     from '../stackNavigation/BrokerStack/tabs/BrokerWorkersStack';
import BrokerContractsStack   from '../stackNavigation/BrokerStack/tabs/BrokerContractsStack';
import BrokerAccountStack     from '../stackNavigation/BrokerStack/tabs/BrokerAccountStack';

const Tab = createBottomTabNavigator();
const NavItem = ({icon, label, focused}) => (
  <View style={s.item} pointerEvents="none">
    {icon}
    <Text style={[s.label, {color:focused?color.white:'rgba(255,255,255,0.6)'}]}>{label}</Text>
  </View>
);

export default function BottomTabBroker() {
  const opts = ()=>({
    headerShown:false, tabBarHideOnKeyboard:true, tabBarShowLabel:false,
    tabBarStyle:{
      backgroundColor:color.primary, height:62,
      borderTopLeftRadius:14, borderTopRightRadius:14,
      paddingHorizontal:6, elevation:12,
    },
  });
  return (
    <Tab.Navigator screenOptions={opts} initialRouteName="broker-home-tab">
      <Tab.Screen name="broker-home-tab" component={BrokerHomeStack}
        options={{tabBarIcon:({focused})=>(
          <NavItem icon={<AntDesign name="home" size={24} color={focused?color.white:'rgba(255,255,255,0.6)'}/>}
            label="Home" focused={focused}/>)}}/>
      <Tab.Screen name="broker-req-tab" component={BrokerRequestsStack}
        options={{tabBarIcon:({focused})=>(
          <NavItem icon={<MaterialCommunityIcons name="home-search-outline" size={24} color={focused?color.white:'rgba(255,255,255,0.6)'}/>}
            label="HH Requests" focused={focused}/>)}}/>
      <Tab.Screen name="broker-cand-tab" component={BrokerWorkersStack}
        options={{tabBarIcon:({focused})=>(
          <NavItem icon={<MaterialCommunityIcons name="account-group-outline" size={24} color={focused?color.white:'rgba(255,255,255,0.6)'}/>}
            label="My Workers" focused={focused}/>)}}/>
      <Tab.Screen name="broker-cont-tab" component={BrokerContractsStack}
        options={{tabBarIcon:({focused})=>(
          <NavItem icon={<MaterialCommunityIcons name="cash-check" size={24} color={focused?color.white:'rgba(255,255,255,0.6)'}/>}
            label="Commission" focused={focused}/>)}}/>
      <Tab.Screen name="broker-acc-tab" component={BrokerAccountStack}
        options={{tabBarIcon:({focused})=>(
          <NavItem icon={<MaterialCommunityIcons name="account-outline" size={24} color={focused?color.white:'rgba(255,255,255,0.6)'}/>}
            label="Account" focused={focused}/>)}}/>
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
