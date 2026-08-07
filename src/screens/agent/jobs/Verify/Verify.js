import React, {useContext, useEffect, useState} from 'react';
import {View, ScrollView, Alert, TouchableOpacity, Text, Dimensions, ActivityIndicator} from 'react-native';
import TransparentNav from '../../../../components/TopNavigation/TransparentNav/TransparentNav';
import Button from '../../../../components/Button/Button';
import {color} from '../../../../styles/Styles';
import Entypo from 'react-native-vector-icons/Entypo';
import LinearGradient from 'react-native-linear-gradient';
import {scale} from 'react-native-size-matters';
import TopFilterMenu from '../../../../components/Menu/TopFilterMenu';
import BurgerSelect from '../../../../components/Select/BurgerSelect';

import DecisionModal from '../../../../components/modal/DecisionModal';
import {PreferenceContext} from '../../../../Hooks/useContext/Preference';
import SearchBar from '../../../../components/search/SearchBar';
// import JobDislpayCard from '../../../components/Cards/JobDisplayCard';
import JobDislpayCard from '../../../../components/Cards/JobDisplayCard';
import JobBasics from '../PostVacancy/JobBasics';
import EmployeeNedded from '../PostVacancy/EmployeeNedded';
import KeyWords from '../PostVacancy/KeyWords';
import Vacancy from '../PostVacancy/Vacancy';
import SuccessFailModal from '../../../../components/modal/SuccessFailModal';
import {REACT_NATIVE_GET_VACANCIES} from '@env';
import {JOB_URL} from '../../../../config/api';


