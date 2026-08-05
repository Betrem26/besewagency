import {React, useState, useContext} from 'react';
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
  StatusBar,
  StyleSheet,
} from 'react-native';
import {img} from '../../assets/images/profile10.png';
import {color, textStyles} from '../../styles/Styles';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {PreferenceContext} from '../../Hooks/useContext/Preference';
import CustomDropDown from '../../components/Input/CustomDropDown';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
const screenWidth = Dimensions.get('window').width;
const screenHeight = Dimensions.get('window').height;

export default function AccountType({navigation}) {
  const {SetAccountType} = useContext(AuthContext);
  const {SetLanguage, language, translate} = useContext(PreferenceContext);

  const GoToWellcome = () => {
    navigation.navigate('Wellcome');
  };
  const middleCont = () => {
    return (
      <View
        style={{
          width: '100%',
          justifyContent: 'center',
          justifyContent: 'flex-start',
          alignItems: 'flex-start',
        }}>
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
    );
  };
  const styles = StyleSheet.create({
    back: {
      backgroundColor: color.light_primary,
      width: screenWidth,
      height: screenWidth,
      borderRadius: screenWidth / 8,
      opacity: 0.2,
      transform: [{rotateZ: '35deg'}],

      marginTop: -screenWidth / 8,
    },
  });
  const [dropLang, setdropLang] = useState(false);
  const langData = [
    {name: 'English',      code: 'en'},
    {name: 'አማርኛ',        code: 'am'},
    {name: 'Afaan Oromoo', code: 'om'},
    {name: 'ትግርኛ',        code: 'ti'},
    {name: 'العربية',      code: 'ar'},
    {name: 'Soomaali',     code: 'so'},
  ];

  const [currentLanguage, setCurrentLanguage] = useState(
    JSON.parse(language).name,
  );
  const changeLan = val => {
    setdropLang(!dropLang);
    SetLanguage(JSON.stringify(langData[val]));
    setCurrentLanguage(langData[val].name)
  };

  return (
    <ScrollView
      contentContainerStyle={{flexGrow: 1}}
      style={{backgroundColor: 'white'}}>
      <StatusBar backgroundColor={color.primary}></StatusBar>
      <View
        style={[
          {
            position: 'absolute',
            top: 0,
            left: 0,
            flexDirection: 'row',
            justifyContent: 'space-between',
            // backgroundColor: color.primary,
          },
        ]}></View>

      <View
        style={{
          height: screenHeight,
          width: screenWidth,
          alignSelf: 'center',
          flex: 1,
        }}
        source={require('../../assets/images/lang.png')}>
        {/* {design()} */}
        {middleCont()}
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            alignSelf: 'center',
            marginBottom: 150,
            gap: 10,
          }}>
          <Text
            style={[
              textStyles.text_regular,
              {
                textAlignVertical: 'center',
                alignSelf: 'center',
                color: '#30343F',
                fontSize: 16,
                textTransform: 'capitalize',
              },
            ]}>
            {translate('are_you_an')}
          </Text>
          <TouchableOpacity
            onPress={() => {
              SetAccountType('agent'), GoToWellcome();
            }}
            style={{
              backgroundColor: '#3680E1',
              padding: 5,
              borderWidth: 1,
              borderRadius: 10,
              borderColor: '#DDDDDD',
              width: 200,
            }}>
            <Text
              style={[
                textStyles.text_regular,
                {
                  textAlignVertical: 'center',
                  alignSelf: 'center',
                  color: 'white',
                  textTransform: 'capitalize',
                },
              ]}>
              {translate('agency/broker')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => (SetAccountType('employee'), GoToWellcome())}
            style={{
              padding: 5,
              backgroundColor: '#3680E1',
              borderWidth: 1,
              borderRadius: 10,
              borderColor: '#3EC6FF',
            }}>
            <Text
              style={[
                textStyles.text_regular,
                {
                  textAlignVertical: 'center',
                  alignSelf: 'center',
                  color: 'white',
                  textTransform: 'capitalize',
                },
              ]}>
              {translate('employee')}
            </Text>
          </TouchableOpacity>
        </View>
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
                    <Text>{lang.name}</Text>
                  </TouchableOpacity>
                );
              })}
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}
