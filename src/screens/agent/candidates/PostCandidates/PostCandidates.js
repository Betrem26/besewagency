import TransparentNav from '../../../../components/TopNavigation/TransparentNav/TransparentNav';
import React, {useContext, useState} from 'react';
import {Alert, Image, Text, TouchableOpacity, View} from 'react-native';

import Feather from 'react-native-vector-icons/Feather';
import {scale} from 'react-native-size-matters';

import Button from '../../../../components/Button/Button';
import {color, textStyles} from '../../../../styles/Styles';
import {PreferenceContext} from '../../../../Hooks/useContext/Preference';
import CustomTextInput from '../../../../components/Input/CustomTextInput';

function PostCandidates({navigation}) {
  const [check, setcheck] = useState(false);
  return (
    <View style={[{flex:1}]}>
      <TransparentNav back={true} backLabel={'post_candidates'} />
      <View style={[{justifyContent:'space-between', flex:1}]}>
        <View style={[{paddingVertical: 20, flex:1}]}>
          <TouchableOpacity
            onPress={() => setcheck(!check)}
            style={[
              {
                flexDirection: 'row',
                gap: 10,
                alignItems: 'center',
                borderWidth: 0.5,
                borderColor: color.outline,
                padding: 10,
              },
            ]}>
            <Feather
              name={check ? 'check-square' : 'square'}
              size={30}
              color="black"
            />
            <Image
              style={{width: scale(50), height: scale(50)}}
              source={require('../../../../assets/images/profile10.png')}
            />
            <View>
              <Text
                style={[
                  textStyles.text_regular,
                  {color: color.blue_black, fontSize: scale(18)},
                ]}>
                Hana Bekele
              </Text>
              <Text
                style={[textStyles.text_regular_gray, {fontSize: scale(18)}]}>
                Customer Service
              </Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setcheck(!check)}
            style={[
              {
                flexDirection: 'row',
                gap: 10,
                alignItems: 'center',
                borderWidth: 0.5,
                borderColor: color.outline,
                padding: 10,
              },
            ]}>
            <Feather
              name={check ? 'check-square' : 'square'}
              size={30}
              color="black"
            />
            <Image
              style={{width: scale(50), height: scale(50)}}
              source={require('../../../../assets/images/profile10.png')}
            />
            <View>
              <Text
                style={[
                  textStyles.text_regular,
                  {color: color.blue_black, fontSize: scale(18)},
                ]}>
                Tigist Seyoum
              </Text>
              <Text
                style={[textStyles.text_regular_gray, {fontSize: scale(18)}]}>
                Customer Service
              </Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setcheck(!check)}
            style={[
              {
                flexDirection: 'row',
                gap: 10,
                alignItems: 'center',
                borderWidth: 0.5,
                borderColor: color.outline,
                padding: 10,
              },
            ]}>
            <Feather
              name={check ? 'check-square' : 'square'}
              size={30}
              color="black"
            />
            <Image
              style={{width: scale(50), height: scale(50)}}
              source={require('../../../../assets/images/profile10.png')}
            />
            <View>
              <Text
                style={[
                  textStyles.text_regular,
                  {color: color.blue_black, fontSize: scale(18)},
                ]}>
                Debebe Melkamu
              </Text>
              <Text
                style={[textStyles.text_regular_gray, {fontSize: scale(18)}]}>
                Customer Service
              </Text>
            </View>
          </TouchableOpacity>
        </View>
        <View style={[{padding: 20}]}>
          <Button
            theme={'primary'}
            label={'post'}
            height={40}
            onPress={() => {
              Alert.alert('candidate_posted'), navigation.goBack();
            }}
          />
        </View>
      </View>
    </View>
  );
}

export default PostCandidates;