function Verify({navigation}) {
  const {translate} = useContext(PreferenceContext);
  const [filter, setFilter] = useState('by_company');
  const [filterJObElemets, setfilterJObElemets] = useState(null);
  const [search, setSearch] = useState('');
    const [vacancies, setvacancies] = useState([]);
      const [isLoading, setIsLoading] = useState(true);

  const [step, setstep] = React.useState(0);
  const [selectView, setSelectView] = useState('1');
  const [singleVacancy, setsingleVacancy]=useState('')


  const All = [
    {
      id: 1,
      company_id: 1,
      job_id: 1,
      company: 'Global Services Inc.',
      job_catagory: {name: 'Services'},
      job_title: 'cleaner',
      job_location: 'Office',
      appplicants_needed: '10',
      job_type: {name: 'full_time'},
      working_location: 'Addis Ababa',
      education_level: {id: 1, name: 'any'},
      education: '',
      min_experience: '1',
      max_experience: '2',
      professional_skills: [],
      personal_skills: [],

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
      posted: true,
      description:
        'Customer service representatives help customers with complaints and questions, give customers information about products and services, take orders, and process returns. By helping customers understand the product and answering questions about their reservations, they are sometimes seen as having a role in sales.',
      contact: '+251955446688',
    },
    {
      id: 2,
      company_id: 1,
      job_id: 1,
      company: 'Global Services Inc.',
      job_catagory: {name: 'Services'},
      job_title: 'Customer Service Representative',
      job_location: 'Office',
      appplicants_needed: '10',
      job_type: {name: 'full_time'},
      working_location: 'Addis Ababa',
      education_level: {id: 1, name: 'any'},
      education: '',
      min_experience: 0,
      max_experience: '',
      professional_skills: [],
      personal_skills: [],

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
      id: 3,
      company_id: 2,
      job_id: 1,
      company: 'Awash Bank',
      job_catagory: {name: 'Services'},
      job_title: 'marketing manager',
      job_location: 'Office',
      appplicants_needed: '10',
      job_type: {name: 'full_time'},
      working_location: 'bahir dar',
      education_level: {id: 1, name: 'any'},
      education: '',
      min_experience: '3',
      max_experience: '',
      professional_skills: [],
      personal_skills: [],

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
      id: 4,
      company_id: 2,
      job_id: 1,
      company: 'Awash Bank',
      job_catagory: {name: 'Services'},
      job_title: 'accountant',
      job_location: 'Office',
      appplicants_needed: '10',
      job_type: {name: 'full_time'},
      working_location: 'Addis Ababa',
      education_level: {id: 1, name: 'any'},
      education: '',
      min_experience: 0,
      max_experience: '',
      professional_skills: [],
      personal_skills: [],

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
      id: 5,
      company_id: 2,
      job_id: 1,
      company: 'Awash Bank',
      job_catagory: {name: 'Services'},
      job_title: 'casher',
      job_location: 'Office',
      appplicants_needed: '10',
      job_type: {name: 'full_time'},
      working_location: 'Addis Ababa',
      education_level: {id: 1, name: 'any'},
      education: '',
      min_experience: 0,
      max_experience: '',
      professional_skills: [],
      personal_skills: [],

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
     useEffect(() => {
       const url = `${JOB_URL}/vacancies/65b69499a215e288145b4da1`;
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
             setsingleVacancy(data);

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
    deadline: '',
  });
  const [currentJob, setCurrentjob] = useState(0);
  const Currentjob = val => {
  
   setCurrentjob(val);
   setstep(step+1)
  };
  console.log({'vacancies':currentJob});
  console.log(All[currentJob]);
    const next = step => {
       setstep(step + 1);
      // validation0();
      // if (step == 0 && validation0() == true) {
      //   setstep(step + 1);
      // } else if (step == 1 && validation1() == true) {
      //   setstep(step + 1);
      // } else if (step > 1) {
      //   setstep(step + 1);
      // }
    };
       const [successModal, setSuccessModal] = useState({
         visibility: false,
         message: '',
         fail: false,
         title: '',
         id: '',
       });

  const verifyJob = () => {
    setIsLoading(false);
    const url = `${JOB_URL}/vacancies/${singleVacancy._id}`;
    const data = {
      updatedJobCategory: 'Updated Software Development',
      updatedJobTitle: 'Updated Software Engineer',
      updatedJobLocation: 'Updated Location XYZ',
      updatedJobLevel: {
        id: 2,
        name: 'senior_level',
      },
      updatedApplicantsNeeded: '10',
      updatedJobType: 'Part-time',
      updatedWorkingLocation: 'Remote',
      updatedEducationLevel: "Master's Degree",
      updatedEducation: 'Data Science',
      updatedMinExperience: '3',
      updatedMaxExperience: '8',
      maxSalary: 15000,
      minSalary: 200000,
      updatedSkills: ['Updated Python', 'Updated SQL'],
      updatedAttitude: ['Updated Leadership', 'Updated Time Management'],
      updatedJobDescription: 'Updated Description of the job vacancy',
      updatedCompanyLocation: {
        id: 2,
        name: 'remote',
      },
      updatedVerified: true,
      updatedPosted: false,
      updatedScheduleInterval: 'Bi-weekly',
    };
    console.log(data);

    fetch(url, {
      method: 'PUT',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    })
      .then(response => response.json())
      .then(result => {
        setIsLoading(false);
        console.log(result);
        if (result?.error) {
          setSuccessModal({
            visibility: true,
            message: result.message,
            title: 'failed to add job',

            fail: true,
          });
          setTimeout(() => {
            setSuccessModal({
              visibility: false,
              message: '',
              title: '',
              fail: false,
            });
          }, 3000);
        } else {
          setSuccessModal({
            ...successModal,
            visibility: true,
            message: 'vacancy added',
            fail: false,
            title: 'vacancy_added',
            id: `Vacancy ID: ${result._id}`,
          });
          setTimeout(() => {
            handleClose();
            navigation.navigate('job-screen');
          }, 2000);
          console.log(result);
          // handleDone()
        }
      })
      .catch(error => {
        console.error('Error:', error);
      });
  };
       

       const handeAccept = () => {
     verifyJob()

        //  setSuccessModal({
        //    visibility: true,
        //    message: 'Job successfuly verified',
        //    title: 'job_verified',
        //    id: 'verification ID : J000001',
        //    fail: false,
        //  });
         //  navigation.navigate('candidates-screen');
       };
       const handleClose = () => {
         navigation.navigate('job-screen');
       };

      
  return (
    <View style={[{flex: 1}]}>
      <SuccessFailModal
        modalVisibility={successModal.visibility}
        setModalVisibility={value =>
          setSuccessModal({...successModal, visibility: value})
        }
        title={successModal.title}
        message={successModal.message}
        id={successModal.id}
        fail={successModal.fail}
        handleClose={() => handleClose()}
      />
      <TransparentNav back={true} backLabel={'verify_jobs'} />
      <View
        style={[
          {
            paddingHorizontal: 20,
            paddingVertical: 10,
            backgroundColor: 'white',
            flex: 1,
          },
        ]}>
        {step == 0 ? (
          <View style={[{flex: 1}]}>
            <SearchBar
              search={search}
              setSearch={setSearch}
              placeholder={'Search for Job'}
            />

            <ScrollView style={[{paddingVertical: 20, flex: 1}]}>
              <JobDislpayCard
                JobDetail={vacancies}
                navigation={navigation}
                filter={false}
                setCurrentjob={Currentjob}
              />
            </ScrollView>
          </View>
        ) : null}
        {step == 1 ? (
          <JobBasics
            jobData={singleVacancy}
            setJobData={setsingleVacancy}
            inputError={inputError}
            setinputError={setinputError}
          />
        ) : null}
        {step == 2 ? (
          <EmployeeNedded
            jobData={singleVacancy}
            setJobData={setsingleVacancy}
            inputError={inputError}
            setinputError={setinputError}
          />
        ) : null}
        {step == 3 ? (
          <KeyWords
            jobData={singleVacancy}
            setJobData={setsingleVacancy}
            inputError={inputError}
            setinputError={setinputError}
          />
        ) : null}
        {step == 4 ? (
          <Vacancy
            jobData={jobData}
            setJobData={setJobData}
            inputError={inputError}
            setinputError={setinputError}
          />
        ) : null}
      </View>
      <View
        style={[
          {
            flexDirection: 'row',
            width: '100%',
            gap: 5,
            paddingHorizontal: 20,
            paddingVertical: 10,
            backgroundColor: color.white,
          },
        ]}>
        {step > 0 && step < 3 ? (
          <View style={[{width: step > 0 && step < 3 ? '50%' : '100%'}]}>
            <Button
              label={'back'}
              btnBG={color.primary}
              textcolor={color.white}
              onPress={() => setstep(step - 1)}
            />
          </View>
        ) : null}
        {step < 3 && step > 0 ? (
          <View style={[{width: step > 0 && step < 3 ? '50%' : '100%'}]}>
            <Button
              label={'next'}
              btnBG={color.primary}
              textcolor={color.white}
              onPress={() => next(step)}
            />
          </View>
        ) : null}
        {step == 3 ? (
          <View style={[{flexDirection: 'row', width: '100%', gap: 5}]}>
            <View style={[{width: '50%'}]}>
              <Button
                label={'back'}
                btnBG={color.primary}
                textcolor={color.white}
                onPress={() => setstep(step - 1)}
              />
            </View>
            <View style={[{width: '50%'}]}>
              <Button
                label={'verify'}
                btnBG={color.primary}
                textcolor={color.white}
                onPress={() => {
                  handeAccept();
                  // Alert.alert('job verified'),
                  //   navigation.navigate('job-screen');
                }}
              />
            </View>
          </View>
        ) : null}
      </View>

      {/* {VacancyList &&
        VacancyList.map(item => {
          return (
            <JobCard
              JobDetail={item}
              navigation={navigation}
              filter={filterJObElemets}
            />
          );
        })} */}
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

export default Verify;
