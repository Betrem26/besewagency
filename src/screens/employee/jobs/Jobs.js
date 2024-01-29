import React, {useContext, useState} from 'react';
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

 function Jobs({navigation}) {
  const [mode, setMode] = React.useState('EC');
  const [locale, setLocale] = React.useState('AMH');
  const [selectedDate, setSelectedDate] = React.useState();
  const [checked, setChecked] = React.useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [showpop, setShowPop] = useState(false);
  const nav = useNavigation();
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
     job_type: 'Full Time',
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
const {translate}=useContext(PreferenceContext)

  const [search, setSearch] = useState('');
  const [jobAddModal, setjobAddModal] = useState(false);

    const [filter, setFilter] = useState('all');
  return (
    <View

      style={{backgroundColor: 'white', flex: 1}}>
      <TransparentNav
        title={'jobs'}
        rightBtns={
          <View style={[{flexDirection: 'row', gap: 15, alignItems: 'center'}]}>
           
            {/* <TouchableOpacity
              onPress={() => navigation.navigate('post')}
              style={[{alignItems: 'center'}]}>
              <FontAwesome name="send" size={24} color={color.primary} />
              <Text
                style={[
                  textStyles.text_regular_gray,
                  {fontSize: scale(12), textTransform: 'capitalize'},
                ]}>
                {translate('post')}
              </Text>
            </TouchableOpacity> */}

            <TouchableOpacity
              style={[{alignItems: 'center'}]}
              onPress={() => {
                // navigation.navigate('add-vacancy')        
                navigation.navigate('add-vacancy-details')        
              }}>
              <AntDesign
                name="plus"
                size={scale(24)}
                color={color.primary}
              />
              {/* <Text
                style={[
                  textStyles.text_regular_gray,
                  {fontSize: scale(12), textTransform: 'capitalize'},
                ]}>
                Add
              </Text> */}
            </TouchableOpacity>
          </View>
        }
      />
      <View style={[{paddingHorizontal: 20, paddingVertical: 10}]}>
        {/* <SearchBar
          search={search}
          setSearch={setSearch}
          placeholder={'Search for Job'}
        />
        <View style={[{paddingVertical: 10}]}>
          <TopFilterMenu
            items={['all', 'posted', 'not_posted', 'verified']}
            onSelect={val => setFilter(val)}
          />
        </View> */}
        <ScrollView
          contentContainerStyle={[{paddingBottom: 150}]}
          showsVerticalScrollIndicator={false}>
      
          {filter == 'all' ? (
            <JobCard JobDetail={All} navigation={navigation}/>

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
                setshowAddModal(false), navigation.navigate('addJob');

              }}>
              <FontAwesome name="file-text" size={24} color={color.primary} />
              <Text style={[textStyles.text_regular, styles.bottomBtnText]}>
                vacancy
              </Text>
            </TouchableOpacity>
            {/* <TouchableOpacity
              style={styles.bottomBtn}
              onPress={() => {
          navigation.navigate('add-Job-only');
              }}>
              <FontAwesome name="suitcase" size={24} color={color.primary} />
              <Text style={[textStyles.text_regular, styles.bottomBtnText]}>
                job
              </Text>
            </TouchableOpacity> */}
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
        modalVisible={jobAddModal}
        setModalVisible={setjobAddModal}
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
              <View>
                <FilterInput
                  label={'job_title'}
                  handleValueChange={handleValueChange}
                  value={jobData.job_title}
                  data={['accountant', 'cleaner', 'hair_dresser']}
                  error={inputError?.job_title}
                />
              </View>
              <CustomDropDown
                currentSelected={jobData.job_catagory}
                label={'job_catagory'}
                data={[
                  {name: 'engineering'},
                  {name: 'accounting'},
                  {name: 'construction'},
                  {name: 'hospitallity'},
                  {name: 'hotel'},
                  {name: 'factory'},
                  {name: 'fashion'},
                  {name: 'sales_and_marketing'},
                  {name: 'other'},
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
              <View>
                <FilterInput
                  label={'company'}
                  handleValueChange={handleValueChange}
                  value={jobData.company}
                  data={[
                    'Awash bank',
                    'Abyssinya bank',
                    'bt trading',
                    'nyala insurance',
                  ]}
                  error={inputError?.company}
                />
              </View>
              <FilterInput
                label={'working_location'}
                handleValueChange={handleValueChange}
                placeholder={'enter_here'}
                value={jobData.working_location}
                data={['addis_abeba', 'jimma', 'bole', 'kazanchis']}
                error={inputError?.working_location}
              />
              <CustomTextInput
                label={'dead line'}
                placeholder={'enter_here'}
                paddingVertical={5}
                keyboardType={'phone-pad'}
                input={jobData.deadline}
                setInput={text => {
                  setJobData({...jobData, deadline: text}),
                    setinputError({
                      ...inputError,
                      deadline: '',
                    });
                }}
                error={inputError?.appplicants_needed}
              />
            </ScrollView>
            <Button
              label={'Submit'}
              btnBG={color.primary}
              textcolor={color.white}
              onPress={() => {
                Alert.alert('Job Added'), setjobAddModal(true);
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
    borderBottomWidth:3,
    alignItems: 'center',
    wiidth: 'fit-centent',
    borderRadius: 10,
    padding: 10,
    borderColor: color.primary,
    width:130
  },
  bottomBtnText:{
   color:color.primary,
   textTransform:'capitalize'
  }
});
export default Jobs