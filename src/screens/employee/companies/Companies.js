import React, { useContext, useState } from 'react';
import {
  View,
  Image,
  Modal,
  ScrollView,
  Pressable,
  TextInput,
  Dimensions,
  TouchableOpacity,
  Text,
  TouchableWithoutFeedback,
  StyleSheet,
  Alert,
} from 'react-native';
const screenWidth = Dimensions.get('window').width;
const screenHeight = Dimensions.get('window').height;
// import { IndexPath, Layout, Select, SelectItem ,Radio, RadioGroup,Toggle} from '@ui-kitten/components';
import Input from '../../../components/Input/Input';
import { useNavigation } from '@react-navigation/native';
import { Calendar } from 'react-native-ethiopian-calendar';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

import Ionicons from 'react-native-vector-icons/Ionicons';

import Entypo from 'react-native-vector-icons/Entypo';
import AntDesign from 'react-native-vector-icons/AntDesign';

import { color, textStyles } from '../../../styles/Styles';
import { scale } from 'react-native-size-matters';
import SearchBar from '../../../components/search/SearchBar';
import TopFilterMenu from '../../../components/Menu/TopFilterMenu';
import JobCard from '../../../components/Cards/JobCard';
import { PreferenceContext } from '../../../Hooks/useContext/Preference';
import BottomModal from '../../../components/modal/BottomModal';
import CustomDropDown from '../../../components/Input/CustomDropDown';
import FilterInput from '../../../components/Input/FilterInput';
import CustomTextInput from '../../../components/Input/CustomTextInput';
import Button from '../../../components/Button/Button';
import CompanyCard from '../../../components/Cards/Companies/CompanyCard';
// import CompanyCard from '../../../components/Cards/Companies/CompanyCard';


function Companies({ navigation }) {
  const { translate } = useContext(PreferenceContext);
  const companies = [
    {
      id: 1,
      company_id: 1,
      address: 'yeka, addis ababa',
      status: 'paid',
      vacancies: '10',
      // image: {
      //   uri: 'https://static.flight-report.com/media/compagnie/ET_150px.png',
      // },
      image: 'https://static.flight-report.com/media/compagnie/ET_150px.png',
      company: 'ethiopian airlines',
      location: "",
      phone_number: '+25192514253',
      city: 'addis ababa',
      region: 'addis ababa',
    },
    {
      id: 2,
      company_id: 2,
      address: 'bole, addis ababa',
      status: 'pending payment',
      vacancies: '15',
      image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSIUE5GgrqSQV0DrxDKXSxX_6yMXmAs2hl_NCJjb2QvSA&s',
      company: 'gift real estate',
      location: "",
      phone_number: '+25192514253',
      city: 'addis ababa',
      region: 'addis ababa',
    },
    {
      id: 3,
      company_id: 1,
      address: 'yeka, addis ababa',
      status: 'paid',
      vacancies: '10',
      image: 'https://static.flight-report.com/media/compagnie/ET_150px.png',
      company: 'ethiopian airlines',
      location: "",
      phone_number: '+25192514253',
      city: 'addis ababa',
      region: 'addis ababa',
    },
  ];

  return (
    <View style={[{ flex: 1 }]}>
      <TransparentNav
        title={'companies'}
        rightBtns={
          <View style={[{ flexDirection: 'row', gap: 15, alignItems: 'center' }]}>
            <TouchableOpacity
              style={[{ alignItems: 'center' }]}
              onPress={() => {
                navigation.navigate('add-new-employer')
              }}>
              <AntDesign name="plus" size={scale(24)} color={color.primary} />
              <Text
                style={[
                  textStyles.text_regular_gray,
                  { fontSize: scale(12), textTransform: 'capitalize' },
                ]}>
                Add
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => navigation.navigate('invoice')}
              style={[{ alignItems: 'center' }]}>
              <MaterialIcons
                name="receipt-long"
                size={24}
                color={color.primary}
              />
              <Text
                style={[
                  textStyles.text_regular_gray,
                  { fontSize: scale(12), textTransform: 'capitalize' },
                ]}>
                {translate('invoices')}
              </Text>
            </TouchableOpacity>
          </View>
        }
      />
      <View style={[{ backgroundColor: color.white, flex: 1 }]}>
        <ScrollView contentContainerStyle={[{}]}>
          {companies && companies.map((item) => {
            return (
              <CompanyCard
                address={item.address}
                status={item.status}
                vacancies={item.vacancies}
                image={item.image}
                company={item.company}
                onPress={() => navigation.navigate('company-details', { item })}
              />
            );
          })}
{/* <Button
label={'test'}
onPress={()=>navigation.navigate('drag')}/> */}
        </ScrollView>
      </View>
    </View>
  );
}

export default Companies;
