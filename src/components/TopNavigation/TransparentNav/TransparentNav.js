import {View, Text, TouchableOpacity, StatusBar, Platform} from 'react-native';
import React, {useContext} from 'react';
import Entypo from 'react-native-vector-icons/Entypo';
import {color, textStyles} from '../../../styles/Styles';
import {useNavigation} from '@react-navigation/native';
import {scale} from 'react-native-size-matters';
import {PreferenceContext} from '../../../Hooks/useContext/Preference';

const TransparentNav = ({back, backLabel, rightBtns, title, onBack, onPressBack}) => {
  const navigation = useNavigation();
  const {translate} = useContext(PreferenceContext);
  const backHandler = onBack || onPressBack;
  const canGoBack =
    typeof navigation.canGoBack === 'function' && navigation.canGoBack();
  const showBack = !!back && (canGoBack || !!backHandler);

  const handleBack = () => {
    if (backHandler) {
      backHandler();
      return;
    }
    if (canGoBack) {
      navigation.goBack();
      return;
    }
    // Tab root screens have no stack history — avoid GO_BACK warning
    const parent = navigation.getParent?.();
    if (parent?.navigate) {
      parent.navigate('hh-home');
    }
  };

  const statusBarHeight = Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 0;

  return (
    <View
      style={{
        paddingTop: statusBarHeight,
        paddingHorizontal: 12,
        paddingBottom: 4,
        borderColor: color.light_primary,
        borderBottomWidth: 1,
        minHeight: 48 + statusBarHeight,
        backgroundColor: '#F4F6FB',
      }}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingVertical: 5,
          width: '100%',
        }}>
        {showBack ? (
          <TouchableOpacity
            style={{flexDirection: 'row', alignItems: 'center', paddingVertical: 2, marginLeft: -4, marginRight: 8}}
            onPress={handleBack}>
            <Entypo name="chevron-left" size={20} color={color.textBlack} />
            <Text
              numberOfLines={1}
              style={[
                textStyles.text_Bold,
                {
                  fontSize: scale(13),
                  color: color.textBlack,
                  textTransform: 'capitalize',
                },
              ]}>
              {translate(backLabel ? backLabel : 'back')}
            </Text>
          </TouchableOpacity>
        ) : back && !canGoBack ? (
          <View style={{flex: 1}}>
            <Text
              style={[
                textStyles.text_Bold,
                {
                  fontSize: scale(18),
                  color: color.textBlack,
                  textTransform: 'capitalize',
                },
              ]}>
              {translate(title || backLabel || 'back')}
            </Text>
          </View>
        ) : null}

        {title && !(back && !canGoBack) ? (
          <Text
            style={[
              textStyles.text_Bold,
              {
                fontSize: scale(16),
                fontWeight: '600',
                color: color.textBlack,
                textTransform: 'capitalize',
              },
            ]}>
            {translate(title)}
          </Text>
        ) : null}

        {rightBtns}
      </View>
    </View>
  );
};

export default TransparentNav;
