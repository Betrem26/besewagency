import {View, Text, TouchableOpacity, StyleSheet, Image, StatusBar} from 'react-native';
import React, {useContext, useState, useEffect} from 'react';
import Entypo from 'react-native-vector-icons/Entypo';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import FontAwesome from 'react-native-vector-icons/FontAwesome';
import {color, textStyles} from '../../../styles/Styles';
import AvatarCircle from '../../Avatar/AvatarCircle';
// import {AuthContext} from '../../hooks/useContext/AuthContext';
import FastImage from 'react-native-fast-image';
import {useNavigation} from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';
import {scale} from 'react-native-size-matters';
import { PreferenceContext } from '../../../Hooks/useContext/Preference';

const TransparentNav = ({
  back,
  backLabel,
  Border,
  rightBtns,
  title,
}) => {
  const navigation = useNavigation();
  const {translate}=useContext(PreferenceContext)

  return (
    <View
      style={{
        paddingHorizontal: 20,
        paddingVertical: 5,
        borderColor: color.light_primary,
        borderBottomWidth: 1,
        // flex:1,
        height:'fit-content'
      }}>
      {/* <StatusBar backgroundColor={color.white}></StatusBar> */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingVertical: 5,
          width: '100%',
          // flex:1,
        }}>
        {back ? (
          <TouchableOpacity style={[{flexDirection: 'row', alignItems: 'center', flex:1}]} onPress={()=>navigation.goBack()}>
            <Entypo
              name="chevron-left"
              size={26}
              color={color.textBlack}
            />
            <Text
              style={[
                textStyles.text_Bold,
                {
                  fontSize: scale(18),
                flex:1,
                  color: color.textBlack,
                  textTransform: 'capitalize',
                },
              ]}>
              {translate(backLabel?backLabel:'back')}
            </Text>
          </TouchableOpacity>
        ) :null}
        {title? (
          <Text
            style={[
              textStyles.text_Bold,
              {
                fontSize: scale(22),
                fontWeight: '600',
                color: color.textBlack,
                textTransform: 'capitalize',

              },
            ]}>
            {translate(title)}
          </Text>
        ):null}

        {rightBtns}
      </View>
    </View>
  );
};

export default TransparentNav;