import React, {useContext, useEffect, useState} from 'react';
import {
  View,
  ScrollView,
  Alert,
  TouchableOpacity,
  Text,
  Dimensions,
} from 'react-native';
import TransparentNav from '../../../../components/TopNavigation/TransparentNav/TransparentNav';
import Button from '../../../../components/Button/Button';
import {color, textStyles} from '../../../../styles/Styles';
import Entypo from 'react-native-vector-icons/Entypo';
import AntDesign from 'react-native-vector-icons/AntDesign';
import LinearGradient from 'react-native-linear-gradient';
import {scale} from 'react-native-size-matters';
import TopFilterMenu from '../../../../components/Menu/TopFilterMenu';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import DecisionModal from '../../../../components/modal/DecisionModal';
import {PreferenceContext} from '../../../../Hooks/useContext/Preference';
import BottomModal from '../../../../components/modal/BottomModal';
import CustomTextInput from '../../../../components/Input/CustomTextInput';
import CustomDropDown from '../../../../components/Input/CustomDropDown';
import FilterInput from '../../../../components/Input/FilterInput';
import GrowingTextInput from '../../../../components/Input/GrowingTextInput';
import MultiSelect from '../../../../components/Input/MultiSelect';
import {REACT_NATIVE_GET_JOB_CATEGORY} from '@env';
import SuccessFailModal from '../../../../components/modal/SuccessFailModal';
import Radio from '../../../../components/Select/Radio';
import {JOB_URL, PARTY_URL} from '../../../../config/api';

