import React, { useContext, useEffect, useState } from 'react';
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
import FastImage from '../../../components/image/FastImage';
// import CompanyCard from '../../../components/Cards/Companies/CompanyCard';
// import * as Location from "expo-location";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";




function CompanyDetails({ navigation, route }) {
  const { translate } = useContext(PreferenceContext);
  const [filter, setFilter] = useState('add_jobs');
  const width = Dimensions.get('window').width
  const companies = [
    {
      id: 1,
      company_id: 1,
      address: 'yeka, addis ababa',
      status: 'paid',
      vacancies: '10',
      image: 'https://static.flight-report.com/media/compagnie/ET_150px.png',
      company: 'ethiopian airlines',
    },
    {
      id: 2,
      company_id: 2,
      address: 'bole, addis ababa',
      status: 'pending payment',
      vacancies: '15',
      image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSIUE5GgrqSQV0DrxDKXSxX_6yMXmAs2hl_NCJjb2QvSA&s',
      company: 'gift real estate',
    },
    {
      id: 3,
      company_id: 1,
      address: 'yeka, addis ababa',
      status: 'paid',
      vacancies: '10',
      image: 'https://static.flight-report.com/media/compagnie/ET_150px.png',
      company: 'ethiopian airlines',
    },
  ];
  const selectedCompany = route?.params?.item

  useEffect(()=>
  {
    if(filter=='commission'){
      // console.log("first")
      navigation.navigate('commission')
    }
  })
  return (
    <View style={[{ flex: 1 }]}>
      <TransparentNav back={true} backLabel={'company_details'} />
      <ScrollView style={[{ backgroundColor: color.white }]}>
        <View style={[{ paddingHorizontal: 20 }]}>
          <View
            style={[
              {
                alignItems: 'center',
                justifyContent: 'center',
                padding: 20
              },
            ]}>
            <FastImage
              image={{ uri: selectedCompany.image }}
              // image={require('../../../../assets/images/AirlinesLogo.png')}
              width={(width) / 4}
              height={(width) / 4}
            />

            <View style={[{ flexDirection: 'row', gap: 5 }]}>
              <Text style={[textStyles.text_Bold, {}]}>Ethiopian Airlines</Text>
              <AntDesign name="checkcircle" size={20} color="green" />
            </View>
          </View>


          <View>
            <View
              style={[{ flexDirection: 'row', justifyContent: 'space-between' }]}>
              <Text
                style={[
                  textStyles.text_regular_gray,
                  { textTransform: 'capitalize' },
                ]}>
                {translate('location')}
              </Text>
              <View style={[{ width: scale(70) }]}>
                <Button
                  label={'view_map'}
                  paddingHorizontal={1}
                  height={scale(22)}
                  onPress={() => navigation.navigate('map')}
                />
              </View>
              {/* <Text
              style={[
                textStyles.text_regular,
                {textTransform: 'capitalize', color: 'green'},
              ]}>
              {selectedCompany.location}
              {translate('View Mapssssss')}
            </Text> */}
            </View>
            <View
              style={[{ flexDirection: 'row', justifyContent: 'space-between' }]}>
              <Text
                style={[
                  textStyles.text_regular_gray,
                  { textTransform: 'capitalize' },
                ]}>
                {translate('phone_number')}
              </Text>
              <Text
                style={[
                  textStyles.text_regular,
                  { textTransform: 'capitalize', color: 'green' },
                ]}>
                {selectedCompany.phone_number}

              </Text>
            </View>

            <View
              style={[{ flexDirection: 'row', justifyContent: 'space-between' }]}>
              <Text
                style={[
                  textStyles.text_regular_gray,
                  { textTransform: 'capitalize' },
                ]}>
                city
              </Text>
              <Text
                style={[textStyles.text_regular, { textTransform: 'capitalize' }]}>
                {selectedCompany.city}
              </Text>
            </View>
            <View
              style={[{ flexDirection: 'row', justifyContent: 'space-between' }]}>
              <Text
                style={[
                  textStyles.text_regular_gray,
                  { textTransform: 'capitalize' },
                ]}>
                region
              </Text>
              <Text
                style={[textStyles.text_regular, { textTransform: 'capitalize' }]}>
                {selectedCompany.region}
              </Text>
            </View>
          </View>
        </View>
        <Text
          style={[
            textStyles.text_regular,
            { backgroundColor: color.white_primary, padding: 5, fontSize: 20, paddingHorizontal: 20 },
          ]}>
          Jobs
        </Text>
        <TopFilterMenu
          items={['add_jobs', 'drafts', 'commission']}
          onSelect={val => setFilter(val)}
          bottomBorder={true}
        />
        {companies && companies.map((item) => {
          return (
            <View key={item.id}>
              <CompanyCard
                address={item.address}
                status={item.status}
                vacancies={item.vacancies}
                image={item.image}
                company={item.company}
                onPress={() => navigation.navigate('company-details', { item })}
              />
            </View>
          );
        })}

      </ScrollView>
    </View>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  map: {
    width: "100%",
    height: "100%",
  },
});
export default CompanyDetails;
