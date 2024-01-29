import React, {useContext, useState} from 'react';
import {View, ScrollView, Alert, TouchableOpacity, Text, Touchable} from 'react-native';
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
import Radio from '../../../../components/Select/Radio';
import FileUpload from '../../../../components/Input/FileUpload';

function AddNewEmployer({navigation}) {
  const {translate} = useContext(PreferenceContext);
  const [filter, setFilter] = useState('by_company');
  const [step, setstep] = React.useState(0);
  const [selectView, setSelectView] = useState('1');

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
    job_description: '',
    company_location: {id: 1, name: 'local'},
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
    job_description: '',
    company_location: '',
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

  const setSelectedLocation = value => {
    setJobData({
      ...jobData,
      company_location: value,
    });
  };
  return (
    <View
      contentContainerStyle={{}}
      style={{backgroundColor: 'white', flex: 1}}>
      <TransparentNav back={true} backLabel={'add_new_employer'} />
      <ScrollView
        contentContainerStyle={[
          {gap: 10, paddingBottom: 50, paddingHorizontal: 20},
        ]}
        showsVerticalScrollIndicator={false}>
     
 
        <View>
          <CustomTextInput
            label={'company_name'}
            placeholder={'company_name'}
            paddingVertical={5}
            input={jobData.company}
            setInput={text => {
              setemployeeData({...jobData, company: text}),
                setinputError({
                  ...inputError,
                  company: '',
                });
            }}
            error={inputError?.company}
          />
          
          <CustomTextInput
            label={'liscence_number'}
            placeholder={'liscence_number'}
            paddingVertical={5}
            input={jobData.liscence_number}
            setInput={text => {
              setemployeeData({...jobData, liscence_number: text}),
                setinputError({
                  ...inputError,
                  liscence_number: '',
                });
            }}
            error={inputError?.liscence_number}
          />
          <CustomTextInput
            label={'phone_number'}
            placeholder={'phone_number'}
            paddingVertical={5}
            input={jobData.phone_number}
            keyboardType={'phone-pad'}
            setInput={text => {
              setemployeeData({...jobData, phone_number: text}),
                setinputError({
                  ...inputError,
                  phone_number: '',
                });
            }}
            error={inputError?.phone_number}
          />
    
          <View
            style={[
              {
                flexDirection: 'row',
                width: '100%',
                justifyContent: 'space-between',
              },
            ]}>
            <View style={[{width: '48%'}]}>
              <FilterInput
                label={'region'}
                handleValueChange={handleValueChange}
                // value={candidateData.region}
                data={['addis_ababa', 'amhara', 'tigray']}
                // error={inputError?.region}
              />
            </View>
            <View style={[{width: '48%'}]}>
              <FilterInput
                label={'city'}
                handleValueChange={handleValueChange}
                // value={candidateData.city}
                data={['addis_ababa', 'gondar', 'mekele']}
                // error={inputError?.city}
              />
            </View>
          </View>


          <TouchableOpacity
            style={[
              {
                borderWidth: 1,
                borderColor: color.primary,
                padding: 10,
                borderRadius: 10,
                flexDirection: 'row',
                gap: 10,
              },
            ]} onPress={()=>navigation.navigate('map')}>
            <MaterialCommunityIcons
              name="map-marker-radius-outline"
              size={24}
              color={color.primary}
            />
            <Text
              style={[
                textStyles.text_regular,
                {textTransform: 'capitalize', color: color.primary},
              ]}>
              {translate('add_current_location')}
            </Text>
          </TouchableOpacity>
        </View>

        <Button
          label={'Submit'}
          btnBG={color.primary}
          textcolor={color.white}
          onPress={() => {
            navigation.navigate('add-vacancy-details');
            // validation0();

            // if (validation0() == true) {
            //   Alert.alert('Job Added');
            // }
          }}
        />
      </ScrollView>
    </View>
  );
}

export default AddNewEmployer;
