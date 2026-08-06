import React, {useContext, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import TransparentNav from '../../../../components/TopNavigation/TransparentNav/TransparentNav';
import {color, textStyles} from '../../../../styles/Styles';
import CustomDropDown from '../../../../components/Input/CustomDropDown';
import FilterInput from '../../../../components/Input/FilterInput';
import Button from '../../../../components/Button/Button';
import Radio from '../../../../components/Select/Radio';
import {PreferenceContext} from '../../../../Hooks/useContext/Preference';
import CustomTextInput from '../../../../components/Input/CustomTextInput';

import Feather from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Octicons from 'react-native-vector-icons/Octicons';
import SuccessFailModal from '../../../../components/modal/SuccessFailModal';

import {REACT_NATIVE_GET_VACANCIES} from '@env';
import DatePicker from 'react-native-date-picker';
import {JOB_URL} from '../../../../config/api';

function AddEmployeeDetails({navigation, route}) {
  const passedData = route?.params?.jobData && route?.params?.jobData;

  const {translate} = useContext(PreferenceContext);
  const [date, setDate] = useState(new Date());
  const [open, setOpen] = useState(false);
  const [interview, setInterview] = useState(false);
  const [successModal, setSuccessModal] = useState({
    visibility: false,
    message: '',
    fail: false,
    title: '',
    id: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [matchFilter, setmatchFilter] = useState([]);
  const [jobData, setJobData] = useState({
    employment_type: '',
    minimum_experience: 0,
    maximum_experience: '',
    applicants_needed: 1,
    deadline: '2024-02-28T16:30:00.000Z',
    currency: 'ETB',
    minimum_salary: '',
    maximum_salary: '',
    pointOfContact: true,
    evaluation_criteria: matchFilter,
    gender: {id: 1, name: 'both'},
  });

  console.log(jobData);
  const [inputError, setinputError] = useState({
    employment_type: '',
    minimum_experience: '',
    maximum_experience: '',
    applicants_needed: '',
    deadline: '',
    currency: '',
    minimum_salary: '',
    maximum_salary: '',
    pointOfContact: '',
    evaluation_criteria: '',
  });

  useEffect(() => {
    handleValueChange('evaluation_criteria', matchFilter);
  }, [matchFilter]);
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

  const update = val => {
    if (matchFilter.includes(val)) {
      const updatedFilter = matchFilter.filter(item => item !== val);
      setmatchFilter(updatedFilter);
    } else {
      setmatchFilter([...matchFilter, val]);
    }
  };
  const filterOptions = [
    {
      id: '1',
      icon: (
        <MaterialCommunityIcons
          name="filter"
          size={24}
          color={color.light_primary}
        />
      ),
      label: 'filtering_and_selection',
    },

    {
      id: '2',
      icon: (
        <MaterialCommunityIcons
          name="certificate"
          size={24}
          color={color.light_primary}
        />
      ),
      label: 'KSA(Knowledge, Skills and Attitude)',
    },
    {
      id: '3',

      icon: <Octicons name="question" size={24} color={color.light_primary} />,
      label: 'Interview',
    },
  ];
  const handleClose = () => {
    setSuccessModal({
      ...successModal,
      visibility: false,
      message: '',
      fail: false,
      title: '',
      id: '',
    });
  };
  const handleDone = () => {
    setSuccessModal({
      ...successModal,
      visibility: true,
      message: 'vacancy added',
      fail: false,
      title: 'vacancy_added',
      id: 'Vacancy ID:5461656',
    });
    setTimeout(() => {
      handleClose();
      navigation.navigate('job-screen');
    }, 2000);
  };

  const validation0 = () => {
    if (jobData.employment_type == '') {
      setinputError({
        ...inputError,
        employment_type: 'employment_type_is_required',
      });
      return false;
    }
    return true;
  };

  const addVacancy = () => {
    setIsLoading(false);
    const url = `${JOB_URL}/vacancies`;
    const data = {
      employerType: passedData.employer_type,
      employer: 'Example Company',
      jobData: passedData.job_catagory,
      companyData: passedData.company_data,
      jobCategory: passedData.job_catagory.name,
      jobTitle: passedData.job_title,
      jobLocation: 'Location XYZ',
      jobLevel: passedData.job_level,
      applicantsNeeded: jobData.applicants_needed.toString(),
      jobType: jobData.employment_type,
      workingLocation: 'Office',
      educationLevel: passedData.education_level,
      // accomplishmentField: passedData.education,
      education: passedData.education,
      deadline: jobData.deadline,
      minExperience: jobData.minimum_experience.toString(),
      maxExperience: jobData.maximum_experience.toString(),
      maxSalary: Number(jobData.maximum_salary),
      minSalary: Number(jobData.minimum_salary),
      skills: passedData.skills,
      attitude: passedData.attitude,
      jobDescription: passedData.job_description,
      companyLocation: {
        id: 1,
        name: 'local',
      },
      verified: false,
      posted: false,
      gender: jobData.gender,
      hasPointOfContact: jobData.pointOfContact,
      fieldOfStudy: passedData.fieldOfStudy,
      evaluationCriteria: jobData.evaluation_criteria,
      vacancyEvaluationCriteria: jobData.evaluation_criteria,

      currency: 'ETB',
      companyRequirements: ['Team player', 'Problem-solving skills'],
      evaluator: 'abebe',
    };
console.log(data);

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
const dateString = jobData.deadline;
const dateSelected = new Date(dateString);

const day = dateSelected.getDate();
const monthIndex = dateSelected.getMonth();
const year = dateSelected.getFullYear();

const monthNames = [
  "January", "February", "March", "April", "May", "June", "July", 
  "August", "September", "October", "November", "December"
];

const formattedDate = `${day} ${monthNames[monthIndex]} ${year}`;
console.log(formattedDate);
console.log(jobData.deadline);
console.log(typeof(jobData.deadline));

  return (
    <View
      contentContainerStyle={{}}
      style={{backgroundColor: 'white', flex: 1}}>
      <SuccessFailModal
        modalVisibility={successModal.visibility}
        setModalVisibility={value =>
          setSuccessModal({...successModal, visibility: false})
        }
        title={successModal.title}
        message={successModal.message}
        id={successModal.id}
        fail={successModal.fail}
        handleClose={() => handleClose()}
      />

      <TransparentNav back={true} backLabel={`add_vacancy`} />
      <ScrollView
        contentContainerStyle={[
          {gap: 5, paddingBottom: 50, paddingHorizontal: 20},
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={[{flexDirection: 'row', justifyContent: 'space-between'}]}>
          <View>
            <CustomTextInput
              label={'minimum_experience'}
              placeholder={'experiance'}
              paddingVertical={5}
              input={jobData.minimum_experience}
              handleValueChange={handleValueChange}
              keyboardType={'phone-pad'}
              setInput={text => {
                handleValueChange('minimum_experience', text);
              }}
              error={inputError?.minimum_experience}
            />
          </View>
          <View>
            <CustomTextInput
              label={'maximum_experience'}
              placeholder={'maximum_experience'}
              paddingVertical={5}
              input={jobData.maximum_experience}
              keyboardType={'phone-pad'}
              setInput={text => {
                handleValueChange('maximum_experience', text);
              }}
              error={inputError?.maximum_experience}
            />
          </View>
        </View>

        <Text
          style={[textStyles.text_regular_gray, {textTransform: 'capitalize'}]}>
          {translate('gender')}
        </Text>
        <Radio
          data={[
            {id: 1, name: 'both'},
            {id: 2, name: 'female'},
            {id: 3, name: 'male'},
          ]}
          flex={true}
          selected={jobData.gender.id}
          setSelected={val => handleValueChange('gender', val)}
        />
        <View style={[{flexDirection: 'row', justifyContent: 'space-between'}]}>
          <View style={[{width: '49%'}]}>
            <CustomTextInput
              label={'applicants_needed'}
              placeholder={'applicants_needed'}
              paddingVertical={5}
              input={jobData.applicants_needed}
              keyboardType={'phone-pad'}
              setInput={text => {
                handleValueChange('applicants_needed', text);
              }}
              error={inputError?.applicants_needed}
            />
          </View>
          <View style={[{width: '49%'}]}>
            <Text
              style={[
                textStyles.text_regular,
                {
                  color: color.textGray,
                  padding: 5,
                  textTransform: 'capitalize',
                },
              ]}>
              {translate('deadline')}
            </Text>
            <TouchableOpacity
              onPress={() => setOpen(true)}
              style={[
                {
                  borderColor: color.outline,
                  borderWidth: 2,
                  padding: 10,
                  borderRadius: 10,
                },
              ]}>
              <Text>{jobData.deadline ? formattedDate : 'deadline'}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <DatePicker
          modal
          mode="date"
          theme="light"
          open={open}
          date={date}
          textColor={color.primary}
          onConfirm={date => {
            setOpen(false);
            handleValueChange('deadline', date);
            // setDate(date);
          }}
          onCancel={() => {
            setOpen(false);
          }}
        />
        <View style={[{flexDirection: 'row', justifyContent: 'space-between'}]}>
          <View style={[{width: '49%'}]}>
            <CustomDropDown
              currentSelected={jobData.employment_type}
              label={'employment_type'}
              data={[
                {id: 1, name: 'causal'},
                {id: 2, name: 'contract'},
                {id: 3, name: 'permanent'},
              ]}
              value={jobData.employment_type}
              setSelected={input => {
                setJobData({...jobData, employment_type: input});
                setinputError({
                  ...inputError,
                  employment_type: '',
                });
              }}
              error={inputError?.employment_type}
            />
        
          </View>
          <View style={[{width: '49%'}]}>
            <FilterInput
              label={'currency'}
              handleValueChange={handleValueChange}
              value={jobData.currency}
              data={['ETB', 'USD', 'EUR']}
              error={inputError?.currency}
            />
          </View>
        </View>

        <View
          style={[
            {
              flexDirection: 'row',
              width: '100%',
              justifyContent: 'space-between',
            },
          ]}>
          <View style={[{width: '49%'}]}>
            <CustomTextInput
              label={'minimum_salary'}
              placeholder={'minimum_salary'}
              paddingVertical={5}
              input={jobData.minimum_salary}
              keyboardType={'phone-pad'}
              setInput={text => {
                handleValueChange('minimum_salary', text);
              }}
              error={inputError?.minimum_salary}
            />
          </View>
          <View style={[{width: '49%'}]}>
            <CustomTextInput
              label={'maximum_salary'}
              placeholder={'maximum_salary'}
              paddingVertical={5}
              input={jobData.maximum_salary}
              keyboardType={'phone-pad'}
              setInput={text => {
                handleValueChange('maximum_salary', text);
              }}
              error={inputError?.maximum_salary}
            />
          </View>
        </View>

        <Text
          style={[textStyles.text_regular_gray, {textTransform: 'capitalize'}]}>
          {translate('requires_point_of_contact')}
        </Text>
        <Radio
          data={[
            {id: 1, name: 'yes', value: true},
            {id: 2, name: 'no', value: false},
          ]}
          flex={true}
          selected={jobData.pointOfContact == true ? 1 : 2}
          setSelected={val => handleValueChange('pointOfContact', val.value)}
        />
        <View>
          <Text
            style={[
              textStyles.text_regular,
              {textTransform: 'capitalize', paddingVertical: 10},
            ]}>
            {translate('evaluation_criteria')}
          </Text>
          <View
            style={[
              {
                borderWidth: 1,
                borderColor: color.outline,
                padding: 10,
                borderRadius: 5,
                marginBottom: 20,
              },
            ]}>
            {filterOptions &&
              filterOptions.map((item, index) => {
                return (
                  <View
                    key={index}
                    style={[{flexDirection: 'row', gap: 10, padding: 5}]}>
                    <TouchableOpacity onPress={() => update(item.label)}>
                      <Feather
                        name={
                          matchFilter.includes(item.label)
                            ? 'check-square'
                            : 'square'
                        }
                        size={24}
                        color={color.textGray}
                      />
                    </TouchableOpacity>
                    {/* {item?.icon} */}

                    <Text
                      style={[
                        textStyles.text_regular,
                        {textTransform: 'capitalize'},
                      ]}>
                      {translate(item?.label)}
                    </Text>
                  </View>
                );
              })}
          </View>
        </View>
        {/* <View
          style={[
            {
              flexDirection: 'row',
              alignItems: 'center',
              gap: 30,
              width: Dimensions.get('window').width - 40,
            },
          ]}>
          <Text style={[textStyles.text_regular, {flex: 1}]}>
            is there a job interview ?
          </Text>
          <TouchableOpacity onPress={() => setInterview(!interview)}>
            <MaterialCommunityIcons
              name={
                interview
                  ? 'toggle-switch-outline'
                  : 'toggle-switch-off-outline'
              }
              size={50}
              color={interview ? color.green : color.textGray}
            />
          </TouchableOpacity>
        </View> */}
        <View
          style={[
            {
              flexDirection: 'row',
              width: '100%',
              justifyContent: 'space-between',
            },
          ]}>
          <View style={[{width: '60%'}]}>
            <Button
              label={'add_another_vacancy'}
              // btnBG={color.primary}
              theme={'secondary'}
              textcolor={color.primary}
              onPress={() => {
                navigation.navigate('add-vacancy-details');
                // navigation.navigate('add-employee-details');
                // validation0();
                // Alert.alert('add another vacancy');
                // if (validation0() == true) {
                //   Alert.alert('vacancy Added');
                // }
              }}
            />
          </View>
          <View style={[{width: '38%'}]}>
            <Button
              label={'Done'}
              btnBG={color.primary}
              textcolor={color.white}
              onPress={() => {
                validation0();
                if (validation0() == true) {
                  addVacancy();
                }
                // handleDone()

                // if (validation0() == true) {
                //   Alert.alert('vacancy Added');
                // }
              }}
            />
          </View>
        </View>
      </ScrollView>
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

export default AddEmployeeDetails;
