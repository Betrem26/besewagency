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
  ActivityIndicator,
} from 'react-native';
const screenWidth = Dimensions.get('window').width;
const screenHeight = Dimensions.get('window').height;
// import { IndexPath, Layout, Select, SelectItem ,Radio, RadioGroup,Toggle} from '@ui-kitten/components';
import Input from '../../../components/Input/Input';
import Interview from './Interview';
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
import Fontisto from 'react-native-vector-icons/Fontisto';
// import REACT_NATIVE_GET_VACANCIES from @env
import {REACT_NATIVE_GET_VACANCIES} from '@env';

function Jobs({navigation}) {
  const [mode, setMode] = React.useState('EC');
  const [locale, setLocale] = React.useState('AMH');
  const [selectedDate, setSelectedDate] = React.useState();
  const [checked, setChecked] = React.useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [showpop, setShowPop] = useState(false);
  const nav = useNavigation();
  const [showInteviewPop, setShowInterviewPop] = useState(false);
  const [showCalanderpop, setShowCalanderPop] = useState(false);
  const [showAddModal, setshowAddModal] = useState(false);
  const [vacancies, setvacancies] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // if (isLoading === true) {
  //   return (
  //     <View
  //       style={{
  //         flex: 1,
  //         justifyContent: 'center',
  //         alignItems: 'center',
  //         backgroundColor: 'transparent',
  //       }}>
  //       <ActivityIndicator size="large" color={color.primary} />
  //     </View>
  //   );
  // }
console.log(isLoading);
  const CalendarPopUp = () => {
    return (
      <View>
        <Modal
          transparent={true}
          onRequestClose={() => {
            setShowCalanderPop(false);
          }}>
          <Pressable
            onPress={event =>
              event.target == event.currentTarget && setShowCalanderPop(false)
            }
            style={{flex: 1, justifyContent: 'center'}}>
            <View
              style={{
                // width: screenWidth / 1.1,
                alignSelf: 'center',
                position: 'relative',

                height: 300,
              }}>
              <Calendar
                hideHeaderButtons={true}
                mode={mode}
                onDatePress={date => {
                  setShowCalanderPop(false);

                  setSelectedDate(date);
                }}
                onModeChange={selectedMode => setMode(selectedMode)}
                onLanguageChange={lang => setLocale(lang)}
                locale={locale}
                theme={{
                  switchButtonColor: '#f27f22',
                  arrowColor: '#3c6791',
                  selectedDayBackgroundColor: '#3c6791',
                  todayTextColor: '#FF6A22',
                }}
              />
            </View>
          </Pressable>
        </Modal>
      </View>
    );
  };

  useEffect(() => {
    const url = REACT_NATIVE_GET_VACANCIES;
    fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        // Add other headers if needed
      },
    })
      .then(response => {
          
        if (!response.ok) {
          throw new Error(`HTTP error! Status: ${response.status}`);
        }
        return response.json();
      })
      .then(data => {
        setIsLoading(false);
        setvacancies(data);

        // console.log(data);
        // Handle the JSON response
      })
      .catch(error => {
        // Handle errors
        setIsLoading(false);

        console.error('Error:', error);
      });
    // if (userInfo.agency_name == 'E') {
    //   console.log("object");
    //   navigation.navigate('employee');
    // } else {
    //   navigation.navigate('home-stack');
    // }
  }, []);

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

  const InterviewPopUp = () => {
    return (
      <View>
        <Modal
          transparent={true}
          onRequestClose={() => {
            setShowInterviewPop(false);
          }}>
          <Pressable
            onPress={event =>
              event.target == event.currentTarget && setShowInterviewPop(false)
            }
            style={{
              flex: 1,
              justifyContent: 'center',

              backgroundColor: '#30343F',
              opacity: 0.9,
            }}>
            <View
              style={{
                width: 286,
                height: 192,
                alignSelf: 'center',
                backgroundColor: 'white',
              }}>
              <Text
                style={{
                  alignSelf: 'center',
                  color: '#3680E1',
                  marginTop: 20,
                  fontSize: 16,
                }}>
                Interview
              </Text>
              <Text style={{alignSelf: 'center', marginTop: 14}}>
                The job requires an interview and the candidate is not
                interviewed
              </Text>
              <View
                style={{
                  alignSelf: 'center',
                  flexDirection: 'row',
                  marginTop: 20,
                }}>
                <TouchableOpacity
                  onPress={() => {
                    setShowInterviewPop(false);
                  }}
                  style={{
                    alignSelf: 'center',
                    width: 103,
                    height: 42,
                    marginTop: 10,
                    borderWidth: 1,
                    borderColor: '#3680E1',
                    borderRadius: 10,
                    marginBottom: 20,
                  }}>
                  <Text
                    style={{
                      color: '#3680E1',
                      textAlignVertical: 'center',
                      alignSelf: 'center',
                      flex: 1,
                      fontSize: 14,
                    }}>
                    Cancel
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    navigation.navigate('interview');
                    setShowInterviewPop(false);
                  }}
                  style={{
                    backgroundColor: '#3680E1',
                    alignSelf: 'center',
                    marginLeft: 20,
                    width: 103,
                    height: 42,
                    marginTop: 10,
                    borderWidth: 1,
                    borderColor: '#3680E1',
                    borderRadius: 10,
                    marginBottom: 20,
                  }}>
                  <Text
                    style={{
                      color: 'white',
                      textAlignVertical: 'center',
                      alignSelf: 'center',
                      flex: 1,
                      fontSize: 14,
                    }}>
                    Interview Now
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </Pressable>
        </Modal>
      </View>
    );
  };

  const popUp = () => {
    return (
      <View>
        <Modal
          transparent={true}
          onRequestClose={() => {
            setShowPop(false);
          }}>
          <Pressable
            onPress={event =>
              event.target == event.currentTarget && setShowPop(false)
            }
            style={{
              flex: 1,
              //    justifyContent: "center",
              justifyContent: 'flex-end',
              backgroundColor: '#30343F',
              opacity: 0.9,
            }}>
            <View
              style={{
                width: screenWidth,
                height: 307,
                backgroundColor: 'white',
                alignSelf: 'center',
                borderWidth: 1,
                borderTopEndRadius: 60,
                borderTopStartRadius: 60,
                borderColor: 'white',
                elevation: 2,
              }}>
              <Text style={{fontSize: 14, marginLeft: 30, marginTop: 40}}>
                Company
              </Text>
              <Select
                selectedIndex={selectedIndex}
                placeholder="Select"
                onSelect={index => setSelectedIndex(index)}
                style={{
                  width: 331,
                  marginTop: 10,
                  alignSelf: 'center',
                  marginBottom: 5,
                  backgroundColor: 'white',
                  borderColor: '#CDDFF7',
                  borderWidth: 2,
                }}>
                <SelectItem title="Company 1" />
                <SelectItem title="Company 2" />
              </Select>

              <Text style={{fontSize: 14, marginLeft: 30, marginTop: 10}}>
                Date
              </Text>
              <Input
                placeholder="Pick a date"
                disabled={true}
                accessoryRight={renderIconRightdate}
                style={{
                  width: 331,
                  height: 40,
                  elevation: 5,
                  marginTop: 10,
                  borderWidth: 1,
                  marginLeft: 27,
                  backgroundColor: 'white',
                  borderColor: '#CDDFF7',
                }}
              />

              <TouchableOpacity
                onPress={() => {
                  setShowPop(false);
                }}
                style={{
                  height: 37,
                  width: 191,
                  backgroundColor: '#3680E1',
                  marginTop: 40,
                  borderWidth: 1,
                  borderRadius: 10,
                  borderColor: '#3680E1',
                  marginRight: 10,
                  alignSelf: 'center',
                  marginBottom: 20,
                }}>
                <Text
                  style={{
                    flex: 1,
                    textAlignVertical: 'center',
                    alignSelf: 'center',
                    color: 'white',
                  }}>
                  Apply
                </Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Modal>
      </View>
    );
  };
  const renderIcon = props => (
    <TouchableWithoutFeedback>
      <Image
        style={{width: 16, height: 16}}
        source={require('../../../assets/images/se.png')}
      />
    </TouchableWithoutFeedback>
  );

  const renderIconRightdate = props => (
    <TouchableOpacity
      onPress={() => {
        setShowCalanderPop(true);
      }}>
      <Image
        style={{width: 16, height: 16}}
        source={require('../../../assets/images/cal.png')}
      />
    </TouchableOpacity>
  );

  const renderIconRight = props => (
    <TouchableOpacity
      onPress={() => {
        setShowPop(true);
      }}>
      <Image
        style={{width: 16, height: 16}}
        source={require('../../../assets/images/filter.png')}
      />
    </TouchableOpacity>
  );
  const Interviewed = index => {
    if (JobDetail[index].isInterviewd == true) {
      navigation.navigate('candidate-list');
    } else {
      setShowInterviewPop(true);
    }
  };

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
  const [jobAddModal, setjobAddModal] = useState(false);

  const [filter, setFilter] = useState('all');

  return (
    <View
      contentContainerStyle={{}}
      style={{backgroundColor: 'white', flex: 1}}>
      {/* {isLoading===true? <View
        style={{
          position:false,
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: 'transparent',
        }}>
        <ActivityIndicator size="large" color={color.primary} />
      </View>:null} */}
      <TransparentNav
        title={'jobs'}
        rightBtns={
          <View style={[{flexDirection: 'row', gap: 15, alignItems: 'center'}]}>
            <TouchableOpacity
              onPress={() => navigation.navigate('verify')}
              style={[{alignItems: 'center'}]}>
              <AntDesign name="checkcircle" size={24} color={color.primary} />
              <Text
                style={[
                  textStyles.text_regular_gray,
                  {fontSize: scale(12), textTransform: 'capitalize'},
                ]}>
                {translate('verify')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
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
            </TouchableOpacity>

            <TouchableOpacity
              style={[{alignItems: 'center'}]}
              onPress={() => {
                setshowAddModal(true);
              }}>
              <AntDesign
                name="pluscircle"
                size={scale(24)}
                color={color.primary}
              />
              <Text
                style={[
                  textStyles.text_regular_gray,
                  {fontSize: scale(12), textTransform: 'capitalize'},
                ]}>
                Add
              </Text>
            </TouchableOpacity>
          </View>
        }
      />
      <View style={[{paddingHorizontal: 20, paddingVertical: 10}]}>
        <SearchBar
          search={search}
          setSearch={setSearch}
          placeholder={'Search for Job'}
        />
        <View style={[{paddingVertical: 10}]}>
          <TopFilterMenu
            items={['all', 'posted', 'not_posted', 'verified']}
            onSelect={val => setFilter(val)}
          />
        </View>
        <ScrollView
          contentContainerStyle={[{paddingBottom: 150}]}
          showsVerticalScrollIndicator={false}>
          {filter == 'all' ? (
            <JobCard JobDetail={vacancies} navigation={navigation} />
          ) : null}
          {filter == 'posted' ? (
            <JobCard
              JobDetail={vacancies.filter(item => item.posted === true)}
              navigation={navigation}
            />
          ) : null}
          {filter == 'not_posted' ? (
            <JobCard
              JobDetail={vacancies.filter(item => item.posted === false)}
              navigation={navigation}
            />
          ) : null}
          {filter == 'verified' ? (
            <JobCard
              JobDetail={vacancies.filter(item => item.verified == true)}
              navigation={navigation}
            />
          ) : null}
        </ScrollView>
        {showpop && (
          <View style={{bottom: 0, position: 'absolute'}}>{popUp()}</View>
        )}

        {showInteviewPop && (
          <View style={{alignSelf: 'center'}}>{InterviewPopUp()}</View>
        )}
        {showCalanderpop && <View>{CalendarPopUp()}</View>}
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
                // setshowAddModal(false), navigation.navigate('add-vacancy');
                navigation.navigate('add-vacancy-details');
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
            <TouchableOpacity
              style={styles.bottomBtn}
              onPress={() => {
                // setshowAddModal(false), navigation.navigate('add-employee');
                setshowAddModal(false), navigation.navigate('add-company');
              }}>
              <Fontisto name="person" size={24} color={color.primary} />
              {/* <Ionicons name="person" size={24} color={color.primary} /> */}
              <Text style={[textStyles.text_regular, styles.bottomBtnText]}>
                employer
              </Text>
            </TouchableOpacity>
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
      {isLoading === true ? (
        <View 
          style={{
            flex: 1,
            position: 'absolute',
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: 'transparent',
            width: Dimensions.get('window').width,
            height: Dimensions.get('window').height,
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: color.white,
          }}>
          <ActivityIndicator size="large" color={color.primary} />
        </View>
      ) : null}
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
export default Jobs;
