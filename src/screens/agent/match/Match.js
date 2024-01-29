import React, {useContext, useEffect, useState} from 'react';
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

import {useNavigation} from '@react-navigation/native';
import {Calendar} from 'react-native-ethiopian-calendar';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import Ionicons from 'react-native-vector-icons/Ionicons';

import Entypo from 'react-native-vector-icons/Entypo';
import AntDesign from 'react-native-vector-icons/AntDesign';

import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import SearchBar from '../../../components/search/SearchBar';
import TopFilterMenu from '../../../components/Menu/TopFilterMenu';
import JobCard from '../../../components/Cards/JobCard';
import {PreferenceContext} from '../../../Hooks/useContext/Preference';
import BottomModal from '../../../components/modal/BottomModal';
import CustomDropDown from '../../../components/Input/CustomDropDown';
import FilterInput from '../../../components/Input/FilterInput';
import CustomTextInput from '../../../components/Input/CustomTextInput';
import Button from '../../../components/Button/Button';


function Match({navigation}) {
 
  const [showAddModal, setshowAddModal] = useState(false);

  const All = [
    {
      id: 1,
      company_id: 1,
      job_id: 1,
      company: 'Global Services Inc.',
      job_catagory: 'Services',
      job_title: 'cleaner',
      job_location: 'Office',
      appplicants_needed: '10',
      job_type: 'Full Time',
      working_location: 'Addis Ababa',
      education_level: '10+',
      education: '',
      min_experience: '1',
      max_experience: '2',
      professional_skills: [],
      personal_skills: [],
      image: {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/75/Ethiopian_Airlines_Logo.svg/570px-Ethiopian_Airlines_Logo.svg.png?20211007223757',
      },

      company_keywords: [],
      applicant_keywords: [],
      company_background: '',
      min_salary: '5000',
      max_salary: '10000',
      deadline: 'Nov 10',
      isInterviewd: true,
      payment_type: 'monthly',
      currency: 'ETB',
      verified: false,
      verified: [
        {status: true},
        {verfied_date: 'nov 10'},
        {reference: 'REF:00000125412'},
        {verified_by: 'jsdhv2565g65fg656g56fn5g1n6g16fn16g51n651g6n5f'},
      ],
      //  verified: false,

      posted: true,
      description:
        'Customer service representatives help customers with complaints and questions, give customers information about products and services, take orders, and process returns. By helping customers understand the product and answering questions about their reservations, they are sometimes seen as having a role in sales.',
      contact: '+251955446688',
    },
    {
      id: 1,
      company_id: 1,
      job_id: 1,
      company: 'Awash Bank',
      job_catagory: 'Services',
      job_title: 'Customer Service Representative',
      job_location: 'Office',
      appplicants_needed: '10',
      job_type: 'Full Time',
      working_location: 'Addis Ababa',
      education_level: 'degree',
      education: '',
      min_experience: '',
      max_experience: '',
      professional_skills: [],
      personal_skills: [],
      image: {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/3/33/Awash_International_Bank.png',
      },

      company_keywords: [],
      applicant_keywords: [],
      company_background: '',
      min_salary: '1000',
      max_salary: '',
      deadline: 'Nov 10',
      isInterviewd: true,
      payment_type: 'month',
      currency: 'ETB',
      verified: false,
      posted: true,
      description:
        'Customer service representatives help customers with complaints and questions, give customers information about products and services, take orders, and process returns. By helping customers understand the product and answering questions about their reservations, they are sometimes seen as having a role in sales.',
    },
    {
      id: 1,
      company_id: 2,
      job_id: 1,
      company: 'Ethio electric power',
      job_catagory: 'Services',
      job_title: 'marketing manager',
      job_location: 'Office',
      appplicants_needed: '10',
      job_type: {name: 'full_time'},
      working_location: 'bahir dar',
      education_level: 'masters',
      education: '',
      min_experience: '3',
      max_experience: '',
      professional_skills: [],
      personal_skills: [],
      image: {
        uri: 'https://upload.wikimedia.org/wikipedia/en/thumb/7/7a/Ethiopian_Electric_Power.svg/1200px-Ethiopian_Electric_Power.svg.png',
      },

      company_keywords: [],
      applicant_keywords: [],
      company_background: '',
      min_salary: '10000',
      max_salary: '',
      deadline: 'Nov 10',
      isInterviewd: true,
      payment_type: 'month',
      currency: 'ETB',
      verified: false,
      posted: true,
      description:
        'Customer service representatives help customers with complaints and questions, give customers information about products and services, take orders, and process returns. By helping customers understand the product and answering questions about their reservations, they are sometimes seen as having a role in sales.',
      contact: '+251955446688',
    },
    {
      id: 1,
      company_id: 2,
      job_id: 1,
      company: 'Teme agency',
      job_catagory: 'Services',
      job_title: 'accountant',
      job_location: 'Office',
      appplicants_needed: '10',
      job_type: 'Full Time',
      working_location: 'Addis Ababa',
      education_level: 'any',
      education: '',
      min_experience: '',
      max_experience: '',
      professional_skills: [],
      personal_skills: [],
      image: {
        uri: 'https://rest.techbehemoths.com/storage/images/users/main/baroktech-logo-631841e4ae9ab-x2.png',
      },

      company_keywords: [],
      applicant_keywords: [],
      company_background: '',
      min_salary: '1000',
      max_salary: '',
      deadline: 'Nov 10',
      isInterviewd: true,
      payment_type: 'month',
      currency: 'ETB',
      verified: false,
      posted: true,
      description:
        'Customer service representatives help customers with complaints and questions, give customers information about products and services, take orders, and process returns. By helping customers understand the product and answering questions about their reservations, they are sometimes seen as having a role in sales.',
      contact: '+251955446688',
    },
    {
      id: 1,
      company_id: 2,
      job_id: 1,
      company: 'commercial bank',
      job_catagory: 'Services',
      job_title: 'accountant',
      job_location: 'Office',
      appplicants_needed: '10',
      job_type: 'Full Time',
      working_location: 'Addis Ababa',
      education_level: 'any',
      education: '',
      min_experience: '',
      max_experience: '',
      professional_skills: [],
      personal_skills: [],
      image: {
        uri: 'https://www.ethiopiatrustfund.org/wp-content/uploads/2018/09/cbe-logo.png',
      },

      company_keywords: [],
      applicant_keywords: [],
      company_background: '',
      min_salary: '1000',
      max_salary: '',
      deadline: 'Nov 10',
      isInterviewd: true,
      payment_type: 'month',
      currency: 'ETB',
      verified: false,
      posted: true,
      description:
        'Customer service representatives help customers with complaints and questions, give customers information about products and services, take orders, and process returns. By helping customers understand the product and answering questions about their reservations, they are sometimes seen as having a role in sales.',
      contact: '+251955446688',
    },
  ];

  const [jobData, setJobData] = useState({
    company: '',
    job_catagory: '',
    job_title: '',
    job_location: '',
    appplicants_needed: '',
    job_type: '',
    working_location: '',

    education_level: '',
    education: '',
    min_experience: '',
    max_experience: '',
    professional_skills: [],
    personal_skills: [],

    company_keywords: [],
    applicant_keywords: [],
    company_background: '',
    min_salary: '',
    max_salary: '',
    deadline: '',
  });

  const [inputError, setinputError] = useState({
    job_catagory: '',
    job_title: '',
    job_location: '',
    appplicants_needed: '',
    job_type: '',
    working_location: '',

    education_level: '',
    education: '',
    min_experience: '',
    max_experience: '',
    professional_skills: '',
    personal_skills: '',

    company_keywords: [],
    applicant_keywords: [],
    company_background: '',
    min_salary: '',
    max_salary: '',
    deadline: new Date(),
  });
  const handleValueChange = (label, value) => {
    setJobData({
      ...jobData,
      [label]: value,
    });
    setinputError({
      ...inputError,
      [label]: '',
    });
  };
  const {translate} = useContext(PreferenceContext);
  const [search, setSearch] = useState('');
  // const [jobAddModal, setjobAddModal] = useState(false);
  const [filter, setFilter] = useState('all');
   const [showFilterModal, setShowFilterModal] = useState(false);
const [date, setDate] = useState(new Date());
const [open, setOpen] = useState(false);
const [selectedDate, setSelectedDate] = useState('');

const dateText=(date)=>{
  const dateText=date?.getDate() + '/' + date?.getMonth()+1 + '/' + date?.getFullYear();
  setSelectedDate(dateText);
   return dateText;
}
useEffect(() => {
  dateText(date);
}, [date]);
// console.log(dateText(date));
console.log(selectedDate);

  return (
    <View
      contentContainerStyle={{}}
      style={{backgroundColor: 'white', flex: 1}}>
      <TransparentNav title={'match'} />
      <View style={[{paddingHorizontal: 0, paddingVertical: 10}]}>
        <View style={[{paddingHorizontal: 20, paddingVertical: 10}]}>
          <SearchBar
            search={search}
            setSearch={setSearch}
            placeholder={'Search for Job'}
            showFilter={() => setShowFilterModal(true)}
          />
        </View>
        <View style={[{paddingVertical: 10}]}>
          <TopFilterMenu
            items={['ready', 'filtered', 'matched']}
            onSelect={val => setFilter(val)}
            bottomBorder={true}
          />
        </View>
        <ScrollView
          contentContainerStyle={[{paddingBottom: 150, paddingHorizontal: 20}]}
          showsVerticalScrollIndicator={false}>
          {filter == 'ready' ? (
            <JobCard
              JobDetail={All}
              navigation={navigation}
              match={() => navigation.navigate('match-ksa')}
            />
          ) : null}
          {filter == 'filtered' ? (
            <JobCard
              JobDetail={All.filter(item => item.posted == true)}
              navigation={navigation}
              match={() => navigation.navigate('match-ksa')}
            />
          ) : null}
          {filter == 'matched' ? (
            <JobCard
              JobDetail={All.filter(item => item.posted == false)}
              navigation={navigation}
              match={() => navigation.navigate('match-ksa')}
            />
          ) : null}
        </ScrollView>
      </View>

      <BottomModal
        modalVisible={showAddModal}
        setModalVisible={setshowAddModal}
        innerModal={
          <View
            style={[
              {
                backgroundColor: 'white',
                borderTopLeftRadius: 20,
                borderTopRightRadius: 20,
                padding: 20,
                flexDirection: 'row',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: 10,
              },
            ]}>
            <TouchableOpacity
              style={styles.bottomBtn}
              onPress={() => {
                // setshowAddModal(false), navigation.navigate('postjob');
                setshowAddModal(false), navigation.navigate('add-vacancy');
              }}>
              <FontAwesome name="file-text" size={24} color={color.primary} />
              <Text style={[textStyles.text_regular, styles.bottomBtnText]}>
                vacancy
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.bottomBtn}
              // onPress={() => {
              //   setjobAddModal(true);
              // }}
              onPress={() => {
                navigation.navigate('add-Job-only');
              }}>
              <FontAwesome name="suitcase" size={24} color={color.primary} />
              <Text style={[textStyles.text_regular, styles.bottomBtnText]}>
                job
              </Text>
            </TouchableOpacity>
            {/* <TouchableOpacity
              style={styles.bottomBtn}
              onPress={() => {
                setshowAddModal(false), navigation.navigate('add-employee');
              }}>
              <Ionicons name="person" size={24} color={color.primary} />
              <Text style={[textStyles.text_regular, styles.bottomBtnText]}>
                employee
              </Text>
            </TouchableOpacity> */}
          </View>
        }
      />

      <BottomModal
        modalVisible={showFilterModal}
        setModalVisible={setShowFilterModal}
        innerModal={
          <View
            style={[
              {
                backgroundColor: 'white',
                borderTopLeftRadius: 20,
                borderTopRightRadius: 20,
                padding: 20,

                justifyContent: 'flex-end',
                gap: 10,
              },
            ]}>
            <ScrollView
              contentContainerStyle={[
                {
                  backgroundColor: 'white',
                  borderTopLeftRadius: 20,
                  borderTopRightRadius: 20,
                  padding: 20,

                  justifyContent: 'flex-end',
                  gap: 10,
                },
              ]}>
              <CustomDropDown
                currentSelected={jobData.job_catagory}
                label={'company'}
                data={[
                  {name: 'Ethio telecom'},
                  {name: 'awash bank'},
                  {name: 'mafi mall'},
                  {name: 'shoa supermarket'},
                  {name: 'taza plaza'},
                  {name: 'wasa security'},
                  {name: 'fit sport'},
                ]}
                value={jobData.job_catagory}
                setSelected={input => {
                  setJobData({...jobData, job_catagory: input});
                  setinputError({
                    ...inputError,
                    job_catagory: '',
                  });
                }}
                error={inputError?.job_catagory}
              />
              {/* <TouchableOpacity onPress={() => setOpen(true)} style={[{}]}>
                <Text>{selectedDate}</Text>
              </TouchableOpacity> */}
              <Text
                style={[
                  textStyles.text_regular_gray,
                  {textTransform: 'capitalize'},
                ]}>
                {translate('date')}
              </Text>
              <Button
                theme={'secondary'}
                btnBG={color.textGray}
                outlineColor={color.outline}
                label={selectedDate}
                onPress={() => setOpen(true)}
              />
              {/* <DatePicker
                mode="date"
                modal
                open={open}
                date={date}
                onConfirm={date => {
                  setOpen(false);
                  setDate(date);
                }}
                onCancel={() => {
                  setOpen(false);
                }}
              /> */}

              <FilterInput
                label={'matching_type'}
                handleValueChange={handleValueChange}
                placeholder={'enter_here'}
                value={jobData.working_location}
                data={['knowledge', 'behaviour', 'skill', 'no_matching']}
                error={inputError?.working_location}
              />
            </ScrollView>
            <Button
              label={'apply_filter'}
              btnBG={color.primary}
              textcolor={color.white}
              onPress={() => {
                setShowFilterModal(false);
              }}
            />
          </View>
        }
      />
    </View>
  );
}
const styles = StyleSheet.create({
  bottomBtn: {
    borderWidth: 1,
    borderBottomWidth: 3,
    alignItems: 'center',
    wiidth: 'fit-centent',
    borderRadius: 10,
    padding: 10,
    borderColor: color.primary,
    width: 130,
  },
  bottomBtnText: {
    color: color.primary,
    textTransform: 'capitalize',
  },
});
export default Match;
