import {React, useContext, useState} from 'react';
import {
  View,

  Image,
  ScrollView,
  TextInput,
  Dimensions,
  TouchableOpacity,
  Text,
  ImageBackground,
} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import Button from '../../components/Button/Button';
import { AuthContext } from '../../Hooks/useContext/AuthContext';
const screenWidth = Dimensions.get('window').width;
const screenHeight = Dimensions.get('window').height;

export default function Boarding({navigation}) {
  const firstScreen = () => {
    return <View></View>;
  };
  const {setwellcomeShown,loggedIn, accountType} = useContext(AuthContext);


  return (
    <ScrollView
      contentContainerStyle={{flexGrow: 1}}
      style={{backgroundColor: 'white'}}>
      <ImageBackground
        style={{height: screenHeight + 25, width: screenWidth}}
        source={require('../../assets/images/rec.png')}>
        <Text
          style={[
            textStyles.text_regular,
            {
              textAlign: 'center',
              position: 'absolute',
              bottom: 0,
              marginBottom: 200,
              alignSelf: 'center',
              fontSize: 18,
              color: 'white',
              marginHorizontal: 30,
              elevation: 1,
            },
          ]}>
          <Text
            style={[
              textStyles.text_Bold,
              {
                fontSize: 40,
                textAlign: 'center',
                color: color.white,
                textTransform: 'uppercase',
                paddingVertical: 20,
              },
            ]}>
            Wellcome
          </Text>{' '}
          {'\n'} {'\n'}
          Simplify your job placement process and connect with employers and
          candidates effortlessly Let's get started!
        </Text>
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            marginBottom: 60,
            alignSelf: 'center',
          }}>
          <Button
            onPress={() => {
              navigation.navigate('agboard');
            }}
            theme={'primary'}
            label={'next'}
          />
          <Button
            
            onPress={() => {accountType && accountType=='agent'?navigation.navigate('agent'):navigation.navigate('employee'), setwellcomeShown(true)}}
            btnBG={'transparent'}
            textcolor={color.white}
            label={'skip'}
          />

       
        </View>
      </ImageBackground>
    </ScrollView>
  );
}
