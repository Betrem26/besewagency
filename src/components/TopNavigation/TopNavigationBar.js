import {View, Text, TouchableOpacity, StyleSheet, Image, StatusBar, Dimensions} from 'react-native';
import React, {useContext, useState, useEffect} from 'react';
import Entypo from 'react-native-vector-icons/Entypo';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import FontAwesome from 'react-native-vector-icons/FontAwesome';
import {color, textStyles} from '../../styles/Styles';
import AvatarCircle from '../Avatar/AvatarCircle';
// import {AuthContext} from '../../hooks/useContext/AuthContext';
import FastImage from 'react-native-fast-image';
import {useNavigation} from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthContext } from '../../Hooks/useContext/AuthContext';
import { scale } from 'react-native-size-matters';

const TopNavigationBar = ({
  backIcon,
  backIconType,
  backLabel,
  thirdLabel,
  thirdIcon,
  thirdIconType,
  onPressBack,
  onPressGo,
  onGoCondition,
  edit,
  onPressEdit,
  onPressDelete,
  NavigationTitle,
  IsInventory,
  IsSetting,
  Border,
  Background,
  onPressConfig,
  employee,

}) => {
  const navigation = useNavigation();
  const {userInfo} = useContext(AuthContext);
  const [unread_notif_Num, setunread_notif_Num] = useState(2);

  return (
    <View>
      <View
        style={{
          paddingHorizontal: 10,
          paddingVertical: 10,
          backgroundColor: Background ? Background : color.primary,
        }}>
        <StatusBar
          backgroundColor={Background ? Background : color.primary}></StatusBar>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingVertical: 5,
            width: '100%',
          }}>
          <View style={{flexDirection: 'row', justifyContent: 'flex-start'}}>
            {backIcon ? (
              <TouchableOpacity onPress={onPressBack}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Entypo name="chevron-left" size={20} color={'white'} />
                  <Text style={{color: 'white', fontSize: 18}}>Back</Text>
                </View>
              </TouchableOpacity>
            ) : backIconType ? (
              backIconType
            ) : (
              <View
                style={{
                  color: 'white',
                  fontSize: 22,
                  fontFamily: 'Nunito',
                  fontWeight: 700,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                }}>
                <View style={[{marginLeft: 15, alignItems: 'center'}]}>
                  {/* <Text style={[textStyles.text_regular,{color:'white'}]}>Ethio</Text> */}
                  <AvatarCircle
                    source={{
                      uri:
                        userInfo &&
                        userInfo.profilePicture &&
                        userInfo.profilePicture !== ''
                          ? userInfo.profilePicture
                          : employee
                          ? 'https://intranet.cares.cam.ac.uk/wp-content/uploads/2018/12/xiaonan.jpg'
                          : 'https://www.coastkeeper.org/wp-content/uploads/2022/09/Logo-Placeholder-TTC-300x300.png',
                    }}
                    size={employee ? 50 : 40}
                    onPress={() => navigation.navigate('profile')}
                  />
                  {employee ? null : (
                    <Text
                      style={[
                        textStyles.text_Bold,
                        {
                          color: 'white',

                          textTransform: 'capitalize',
                        },
                      ]}>
                      Ethio
                    </Text>
                  )}
                </View>
              </View>
            )}
          </View>

          <View style={{flexDirection: 'row'}}>
            <TouchableOpacity onPress={onPressBack}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 5,
                }}>
                {/* <FastImage
                  source={require('../../assets/images/whitelogo90.png')}
                  style={{width: 20, height: 20}}
                  resizeMode="cover"
                /> */}
                <Image
                  source={
                    employee
                      ? require('../../assets/images/besewLogoBlue.png')
                      : require('../../assets/images/besewLogo.png')
                  }
                  resizeMode="contain"
                  style={{
                    width: employee ? 60 : 50,
                    height: employee ? 60 : 50,
                  }}
                />
              </View>
            </TouchableOpacity>
          </View>

          {employee ? (
            <View>
              <TouchableOpacity
                style={{borderWidth: 0, padding: 3}}
                onPress={() => navigation.navigate('messages')}>
                <MaterialCommunityIcons
                  name="email-outline"
                  size={35}
                  color={color.primary}
                />
                <View
                  style={[
                    styles.counter,
                    {display: unread_notif_Num > 0 ? 'flex' : 'none'},
                  ]}>
                  <Text
                    style={{
                      color: color.white,

                      fontSize: 14,
                      transform: [{translateY: -2}],
                    }}>
                    3{/* {unread_notif_Num} */}
                  </Text>
                </View>
              </TouchableOpacity>
            </View>
          ) : (
            <View>
              <TouchableOpacity
                style={{borderWidth: 0, padding: 3}}
                onPress={() => navigation.navigate('notification')}>
                <MaterialCommunityIcons
                  name="bell-outline"
                  size={30}
                  color={color.white}
                />
                <View
                  style={[
                    styles.counter,
                    {display: unread_notif_Num > 0 ? 'flex' : 'none'},
                  ]}>
                  <Text
                    style={{
                      color: color.white,

                      fontSize: 14,
                      transform: [{translateY: -2}],
                    }}>
                    3{/* {unread_notif_Num} */}
                  </Text>
                </View>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </View>
  );
};
const styles=StyleSheet.create({
  counter:{
     width: scale(17),
                    height: scale(17),
                    backgroundColor: color.red,
                   
                    position: 'absolute',
                    alignItems: 'center',
                    justifyContent: 'center',
                    right: 0,
                    top: 2,
                    borderRadius: 50,
  }
})
export default TopNavigationBar;
