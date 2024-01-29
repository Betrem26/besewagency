import React, {useContext, useState} from 'react';
import {View, ScrollView, Alert, TouchableOpacity, Text} from 'react-native';
import TransparentNav from '../../../../components/TopNavigation/TransparentNav/TransparentNav';
import Button from '../../../../components/Button/Button';
import {color} from '../../../../styles/Styles';
import Entypo from 'react-native-vector-icons/Entypo';
import LinearGradient from 'react-native-linear-gradient';
import {scale} from 'react-native-size-matters';
import TopFilterMenu from '../../../../components/Menu/TopFilterMenu';
import BurgerSelect from '../../../../components/Select/BurgerSelect';
import SelectPublic from '../PostJob/SelectPublic';
import SelectLayout from '../PostJob/SelectLayout';
import DecisionModal from '../../../../components/modal/DecisionModal';
import {PreferenceContext} from '../../../../Hooks/useContext/Preference';

export default function Post({navigation}) {
  const {translate} = useContext(PreferenceContext);
  const [filter, setFilter] = useState('by_company');
  const [filterJObElemets, setfilterJObElemets] = useState([
    'job_title',
    'appplicants_needed',
    'working_location',
    'education_level',
    'min_experience',
    'max_experience',
    'min_salary',
    'max_salary',
    'deadline',
  ]);
 

  const [step, setstep] = React.useState(0);
  const [selectView, setSelectView] = useState('1');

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
      job_catagory: 'Services',
      job_title: 'Customer Service Representative',
      job_location: 'Office',
      appplicants_needed: '10',
      job_type: 'Full Time',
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
      job_catagory: 'Services',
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
      job_catagory: 'bank',
      job_title: 'accountant',
      job_location: 'Office',
      appplicants_needed: '10',
      job_type: 'Full Time',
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
      job_catagory: 'bank',
      job_title: 'casher',
      job_location: 'Office',
      appplicants_needed: '10',
      job_type: 'Full Time',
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

  const ViewList = [
    {
      id: 1,
      title: 'single_job_post',
      desc: 'post_each_job_individually',
    },
    {
      id: 2,
      title: 'grid_layout',
      desc: 'post_2+_jobs_at_once',
    },
    {
      id: 3,
      title: 'table_layout',
      desc: 'post_in_a_tabular_form',
    },
  ];
  const jobs = [
    {
      company_id: '1',
      company: 'hilton hotel',
      jobs: [
        {id: '1', job: 'cashier'},
        {id: '2', job: 'Accountant'},
        {id: '3', job: 'Electrician'},
        {id: '4', job: 'Painter'},
      ],
    },
    {
      company_id: '2',
      company: 'Ethipoan airlines',
      jobs: [
        {id: '1', job: 'cashier'},
        {id: '2', job: 'Accountant'},
        {id: '3', job: 'Electrician'},
        {id: '4', job: 'Painter'},
      ],
    },
    {
      company_id: '2',
      company: 'Ethio telecom',
      jobs: [
        {id: '1', job: 'cashier'},
        {id: '2', job: 'Accountant'},
        {id: '3', job: 'Electrician'},
        {id: '4', job: 'Painter'},
        {id: '4', job: 'developer'},
      ],
    },
  ];

  const [jobData, setJobData] = useState({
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
    cotact: '',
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
  });

  const validation0 = () => {
    if (jobData.job_catagory == '') {
      setinputError({
        ...inputError,
        job_catagory: 'job_catagory_is_required',
      });
      return false;
    }
    if (jobData.job_title == '') {
      setinputError({
        ...inputError,
        job_title: 'job_title_is_required',
      });
      return false;
    }

    if (jobData.appplicants_needed == '') {
      setinputError({
        ...inputError,
        appplicants_needed: 'appplicants_needed_is_required',
      });
      return false;
    }
    if (jobData.job_location == '') {
      setinputError({
        ...inputError,
        job_location: 'job_location_is_required',
      });
      return false;
    }
    if (jobData.job_type == '') {
      setinputError({
        ...inputError,
        job_type: 'job_type_is_required',
      });
      return false;
    }
    if (jobData.working_location == '') {
      setinputError({
        ...inputError,
        working_location: 'working_location_is_required',
      });
      return false;
    }

    return true;
  };

  const validation1 = () => {
    if (jobData.education_level == '') {
      setinputError({
        ...inputError,
        education_level: 'education_level_is_required',
      });
      return false;
    }
    if (jobData?.education_level?.id > 5 && jobData.education == '') {
      setinputError({
        ...inputError,
        education: 'education_is_required',
      });
      return false;
    }
    if (jobData.min_experience == '') {
      setinputError({
        ...inputError,
        min_experience: 'min_experience_is_required',
      });
      return false;
    }

    return true;
  };

  const next = step => {
    validation0();
    if (step == 0 && validation0() == false) {
      setstep(step + 1);
    } else if (step == 1 && validation1() == false) {
      setstep(step + 1);
    } else if (step > 1) {
      setstep(step + 1);
    }
  };
  const [selectedVacancy, setselectedVacancy] = useState([]);
  const selectedVal = val => {
    if (selectedVacancy.includes(val)) {
      const updatedVacancy = selectedVacancy.filter(vacancy => vacancy !== val);
      setselectedVacancy(updatedVacancy);
    } else {
      setselectedVacancy(prevselectedVacancy => [...prevselectedVacancy, val]);
    }
  };
  console.log(selectedVacancy);
  const [decisionModal, setDecisionModal] = useState(false);
  function handleAcceptPost() {
    Alert.alert('posted');
    navigation.navigate('job-screen');
  }

  function handleRejectPost() {
    setDecisionModal(false);
  }
  return (
    <View style={[{flex: 1}]}>
      <DecisionModal
        modalVisibility={decisionModal}
        setModalVisibility={setDecisionModal}
        modalParam={{
          message: translate('are_you_sure_to_post_this_item'),
          accept: 'Yes',
          reject: 'No',
          handleAccept: handleAcceptPost,
          handleReject: handleRejectPost,
        }}
      />
      <TransparentNav
        back={true}
        backLabel={'post_a_job'}
       
      />

      <View
        style={[
          {flex: 1, backgroundColor: color.white, padding: 20, paddingTop: 0},
        ]}>
        {step == 0 ? (
          <View style={[{paddingVertical: 20}]}>
            <TopFilterMenu
              items={['by_company', 'by_job_catagory']}
              onSelect={val => setFilter(val)}
              width={'48%'}
            />
          </View>
        ) : null}

        <ScrollView
          showsVerticalScrollIndicator={false}
          style={{backgroundColor: 'white'}}
          contentContainerStyle={{
            justifyContent: 'space-between',
            alignItems: 'stretch',
          }}>
          {filter == 'by_company' ? (
            <View>
              {step == 0 ? (
                <View>
                  <BurgerSelect
                    data={All}
                    selectedVacancy={selectedVacancy}
                    selectedVal={selectedVal}
                  />
                </View>
              ) : null}
              {step == 1 ? (
                <SelectPublic
                  setfilterJObElemets={setfilterJObElemets}
                  filterJObElemets={filterJObElemets}
                  navigation={navigation}
                />
              ) : null}
              {step == 2 ? (
                <SelectLayout
                  data={ViewList}
                  select={selectView}
                  setSelect={setSelectView}
                  vacancy={All.filter(item =>
                    selectedVacancy.includes(item.id),
                  )}
                  // vacancy={All}
                  filterJObElemets={filterJObElemets}
                  navigation={navigation}
                />
              ) : null}
            </View>
          ) : null}
          {filter == 'by_job_catagory' ? (
            <View>
              {step == 0 ? (
                <View>
                  <BurgerSelect
                    data={All}
                    selectedVacancy={selectedVacancy}
                    selectedVal={selectedVal}
                    filter={'job_catagory'}
                  />
                </View>
              ) : null}
              {step == 1 ? (
                <SelectPublic
                  setfilterJObElemets={setfilterJObElemets}
                  filterJObElemets={filterJObElemets}
                  navigation={navigation}
                />
              ) : null}
              {step == 2 ? (
                <SelectLayout
                  data={ViewList}
                  select={selectView}
                  setSelect={setSelectView}
                  vacancy={All.filter(item =>
                    selectedVacancy.includes(item.id),
                  )}
                  // vacancy={All}
                  filterJObElemets={filterJObElemets}
                  navigation={navigation}
                />
              ) : null}
            </View>
          ) : null}
        </ScrollView>

        <View style={[{}]}>
          <LinearGradient
            colors={['rgba(0, 0, 0, 0)', 'rgba(255, 255, 255, 1)']}
            style={[
              {
                flexDirection: 'row',
                width: '100%',
                gap: 5,

                height: 60,
                alignItems: 'flex-end',
              },
            ]}>
            {step > 0 && step < 2 ? (
              <View style={[{width: step > 0 && step < 3 ? '50%' : '100%'}]}>
                <Button
                  label={'back'}
                  btnBG={color.primary}
                  textcolor={color.white}
                  onPress={() => setstep(step - 1)}
                />
              </View>
            ) : null}
            {step < 2 ? (
              <View style={[{width: step > 0 && step < 3 ? '50%' : '100%'}]}>
                <Button
                  label={'next'}
                  btnBG={color.primary}
                  textcolor={color.white}
                  onPress={() => next(step)}
                />
              </View>
            ) : null}
            {step == 2 ? (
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
                    label={'Post'}
                    btnBG={color.primary}
                    textcolor={color.white}
                    onPress={() => setDecisionModal(true)}
                  />
                </View>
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
                    label={'finish'}
                    btnBG={color.primary}
                    textcolor={color.white}
                    onPress={() => Alert.alert('vacancy posted')}
                  />
                </View>
              </View>
            ) : null}
          </LinearGradient>
        </View>

        {/* {mainCont()} */}
        {/* {isSelected ? selectInfo():mainCont()}
{ isSelected &&           <TouchableOpacity 
onPress={()=>{navigation.navigate('posttype')}}
style={{height:48,width:250,backgroundColor:'#3680E1',marginTop:40,
borderWidth:1,borderRadius:10,borderColor:'#3EC6FF',marginRight:10,alignSelf:'center',marginBottom:20
}}><Text 
style={{flex:1,textAlignVertical:'center',alignSelf:"center",color:'white'}}>Next</Text></TouchableOpacity>}
{!isSelected &&
            <TouchableOpacity onPress={()=>{setIsSelected(true)}} style={{height:48,width:250,backgroundColor:'#3680E1',marginTop:40,
borderWidth:1,borderRadius:10,borderColor:'#3EC6FF',marginRight:10,alignSelf:'center',marginBottom:20,
bottom:0,position:'absolute'}}><Text 
style={{flex:1,textAlignVertical:'center',alignSelf:"center",color:'white'}}>Post</Text></TouchableOpacity>} */}
      </View>
    </View>
  );
}
