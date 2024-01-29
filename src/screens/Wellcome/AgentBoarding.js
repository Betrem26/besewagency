import {React, useState} from 'react';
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
import IntroScreen from '../../components/intro/IntroScreen';
import Button from '../../components/Button/Button'
import { color } from '../../styles/Styles';
const screenWidth = Dimensions.get('window').width;
const screenHeight = Dimensions.get('window').height;

export default function AgentBoarding({navigation}) {


  const [stage, setstage] = useState(0);

  const [isFirst, setFirst] = useState(true);
  const [isSecond, setSecond] = useState(true);
  const [isThird, setThird] = useState(true);
  const firstN = () => {
    setFirst(false);
    setSecond(true);
    setThird(false);
  };
  const secondN = () => {
    setFirst(false);
    setSecond(false);
    setThird(true);
  };
  const thirdN = () => {
    navigation.navigate('choose');
  };
  const firstScreen = () => {
    return (
      <View style={[{flex:1, backgroundColor:'red'}]}>
        <Image
          style={{
            width: '100%',
            
            // flex: 1,
            alignSelf: 'center',
            // marginTop: screenHeight / 3.3,
          }}
          source={require('../../assets/images/G1.png')}
        />
        <Text style={{fontSize: 18, alignSelf: 'center', marginTop: 50}}>
          Create your professional profile.
        </Text>
        <TouchableOpacity
          style={{
            marginTop: 75,
            width: 250,
            height: 48,
            backgroundColor: '#3680E1',
            alignSelf: 'center',
            borderWidth: 1,
            borderRadius: 10,
            borderColor: '#3EC6FF',
          }}
          onPress={firstN}>
          <Text
            style={{
              flex: 1,
              textAlignVertical: 'center',
              alignSelf: 'center',
              color: 'white',
            }}>
            Next
          </Text>
        </TouchableOpacity>
      </View>
    );
  };
  const secondScreen = () => {
    return (
      <View>
        <Image
          style={{
            width: 223,
            height: 216,
            flex: 1,
            alignSelf: 'center',
            marginTop: screenHeight / 3.3,
          }}
          source={require('../../assets/images/G2.png')}
        />
        <Text style={{fontSize: 18, alignSelf: 'center', marginTop: 50}}>
          Add and handle candidates.
        </Text>
        <TouchableOpacity
          style={{
            marginTop: 75,
            width: 250,
            height: 48,
            backgroundColor: '#3680E1',
            alignSelf: 'center',
            borderWidth: 1,
            borderRadius: 10,
            borderColor: '#3EC6FF',
          }}
          onPress={secondN}>
          <Text
            style={{
              flex: 1,
              textAlignVertical: 'center',
              alignSelf: 'center',
              color: 'white',
            }}>
            Next
          </Text>
        </TouchableOpacity>
      </View>
    );
  };
  const thirdScreen = () => {
    return (
      <View>
        <Image
          style={{
            width: 223,
            height: 216,
            flex: 1,
            alignSelf: 'center',
            marginTop: screenHeight / 3.3,
          }}
          source={require('../../assets/images/G2.png')}
        />
        <Text style={{fontSize: 18, alignSelf: 'center', marginTop: 50}}>
          Post a job.
        </Text>
        <TouchableOpacity
          style={{
            marginTop: 75,
            width: 250,
            height: 48,
            backgroundColor: '#3680E1',
            alignSelf: 'center',
            borderWidth: 1,
            borderRadius: 10,
            borderColor: '#3EC6FF',
          }}
          onPress={thirdN}>
          <Text
            style={{
              flex: 1,
              textAlignVertical: 'center',
              alignSelf: 'center',
              color: 'white',
            }}>
            Done
          </Text>
        </TouchableOpacity>
      </View>
    );
  };
const IntroData = [
  {
    image: require('../../assets/images/G1.png'),
    title: 'create_your_professional_profile',
    text: 'create_your_profile_and_manage_candidates,_jobs_and_employees',
  },
  {
    image: require('../../assets/images/G2.png'),
    title: 'manage_jobs',
    text: 'manage_your_jobs,_keep_track of applications, verify jobs, and stay organized throughout the hiring process',
  },
  {
    image: require('../../assets/images/G3.png'),
    title: 'add_and_handle_candidates',
    text: 'Manage your jobs, keep track of applications, verify jobs, and stay organized throughout the hiring process',
  },
  {
    image: require('../../assets/images/G4.png'),
    title: 'post_job',
    text: 'Post your job and attract top candidates for your clients',
  },
  {
    image: require('../../assets/images/G5.png'),
    title: 'manage_employee',
    text: 'Add employees, track employee’s performance',
  },
];
console.log(stage);
  return (
    // <ScrollView style={{backgroundColor: 'white',}}>
    //   {isFirst
    //     ? firstScreen()
    //     : isSecond
    //     ? secondScreen()
    //     : isThird
    //     ? thirdScreen()
    //     : ''}
    // </ScrollView>
    <View
      style={[
        {
          flex: 1,
          justifyContent: 'space-between',
          backgroundColor: color.light_primary,
        },
      ]}>
      <IntroScreen data={IntroData[stage]} />
      <View style={[{padding: 20}]}>
        <Button
          label={'Next'}
          btnBG={color.primary}
          textcolor={'white'}
          onPress={() =>{ IntroData.length-1 > stage
            ? setstage(stage + 1)
            : navigation.navigate('choose');}}
        />
      </View>
    </View>
  );
}
