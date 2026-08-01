import {
  View, Text, TouchableOpacity, StyleSheet, Image, StatusBar,
} from 'react-native';
import React, {useContext, useState} from 'react';
import Entypo from 'react-native-vector-icons/Entypo';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {color, textStyles} from '../../styles/Styles';
import AvatarCircle from '../Avatar/AvatarCircle';
import {useNavigation, useNavigationState} from '@react-navigation/native';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {scale} from 'react-native-size-matters';

const TopNavigationBar = ({
  backIcon,
  backIconType,
  onPressBack,
  Background,
  employee,    // true = employee/household style (light bg, blue icons)
}) => {
  const navigation  = useNavigation();
  const {userInfo, accountType}  = useContext(AuthContext);
  const [notifCount] = useState(3);

  // Notification route varies by role
  const notifRoute =
    accountType === 'broker'    ? 'broker-requests' :
    accountType === 'household' ? 'notification' :
    'notification';
  const notifRouteParams = accountType === 'broker' ? { initialTab: 'open' } : undefined;

  // Profile route varies by role
  const profileRoute =
    accountType === 'broker'    ? 'broker-profile' :
    accountType === 'household' ? 'profile' :
    'profile';

  // Check registered routes before navigating — prevents crash
  const routeNames = useNavigationState(state => state?.routeNames || []);
  const safeNavigate = (screen, params) => {
    if (routeNames.includes(screen)) {
      navigation.navigate(screen, params);
    } else {
      // Bubble to parent navigator
      try { navigation.getParent()?.navigate(screen, params); } catch (_) {}
    }
  };

  // Use darker navy header for brokers to match household web UI
  const isBroker = accountType === 'broker';
  const bgColor     = Background ?? (employee ? '#FFFFFF' : (isBroker ? color.blue_black : color.primary));
  const iconColor   = employee ? color.primary : (isBroker ? '#FFFFFF' : '#FFFFFF');
  const textColor   = employee ? color.textBlack : (isBroker ? '#FFFFFF' : '#FFFFFF');

  // Display name: prefer profile_name, then agency_name
  const displayName =
    userInfo?.profile_name ||
    userInfo?.agency_name ||
    (accountType === 'broker' ? 'Broker' :
     accountType === 'household' ? 'Household' : 'Agency');

  return (
    <View style={[styles.wrapper, {backgroundColor: bgColor}]}>
      <StatusBar
        backgroundColor={bgColor}
        barStyle={employee ? 'dark-content' : 'light-content'}
      />

      {/* ── Left: Avatar / Back ── */}
      <View style={styles.left}>
        {backIcon ? (
          <TouchableOpacity onPress={onPressBack} style={styles.backBtn}>
            <Entypo name="chevron-left" size={22} color={iconColor} />
            <Text style={[textStyles.text_Bold, {color: textColor, fontSize: scale(16)}]}>
              Back
            </Text>
          </TouchableOpacity>
        ) : backIconType ? (
          backIconType
        ) : (
          <TouchableOpacity
            onPress={() => safeNavigate(profileRoute)}
            style={styles.avatarBtn}
            activeOpacity={0.8}>
            <AvatarCircle
              source={{
                uri: userInfo?.profilePicture && userInfo.profilePicture !== ''
                  ? userInfo.profilePicture
                  : employee
                  ? 'https://intranet.cares.cam.ac.uk/wp-content/uploads/2018/12/xiaonan.jpg'
                  : 'https://www.coastkeeper.org/wp-content/uploads/2022/09/Logo-Placeholder-TTC-300x300.png',
              }}
              size={scale(40)}
              onPress={() => safeNavigate(profileRoute)}
            />
          </TouchableOpacity>
        )}
      </View>

      {/* ── Center: Logo + name ── */}
      <View style={styles.center}>
        <Image
          source={
            employee
              ? require('../../assets/images/besewLogoBlue.png')
              : require('../../assets/images/besewLogo.png')
          }
          resizeMode="contain"
          style={styles.logo}
        />
        {!employee && displayName ? (
          <Text
            style={[textStyles.text_Bold, {
              color: '#FFFFFF',
              fontSize: scale(12),
              textTransform: 'capitalize',
              marginTop: 2,
            }]}
            numberOfLines={1}>
            {displayName}
          </Text>
        ) : null}
      </View>

      {/* ── Right: Notification bell ── */}
      <View style={styles.right}>
        <TouchableOpacity
          style={styles.bellBtn}
          onPress={() => safeNavigate(employee ? 'messages' : notifRoute, notifRouteParams)}>
          <MaterialCommunityIcons
            name={employee ? 'email-outline' : 'bell-outline'}
            size={scale(26)}
            color={iconColor}
          />
          {notifCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{notifCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: scale(14),
    paddingVertical: scale(10),
    minHeight: scale(64),
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },

  // Left section — fixed width so center stays centered
  left: {
    width: scale(50),
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarBtn: {
    // Tap target slightly larger than avatar
  },

  // Center section — takes all available space
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: scale(8),
  },
  logo: {
    width: scale(70),
    height: scale(36),
  },

  // Right section — fixed width matching left for symmetry
  right: {
    width: scale(50),
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  bellBtn: {
    padding: scale(4),
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: scale(17),
    height: scale(17),
    borderRadius: scale(9),
    backgroundColor: color.red,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: scale(9),
    fontFamily: 'Kanit-Regular',
    lineHeight: scale(12),
  },
});

export default TopNavigationBar;