function AddJobDetails({navigation}) {
  const {translate} = useContext(PreferenceContext);
  const [filter, setFilter] = useState('by_company');
  const [step, setstep] = React.useState(0);
  const [selectView, setSelectView] = useState('1');
  const [allJob, setAllJob] = useState('');
  const [selectedJob, setSelectedJob] = useState('1');
  const [companyList, setcompanyList] = useState('');


  const [jobData, setJobData] = useState({
    employer_type: {id: 1, name: 'Company'},
    employer: '',
    job_data: '',
    company_data: '',
    job_catagory: '',
    job_title: '',
    job_location: '',
    appplicants_needed: '',
    job_type: '',
    working_location: '',
    job_level: '',
    education_level: '',
    education: '',
    min_experience: '',
    max_experience: '',
    skills: [],
    attitude: [],
    job_description: '',
    fieldOfStudy: [],

  });

  const [inputError, setinputError] = useState({
    job_catagory: '',
    job_title: '',
    job_location: '',
    appplicants_needed: '',
    job_type: '',
    working_location: '',
    job_level: '',
    company_data: '',

    education_level: '',
    education: '',
    min_experience: '',
    max_experience: '',
    skills: '',
    attitude: '',
    company_background: '',
    min_salary: '',
    max_salary: '',
    deadline:"2024-02-28T16:30:00.000Z",
    job_description: '',
    fieldOfStudy:[]
  });
  const allCompany = [
    {company_id: 1, name: 'awash bank'},
    {company_id: 2, name: 'hibret bank'},
    {company_id: 3, name: 'commercial bank'},
    {company_id: 4, name: 'dembel city center'},
    {company_id: 5, name: 'shoa super market'},
  ];
  const allPresonalEmployers = [
    {employer_id: 1, name: 'abebe alemi'},
    {employer_id: 2, name: 'denait alemu'},
    {employer_id: 3, name: 'natnael desta'},
    {employer_id: 4, name: 'kirubel asrat'},
    {employer_id: 5, name: 'shoa super market'},
  ];
  //  const allJob = [
  //    {job_id: 1, name: 'accountant'},
  //    {job_id: 2, name: 'sales'},
  //    {job_id: 3, name: 'cleaner'},
  //    {job_id: 4, name: 'security guard'},
  //    {job_id: 5, name: 'secretary'},
  //  ];
  const validation0 = () => {
    if (jobData.company_data == '') {
      setinputError({
        ...inputError,
        company_data: 'please_select_company_to_add_vacancy',
      });
      return false;
    }
    if (jobData.job_data == '') {
      setinputError({
        ...inputError,
        job_data: 'please_select_job',
      });
      return false;
    }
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
    if (jobData.job_level == '') {
      setinputError({
        ...inputError,
        job_level: 'job_level_is_required',
      });
      return false;
    }

    if (jobData.education == '') {
      setinputError({
        ...inputError,
        education: 'education_is_required',
      });
      return false;
    }
    if (jobData.education_level == '') {
      setinputError({
        ...inputError,
        education_level: 'education_level_is_required',
      });
      return false;
    }

    return true;
  };


  const validation1 = () => {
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
    if (step == 0 && validation0() == true) {
      setstep(step + 1);
    } else if (step == 1 && validation1() == false) {
      setstep(step + 1);
    } else if (step > 1) {
      setstep(step + 1);
    }
  };
  const selectedVal = val => {
    let ff = [];
    ff.push(val);
  };
  const [decisionModal, setDecisionModal] = useState(false);
  function handleAcceptPost() {
    Alert.alert('posted');
    navigation.navigate('job-screen');
  }

  function handleRejectPost() {
    setDecisionModal(false);
  }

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
  const [saveTemplate, setSaveTemplate] = useState(false);
  const [category, setcategory] = useState('');
  const [categoryList, setcategoryList] = useState('');
  const [showaddCatagory, setshowaddCatagory] = useState(false);

  const fetchCompany= async () => {
    try {
      const response = await fetch(
        `${PARTY_URL}/company-data`,
        {
          headers: {
            Accept: 'application/json',
          },
        },
      );
      const data = await response.json();
      console.log(data);

      if (!response.ok) {
        console.log('cant fetch cmppanies');
      } else {
        setcompanyList(data);

          
      }
    } catch (error) {
      console.error('Error:', error);
    }
  };
    const fetchJobs = async () => {
      try {
        const response = await fetch(`${JOB_URL}/job-common`, {
          headers: {
            Accept: 'application/json',
          },
        });
        const data = await response.json();
        console.log(data);

        if (!response.ok) {
          console.log('cant fetch jobs');
        } else {
          setAllJob(data);
        }
      } catch (error) {
        console.error('Error:', error);
      }
    };

  const fetchCatagory = async () => {
    try {
      const response = await fetch(`${JOB_URL}/job-category`, {
        headers: {
          Accept: 'application/json',
        },
      });
      const data = await response.json();
      if (!response.ok) {
        console.log('cant fetch catagory');
      } else {
        setcategoryList(data);
      }
    } catch (error) {
      console.error('Error:', error);
    }
  };
  useEffect(() => {
    fetchCatagory();
    fetchJobs();
    fetchCompany()
  }, []);

  const addCatagory = async () => {
    const requestData = {
      categoryName: category,
    };
    try {
      const response = await fetch(REACT_NATIVE_GET_JOB_CATEGORY, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      });
      const data = await response.json();
      if (!response.ok) {
        // Alert.alert('account create error')
        setSuccessModal({
          visibility: true,
          message: 'catagory add error',
          title: 'failed to add',

          fail: true,
        });
        setTimeout(() => {
          setSuccessModal({
            visibility: false,
            message: '',
            title: '',
            fail: false,
          });
        }, 2000);
      } else {
        setshowaddCatagory(false);
        setcategory('');
        fetchCatagory();
      }
    } catch (error) {
      console.log(error);
    }
  };
  const updatedData =
    categoryList &&
    categoryList.map(obj => {
      const {categoryName, ...rest} = obj;
      return {name: categoryName, ...rest};
    });
      const updatedCompanies =
        companyList &&
        companyList.map(obj => {
          const {company_name, ...rest} = obj;
          return {name: company_name, ...rest};
        });
  const updatedjobData =
    allJob &&
    allJob.map(obj => {
      const {jobName, ...rest} = obj;
      return {name: jobName, ...rest};
    });

  return (
    <View
      contentContainerStyle={{}}
      style={{backgroundColor: 'white', flex: 1}}>
      <TransparentNav
        back={true}
        backLabel={'add_vacancy'}
        rightBtns={
          <View style={[{alignItems: 'center'}]}>
            <TouchableOpacity onPress={() => setSaveTemplate(!saveTemplate)}>
              <MaterialCommunityIcons
                name={
                  saveTemplate
                    ? 'toggle-switch-outline'
                    : 'toggle-switch-off-outline'
                }
                size={40}
                color={saveTemplate ? color.green : color.textGray}
              />
            </TouchableOpacity>
            <Text style={[textStyles.text_regular, {marginTop: -10}]}>
              save template
            </Text>
          </View>
        }
      />
      <ScrollView
        contentContainerStyle={[
          {gap: 10, paddingBottom: 50, paddingHorizontal: 20},
        ]}
        showsVerticalScrollIndicator={false}>
        {/* <View>
          <Text
            style={[
              textStyles.text_regular_gray,
              {textTransform: 'capitalize'},
            ]}>
            {translate('select_employer_type')}
          </Text>
          <Radio
            data={[
              {id: 1, name: 'Company'},
              {id: 2, name: 'Personal'},
            ]}
            flex={true}
            selected={jobData.employer_type?.id}
            // setSelected={setEmployerType}
            setSelected={value =>
              setJobData({
                ...jobData,
                employer_type: value,
                company_data: '',
              })
            }
          />
        </View> */}

        <CustomDropDown
          currentSelected={jobData.company_data}
          label={'select_company'}
          data={updatedCompanies}
          onPressAdd={() => navigation.navigate('add-company')}
          value={jobData.company_data}
          setSelected={input => {
            setJobData({...jobData, company_data: input});
            setinputError({
              ...inputError,
              company_data: '',
            });
          }}
          error={inputError?.company_data}
        />
        {/*   
        {jobData.employer_type.id == '2' ? (
          <CustomDropDown
            currentSelected={jobData.company_data}
            label={'select_employer_person'}
            data={allPresonalEmployers}
            onPressAdd={() => navigation.navigate('add-personal-employer')}
            value={jobData.company_data}
            setSelected={input => {
              setJobData({...jobData, company_data: input});
              setinputError({
                ...inputError,
                company_data: '',
              });
            }}
            error={inputError?.company_data}
          />
        ) : null} */}
        {/* {jobData.company_data != '' ? ( */}
        <CustomDropDown
          currentSelected={jobData.job_data}
          label={'select_job'}
          data={updatedjobData}
          onPressAdd={() => navigation.navigate('add-Job-only')}
          value={jobData.job}
          setSelected={input => {
            setJobData({
              ...jobData,
              job_data: input,
              attitude: input.attitude,
              education: input.education,
              job_description: input.jobDescription,
              job_title: input.name,
              skills: input.skill,
            });
            setinputError({
              ...inputError,
              job_data: '',
            });
            setSelectedJob(input);
          }}
          error={inputError?.job_data}
        />
        {/* ) : null} */}
        <CustomDropDown
          currentSelected={jobData.job_catagory}
          label={'job_catagory'}
          data={updatedData}
          value={jobData.job_catagory}
          setSelected={input => {
            setJobData({...jobData, job_catagory: input});
            setinputError({
              ...inputError,
              job_catagory: '',
            });
          }}
          error={inputError?.job_catagory}
          onPressAdd={() => setshowaddCatagory(true)}
        />

        <View>
          <FilterInput
            label={'job_title'}
            handleValueChange={handleValueChange}
            value={jobData.job_title}
            data={['accountant', 'cleaner', 'hair_dresser']}
            error={inputError?.job_title}
          />
        </View>
        <GrowingTextInput
          label={'job_description'}
          placeholder={'job_description'}
          input={jobData.job_description}
          setinput={text => setJobData({...jobData, job_description: text})}
        />
        <View style={[{flexDirection: 'row', justifyContent: 'space-between'}]}>
          <View style={[{width: '49%'}]}>
            <CustomDropDown
              currentSelected={jobData.job_level}
              label={'job_level'}
              data={[
                {id: 1, name: 'internship'},
                {id: 2, name: 'entry_level'},
                {id: 3, name: 'junior'},
                {id: 4, name: 'mid_level'},
                {id: 5, name: 'senior'},
                {id: 6, name: 'expert'},
                {id: 7, name: 'manager'},
              ]}
              value={jobData.job_level}
              setSelected={input => {
                setJobData({...jobData, job_level: input});
                setinputError({
                  ...inputError,
                  job_level: '',
                });
              }}
              error={inputError?.job_level}
            />
          </View>
          <View style={[{width: '49%'}]}>
            <CustomDropDown
              currentSelected={jobData.education_level}
              label={'education_level'}
              data={[
                {id: 1, name: 'any'},
                {id: 2, name: 'can_read_and_write'},
                {id: 3, name: 'elementary'},
                {id: 4, name: 'high_school'},
                {id: 5, name: 'complete 12'},
                {id: 6, name: 'TVET'},
                {id: 7, name: 'certfificate'},
                {id: 8, name: 'degree'},
                {id: 9, name: 'msc'},
                {id: 10, name: 'phd'},
                {id: 11, name: 'other'},
              ]}
              value={jobData.education_level}
              setSelected={input => {
                setJobData({...jobData, education_level: input});
                setinputError({
                  ...inputError,
                  education_level: '',
                });
              }}
              error={inputError?.education_level}
            />
          </View>
        </View>

        <FilterInput
          label={'education'}
          handleValueChange={handleValueChange}
          value={jobData.education}
          data={['computer_science', 'accounting', 'marketing_managment']}
          error={inputError?.education}
        />
        <Text
          style={[
            textStyles.text_regular_gray,
            {
              textTransform: 'capitalize',
            },
          ]}>
          {translate('education_qualifications')}
        </Text>
        <View
          style={[
            {
              borderWidth: 2,
              padding: 5,
              borderColor: color.outline,
              borderRadius: 10,
            },
          ]}>
          <MultiSelect
            items={[]}
            currentSelected={''}
            onSelect={selectedKeywords =>
              setJobData(prevJobData => ({
                ...prevJobData,
                fieldOfStudy: selectedKeywords,
              }))
            }
            education={true}
          />
        </View>
        <Text
          style={[
            textStyles.text_Bold,
            {
              textTransform: 'capitalize',
              color: color.primary,
              fontSize: 18,
              paddingVertical: 10,
            },
          ]}>
          {translate('skills')}
        </Text>
        <MultiSelect
          items={[
            'basic_computer',
            'peach_tree',
            'adobe',
            'networking',
            'copy_writing',
            'language',
            'customer_serviece',
            'techinical_proficiency',
            'risk_managment',
            'english',
            'financial_reporting',
          ]}
          currentSelected={jobData.skills}
          onSelect={selectedKeywords =>
            setJobData(prevJobData => ({
              ...prevJobData,
              skills: selectedKeywords,
            }))
          }
        />
        <Text
          style={[
            textStyles.text_Bold,
            {
              textTransform: 'capitalize',
              color: color.primary,
              fontSize: 18,
              paddingVertical: 10,
            },
          ]}>
          {translate('attitude')}
        </Text>
        <MultiSelect
          items={[
            'punctual',
            'loyal',
            'self_learning',
            'flexible',
            'independent',
            'attention_to_details',
            'adaptability',
            'reliability',
            'multitasking',
            'patience',
            'negotiation',
            'conflict_resolution',
            'respect_for_privacy',
            'Team player',
            'problem solver',
          ]}
          currentSelected={jobData.attitude}
          onSelect={selectedKeywords =>
            setJobData(prevJobData => ({
              ...prevJobData,
              attitude: selectedKeywords,
            }))
          }
          job={jobData.job_data}
        />

        <Button
          label={'Submit'}
          btnBG={color.primary}
          textcolor={color.white}
          onPress={() => {
            validation0();
            if (validation0() == true) {
              navigation.navigate('add-employee-details', {jobData});
            }
            // validation0();

            // if (validation0() == true) {
            //   Alert.alert('Job Added');
            // }
          }}
        />
      </ScrollView>
      <BottomModal
        modalVisible={showaddCatagory}
        setModalVisible={setshowaddCatagory}
        innerModal={
          <View
            style={[
              {
                backgroundColor: 'white',
                borderTopLeftRadius: 20,
                borderTopRightRadius: 20,
                padding: 20,
                // alignItems: 'center',
                width: '100%',
              },
            ]}>
            <CustomTextInput
              label={'job_cataory'}
              placeholder={'job_cataory'}
              paddingVertical={5}
              input={category}
              setInput={text => {
                setcategory(text);
              }}
            />
            <Button
              label={'Submit'}
              btnBG={color.primary}
              textcolor={color.white}
              onPress={() => {
                addCatagory();
              }}
            />
          </View>
        }
      />
    </View>
  );
}

export default AddJobDetails;
