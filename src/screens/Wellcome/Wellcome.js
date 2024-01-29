import React,{useContext, useState} from 'react';
import {
  View,
  Button,
  ScrollView,
  Text,
  ImageBackground,
  Image,
  Pressable,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import {img} from '../../assets/images/profile10.png';
import { color, textStyles } from '../../styles/Styles';
import {PreferenceContext} from '../../Hooks/useContext/Preference';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import { scale } from 'react-native-size-matters';




const screenWidth = Dimensions.get('window').width;
const screenHeight = Dimensions.get('window').height;
export default function Wellcome({navigation}) {
    const {SetLanguage, language, translate} = useContext(PreferenceContext);

  const logIn = () => {
    navigation.navigate('login');
  };
  const signUp = () => {
    navigation.navigate('terms');
  };
 
  const [dropLang, setdropLang] = useState(false);
  const langData = [
    {name: 'english', code: 'en'},
    {name: 'amharic', code: 'am'},
  ];

  const [currentLanguage, setCurrentLanguage] = useState(
    JSON.parse(language).name,
  );
  const changeLan = val => {
    setdropLang(!dropLang);
    SetLanguage(JSON.stringify(langData[val]));
      setCurrentLanguage(langData[val].name);
  };

  return (
    <ScrollView
      contentContainerStyle={{flexGrow: 1}}
      style={{backgroundColor: 'white'}}>
  
      <View style={{height: screenHeight, width: screenWidth}}>
        <Image
          source={require('../../assets/images/besewLogoBlue.png')}
          resizeMode="contain"
          style={{
            alignSelf: 'center',
            width: '80%',
            marginTop: -Dimensions.get('window').height / 2.2,
          }}
        />
      </View>

      <View
        style={{
          position: 'absolute',
          bottom: 0,
          alignSelf: 'center',
          marginBottom: 130,
        }}>
        <Text
          style={[
            textStyles.text_regular,
            {
              alignSelf: 'center',
              color: '#3680E1',
              marginTop: 20,
              textTransform: 'capitalize',
              fontSize:scale(20)
            },
          ]}>
          {translate('welcome_to_besew')}
        </Text>
        <Text
          style={[
            textStyles.text_regular,
            {
              alignSelf: 'center',
              fontSize: 16,
              color: '#30343F',
              marginTop: 20,
              textAlign: 'center',
              textTransform:'capitalize'
            },
          ]}>
          {translate('simplify_your_job_placement_and_manage_your_candidates')}
        </Text>
        <Text
          style={[
            textStyles.text_regular,
            {
              alignSelf: 'center',

              color: '#30343F',
              marginTop: 20,
              textTransform:'capitalize'
            },
          ]}>
          {translate('get_started_now!')}
        </Text>
        <TouchableOpacity
          onPress={logIn}
          style={{
            backgroundColor: '#3680E1',
            paddingVertical: 10,
            marginVertical: 10,
            borderWidth: 1,
            borderRadius: 10,
            borderColor: color.primary,
          }}>
          <Text
            style={[
              textStyles.text_regular,
              {
                flex: 1,
                textAlignVertical: 'center',
                alignSelf: 'center',
                color: 'white',
                textTransform: 'capitalize',
              },
            ]}>
            {translate('sign_in')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={signUp}
          style={{
            paddingVertical: 10,
            marginVertical: 10,
            backgroundColor: 'white',
            borderWidth: 1,
            borderRadius: 10,
            borderColor: color.primary,
          }}>
          <Text
            style={[
              textStyles.text_regular,
              {
                flex: 1,
                textAlignVertical: 'center',
                alignSelf: 'center',
                color: '#3680E1',
                textTransform: 'capitalize',
              },
            ]}>
            {translate('create_an_account')}
          </Text>
        </TouchableOpacity>
      </View>
      <View
        style={[
          {
            position: 'absolute',
            top: 20,
            right: 20,
          },
        ]}>
        <TouchableOpacity
          onPress={() => setdropLang(!dropLang)}
          style={[
            {padding: 5, flexDirection: 'row', gap: 5, alignItems: 'center'},
          ]}>
    <Text style={[{textTransform:"capitalize"}]}>{translate(currentLanguage)}</Text>
          <FontAwesome
            name={dropLang ? 'angle-up' : 'angle-down'}
            size={24}
            color="black"
          />
        </TouchableOpacity>

        {dropLang ? (
          <View>
            {langData &&
              langData.map((lang, index) => {
                return (
                  <TouchableOpacity key={index}
                    onPress={() => {
                      changeLan(index);
                    }}
                    style={[{padding: 5}]}>
                         <Text>{lang.name=='english'?'English':lang.name=='amharic'?"አማርኛ":null} </Text>
                  </TouchableOpacity>
                );
              })}
          </View>
        ) : null}
      </View>
      {/* </View> */}
    </ScrollView>
  );
}
