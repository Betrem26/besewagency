import React, { useContext, useEffect, useState } from 'react';
import { View, ScrollView, Alert, TouchableOpacity, Text, Dimensions } from 'react-native';
import TransparentNav from '../../../../components/TopNavigation/TransparentNav/TransparentNav';
import Button from '../../../../components/Button/Button';
import { color, textStyles } from '../../../../styles/Styles';
import Entypo from 'react-native-vector-icons/Entypo';
import AntDesign from 'react-native-vector-icons/AntDesign';
import LinearGradient from 'react-native-linear-gradient';
import { scale } from 'react-native-size-matters';
import TopFilterMenu from '../../../../components/Menu/TopFilterMenu';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import DecisionModal from '../../../../components/modal/DecisionModal';
import { PreferenceContext } from '../../../../Hooks/useContext/Preference';
import BottomModal from '../../../../components/modal/BottomModal';
import CustomTextInput from '../../../../components/Input/CustomTextInput';
import CustomDropDown from '../../../../components/Input/CustomDropDown';
import FilterInput from '../../../../components/Input/FilterInput';
import GrowingTextInput from '../../../../components/Input/GrowingTextInput';
import MultiSelect from '../../../../components/Input/MultiSelect';
import {REACT_NATIVE_GET_JOB_CATEGORY} from '@env'
import SuccessFailModal from '../../../../components/modal/SuccessFailModal';
import {JOB_URL} from '../../../../config/api';

function AddJob({ navigation }) {

  const {translate} = useContext(PreferenceContext);
  const [filter, setFilter] = useState('by_company');
  const [step, setstep] = React.useState(0);
  const [selectView, setSelectView] = useState('1');
  const [successModal, setSuccessModal] = useState({
    visibility: false,
    message: '',
    fail: false,
    title: '',
    id: '',
  });
    const handleClose = () => {
      setSuccessModal({
        visibility: false,
        message: '',
        title: '',
        fail: false,
      });
    };
  const [jobData, setJobData] = useState({
    job_catagory: '',
    job_title: '',
    job_description: '',
    job_level: '',
    education_level: '',
    education: '',
    skills: [],
    attitude: [],
  });
  const [inputError, setinputError] = useState({
    job_catagory: '',
    job_title: '',
    job_description: '',
    job_level: '',
    education_level: '',
    education: '',
    skills: [],
    attitude: [],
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

    if (jobData.education == '') {
      setinputError({
        ...inputError,
        education: 'education_is_required',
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
    console.log(ff);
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
  const allCompany = [
    {company_id: 1, name: 'awash bank'},
    {company_id: 2, name: 'hibret bank'},
    {company_id: 3, name: 'commercial bank'},
    {company_id: 4, name: 'dembel city center'},
    {company_id: 5, name: 'shoa super market'},
  ];
  const [showaddCatagory, setshowaddCatagory] = useState(false);
  // const [category, setcategory] = useState({
  //   categoryName: 'Software Development',
  // });
  const [category, setcategory] = useState('');
  const [categoryList, setcategoryList] = useState('');
 const fetchCatagory = async () => {
      try {
        const response = await fetch(
          `${JOB_URL}/job-category`,
          {
            headers: {
              Accept: 'application/json',
            },
          },
        );
        const data = await response.json();
      //  console.log(data);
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
  }, []);
console.log(category);

  const addCatagory= async ()=>{
    
    const requestData = {
      categoryName: category,
    };
    // console.log(formData);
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
                  console.log(data);
                   
                    // Alert.alert('account create error')
                    setSuccessModal({
                      visibility: true,
                      message: 'catagory add error',
                      title: 'failed to add',
             
                      fail:true
                    });
                    setTimeout(() => {
                      setSuccessModal({
                        visibility: false,
                        message: '',
                        title: '',              
                        fail:false
                      });
                    }, 2000);
                    
                  } else {
                   console.log('added');
                   setshowaddCatagory(false)
                   setcategory('')
                   fetchCatagory()
                  }
                } catch (error) {
                  console.log(error)

                }
  }
  const updatedData = categoryList && categoryList.map(obj => {
    const {categoryName, ...rest} = obj;
    return {name: categoryName, ...rest};
  });
  console.log(jobData.skills);
const addJob=()=>{
  const url = `${JOB_URL}/job-common`;
  const data = {
    jobCategoryId: jobData.job_catagory._id,
    jobName: jobData.job_title,
    jobDescription: jobData.job_description,
    education: jobData.education,
    skill: jobData.skills.join(', '),
    attitude: 'Team player, problem solver',
  };

  fetch(url, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })
    .then(response => response.json())
    
    .then(result => {
      
      if(result?.error){
        console.log(result);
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
            }, 2000);
            
      }else{
        console.log(result);
         setSuccessModal({
           visibility: true,
           message: 'job successfully added',
           title: 'success',

         });
         setTimeout(() => {
           setSuccessModal({
             visibility: false,
             message: '',
             title: '',
             fail: false,
           });
           navigation.navigate('add-employee-details',{result});
         }, 2000);
        
      }
    })
    .catch(error => {
      
         setSuccessModal({
           visibility: true,
           message: error.message,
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
         }, 2000);
      console.error('Error:', error);
    });
}

  return (
    <View
      contentContainerStyle={{}}
      style={{backgroundColor: 'white', flex: 1}}>
      <TransparentNav back={true} backLabel={'add_job'} />
      <ScrollView
        contentContainerStyle={[
          {gap: 10, paddingBottom: 50, paddingHorizontal: 20},
        ]}
        showsVerticalScrollIndicator={false}>
        {/* <CustomDropDown
          currentSelected={jobData.employer}
          label={'select_company'}
          data={allCompany}
          onPressAdd={()=>navigation.navigate('add-company')}
          value={jobData.employer}
          setSelected={input => {
            setJobData({...jobData, employer: input});
            setinputError({
              ...inputError,
              employer: '',
            });
          }}
          error={inputError?.employer}
        /> */}
        <CustomDropDown
          currentSelected={jobData.job_catagory}
          label={'job_catagory'}
          data={updatedData}
          onPressAdd={() => setshowaddCatagory(true)}
          value={jobData.job_catagory}
          displayName={'categoryName'}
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

        <FilterInput
          label={'education'}
          handleValueChange={handleValueChange}
          value={jobData.education}
          data={['computer_science', 'accounting', 'marketing_managment']}
          error={inputError?.education}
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
          ]}
          currentSelected={jobData.attitude}
          onSelect={selectedKeywords =>
            setJobData(prevJobData => ({
              ...prevJobData,
              attitude: selectedKeywords,
            }))
          }
        />

        <Button
          label={'Submit'}
          btnBG={color.primary}
          textcolor={color.white}
          onPress={() => {
            addJob()
            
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
      <SuccessFailModal
        modalVisibility={successModal.visibility}
        setModalVisibility={value =>
          setSuccessModal({...successModal, visibility: value})
        }
        title={successModal.title}
        message={successModal.message}
        id={successModal.id}
        fail={successModal.fail}
        handleClose={handleClose}
      />
    </View>
  );
}

export default AddJob;
