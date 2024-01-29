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
  StyleSheet,
} from 'react-native';
import TopNavigationBar from '../../../components/TopNavigation/TopNavigationBar';
import TopFilterMenu from '../../../components/Menu/TopFilterMenu';
import {color, textStyles} from '../../../styles/Styles';
import PercentData from '../../../components/PercentBar/PercentData';
import {scale} from 'react-native-size-matters';
import {PreferenceContext} from '../../../Hooks/useContext/Preference';
import Dashboard from './homeComponents/DashBoard';
import Employees from './homeComponents/Employees';
import Companies from './homeComponents/Companies';
const screenWidth = Dimensions.get('window').width;
const screenHeight = Dimensions.get('window').height;

function Home({navigation}) {
      const [filter, setFilter] = useState('overview');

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
      
  return (
    <View style={[{flex: 1, backgroundColor: color.white}]}>
      <TopNavigationBar />
      <View style={[{backgroundColor: color.white, flex: 1}]}>
        <TopFilterMenu
          items={['overview', 'companies', 'employees']}
          onSelect={val => setFilter(val)}
          background={color.primary}
          theme={'primary'}
        />
        {/* <ScrollView contentContainerStyle={[{backgroundColor:'red'}]}> */}
        <View style={[{paddingHorizontal: 20}]}>
          {filter && filter == 'overview' ? (
            <Dashboard navigation={navigation} AccountInfo={AccountInfo}/>
          ) : null}
          {filter && filter == 'companies' ? <Companies /> : null}

          {filter && filter == 'employees' ? <Employees /> : null}
        </View>
        {/* </ScrollView> */}
      </View>
    </View>
  );
}

export default Home;
