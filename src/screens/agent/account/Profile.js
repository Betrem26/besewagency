import React, {useContext, useState} from 'react';
import {
  View,
  Button,
  Image,
  ScrollView,
  TextInput,
  Dimensions,
  TouchableOpacity,
  Text,
  Linking,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {color, textStyles} from '../../../styles/Styles';
import FastImage from '../../../components/image/FastImage';
import {scale} from 'react-native-size-matters';
import {PreferenceContext} from '../../../Hooks/useContext/Preference';
import SocialIcon from '../../../components/Button/SocialIcon';
import SettingButton from '../../../components/Button/SettingButton';
export default function ScreenThree({navigation}) {
  const {translate} = useContext(PreferenceContext);

  const [AccountInfo, setAccountInfo] = useState({
    account_type: {id: 1, name: 'agency'},
    agency_name: 'Ethio Agency',
    phone_number: '+25166554433',
    region: 'Addis Ababa',
    city: 'Addis Ababa',
    liscence: 'image upload',
    logo: 'profile10.png',
    liscence_type: {id: 1, name: 'local'},
    liscence_number: '5124558765',
    email: 'ethio@gmail.com',
    password: 'sbbubvsubus',
    employees: [
      {
        id: 1,
        first_name: 'abebe',
        last_name: 'teshome',
        phone_number: '+25166554477',
        photo: {
          uri: 'https://img.freepik.com/free-photo/portrait-white-man-isolated_53876-40306.jpg?size=626&ext=jpg&ga=GA1.1.1880011253.1700265600&semt=ais',
        },
        address: 'Addis Ababa',
        id_no: '15465656146',
        role: {id: 1, name: 'agent'},
        performance_baseline: {id: 1, name: 'weekly'},
        target: '10',
      },
      {
        id: 2,
        first_name: 'abebe',
        last_name: 'teshome',
        phone_number: '+25166554477',
        photo: {
          uri: 'https://img.freepik.com/free-photo/portrait-white-man-isolated_53876-40306.jpg?size=626&ext=jpg&ga=GA1.1.1880011253.1700265600&semt=ais',
        },
        address: 'Addis Ababa',
        id_no: '15465656146',
        role: {id: 1, name: 'agent'},
        performance_baseline: {id: 1, name: 'weekly'},
        target: '10',
      },
      {
        id: 3,
        first_name: 'abebe',
        last_name: 'teshome',
        phone_number: '+25166554477',
        photo: {
          uri: 'https://img.freepik.com/free-photo/portrait-white-man-isolated_53876-40306.jpg?size=626&ext=jpg&ga=GA1.1.1880011253.1700265600&semt=ais',
        },
        address: 'Addis Ababa',
        id_no: '15465656146',
        role: {id: 1, name: 'agent'},
        performance_baseline: {id: 1, name: 'weekly'},
        target: '10',
      },
    ],
  });
  const feedBacks = [
    {
      id: 1,
      first_name: 'abebe',
      last_name: 'teshome',
      photo: {
        uri: 'https://img.freepik.com/free-photo/portrait-white-man-isolated_53876-40306.jpg?size=626&ext=jpg&ga=GA1.1.1880011253.1700265600&semt=ais',
      },
      feedBack:
        'I have been getting employees from Ethio Agency for a while, great service',
      rate: 80,
    },
    {
      id: 2,
      first_name: 'abebe',
      last_name: 'teshome',
      phone_number: '+25166554477',
      photo: {
        uri: 'https://img.freepik.com/free-photo/portrait-white-man-isolated_53876-40306.jpg?size=626&ext=jpg&ga=GA1.1.1880011253.1700265600&semt=ais',
      },
      feedBack:
        'I have been getting employees from Ethio Agency for a while, great service',
      rate: 80,
    },
    {
      id: 3,
      first_name: 'abebe',
      last_name: 'teshome',
      photo: {
        uri: 'https://img.freepik.com/free-photo/portrait-white-man-isolated_53876-40306.jpg?size=626&ext=jpg&ga=GA1.1.1880011253.1700265600&semt=ais',
      },
      feedBack:
        'I have been getting employees from Ethio Agency for a while, great service',
      rate: 70,
    },
  ];

  return (
    <View style={[{flex: 1}]}>
      <TransparentNav
        back={true}
        backLabel={'account'}
        rightBtns={
          <View>
            <TouchableOpacity onPress={() => navigation.navigate('settings')}>
              <FontAwesome name="gear" size={24} color={color.primary} />
            </TouchableOpacity>
          </View>
        }
      />
      <ScrollView
        contentContainerStyle={{
          backgroundColor: color.white,
        }}>
        <View style={[{padding: 20}]}>
          <View style={[{alignItems: 'center'}]}>
            <FastImage
              image={require('../../../assets/images/profile10.png')}
              width={scale(80)}
              height={scale(80)}
              avatar={true}
            />
            <View
              style={[
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: 'white',
                  marginTop: -10,
                },
              ]}>
              <MaterialIcons name="star" size={24} color="green" />
              <MaterialIcons name="star" size={24} color="green" />
              <MaterialIcons name="star-border" size={24} color="orange" />
              <MaterialIcons name="star-border" size={24} color="orange" />
              <MaterialIcons name="star-border" size={24} color="red" />
              <MaterialIcons name="star-border" size={24} color="red" />
              <Text style={[textStyles.text_regular, {fontSize: 15}]}>
                80/100
              </Text>
            </View>
            <Text
              style={[
                textStyles.text_regular,
                {fontSize: scale(18), color: color.red},
              ]}>
              {translate('warning')} !!
            </Text>
            <View
              style={[
                {
                  flexDirection: 'row',
                  gap: 10,
                  alignItems: 'center',
                  padding: 5,
                },
              ]}>
              <Text style={[textStyles.text_regular, {fontSize: scale(20)}]}>
                Ethio Agency
              </Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('edit-agency-info',{AccountInfo})}>
                <MaterialIcons name="edit" size={24} color={color.primary} />
              </TouchableOpacity>
            </View>
            <Text style={[textStyles.text_regular, {fontSize: scale(16)}]}>
              +251-91122333
            </Text>
            <View
              style={[
                {
                  flexDirection: 'row',
                  gap: 10,
                  alignItems: 'center',
                  padding: 5,
                },
              ]}>
              <Text
                style={[
                  textStyles.text_regular,
                  {
                    fontSize: scale(16),
                    color: color.green,
                    textTransform: 'capitalize',
                  },
                ]}>
                {translate('verified')}
              </Text>
              <AntDesign name="checkcircle" size={20} color={color.green} />
            </View>
            <Text
              style={[
                textStyles.text_regular_gray,
                {textTransform: 'capitalize', textAlign: 'center'},
              ]}>
              Specialized Marketing and business agency
            </Text>

            <View style={[{flexDirection: 'row', gap: 10, padding: 10}]}>
              <SocialIcon
                image={require('../../../assets/images/Facebook.png')}
                onPress={() => {
                  Linking.openURL('https://www.facebook.com/');
                }}
              />
              <SocialIcon
                image={require('../../../assets/images/linkedin.png')}
                onPress={() => {
                  Linking.openURL('https://www.linkedin.com/');
                }}
              />
              <SocialIcon
                image={require('../../../assets/images/telegram.png')}
                onPress={() => {
                  Linking.openURL('https://web.telegram.org/a/');
                }}
              />
            </View>

            <View
              style={[
                {
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  width: '100%',
                },
              ]}>
              <View>
                <Text
                  style={[
                    textStyles.text_regular,
                    {textTransform: 'capitalize'},
                  ]}>
                  {translate('region')}
                </Text>
                <Text
                  style={[
                    textStyles.text_regular,
                    {textTransform: 'capitalize'},
                  ]}>
                  Addis Ababa
                </Text>
              </View>
              <View>
                <Text
                  style={[
                    textStyles.text_regular,
                    {textTransform: 'capitalize'},
                  ]}>
                  {translate('city')}
                </Text>
                <Text
                  style={[
                    textStyles.text_regular,
                    {textTransform: 'capitalize'},
                  ]}>
                  Addis Ababa
                </Text>
              </View>
            </View>
          </View>
        </View>
        <View style={[{width: '100%'}]}>
          <SettingButton
            onPress={() =>
              navigation.navigate('manage-employees', {AccountInfo})
            }
            label={'manage_employees'}
          />
        </View>
        <View style={[{padding: 20}]}>
          <Text
            style={[
              textStyles.text_Bold,
              {textTransform: 'capitalize', fontSize: scale(18)},
            ]}>
            {translate('feedbacks')}
          </Text>
          {feedBacks &&
            feedBacks.map((item, index) => {
              return (
                <View>
                  <View
                    key={index}
                    style={[
                      {
                        paddingVertical: 20,
                        flexDirection: 'row',
                        // gap: 10,
                        justifyContent: 'space-between',
                        borderBottomWidth: 1,
                        borderColor: color.white_primary,
                      },
                    ]}>
                    <View
                      style={[{flexDirection: 'row', gap: 10, width: '100%'}]}>
                      <FastImage
                        image={require('../../../assets/images/profile10.png')}
                        width={scale(50)}
                        height={scale(50)}
                        avatar={true}
                      />
                      <View style={[{flex: 1}]}>
                        <Text style={[textStyles.text_regular, {}]}>
                          {item.feedBack}
                        </Text>
                        <View style={[{flexDirection: 'row'}]}>
                          <View
                            style={[
                              {
                                flexDirection: 'row',
                                alignItems: 'center',
                                backgroundColor: 'white',
                              },
                            ]}>
                            <MaterialIcons
                              name="star"
                              size={24}
                              color="green"
                            />
                            <MaterialIcons
                              name="star"
                              size={24}
                              color="green"
                            />
                            <MaterialIcons
                              name="star-border"
                              size={24}
                              color="orange"
                            />
                            <MaterialIcons
                              name="star-border"
                              size={24}
                              color="orange"
                            />
                            <MaterialIcons
                              name="star-border"
                              size={24}
                              color="red"
                            />
                            <MaterialIcons
                              name="star-border"
                              size={24}
                              color="red"
                            />
                            <Text
                              style={[textStyles.text_regular, {fontSize: 15}]}>
                              {item.rate}/100
                            </Text>
                          </View>
                        </View>
                      </View>
                    </View>
                  </View>
                </View>
              );
            })}
        </View>
      </ScrollView>
    </View>
  );
}
