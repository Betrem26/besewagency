import React, {useContext, useState} from 'react';
import {View, ScrollView, Alert, TouchableOpacity, Text, Dimensions} from 'react-native';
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

function AddJobDetails({navigation}) {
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
  const [saveTemplate, setSaveTemplate]=useState(false)
  return (
    <View
      contentContainerStyle={{}}
      style={{backgroundColor: 'white', flex: 1}}>
      <TransparentNav back={true} backLabel={'add_vacancy'} />
      <ScrollView
        contentContainerStyle={[
          {gap: 10, paddingBottom: 50, paddingHorizontal: 20},
        ]}
        showsVerticalScrollIndicator={false}>
        <View
          style={[
            {
              flexDirection: 'row',
              gap: 30,
              width: Dimensions.get('window').width - 40,
              paddingVertical: 10,
            },
          ]}>
          <Text style={[textStyles.text_regular, {flex: 1}]}>
            create a template for this job under "ABC Company" for later use
          </Text>
          <TouchableOpacity onPress={() => setSaveTemplate(!saveTemplate)}>
            <MaterialCommunityIcons
              name={
                saveTemplate
                  ? 'toggle-switch-outline'
                  : 'toggle-switch-off-outline'
              }
              size={50}
              color={saveTemplate ? color.green : color.textGray}
            />
          </TouchableOpacity>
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
        <View style={[{backgroundColor: color.white_primary}]}>
          <Text
            style={[
              textStyles.text_regular,
              {fontSize: scale(18), padding: 10},
            ]}>
            KSA
          </Text>
        </View>
        <View style={[{}]}>
          <Text style={[textStyles.text_regular, {fontSize: scale(18)}]}>
            {translate('knowledge')}
          </Text>
        </View>
        <View>
          <View style={[{flexDirection: 'row', justifyContent:'space-between'}]}>
            <View style={[{width:'49%'}]}>
              <Button label={'certifications'} theme={'primary'} height={35} borderRadius={25}/>
            </View>
             <View style={[{width:'49%'}]}>
              <Button label={'add'} theme={'secondary'} height={35} borderRadius={25}/>
            </View>
           
          </View>
        </View>
        {/* <FilterInput
          label={'education'}
          handleValueChange={handleValueChange}
          value={jobData.education}
          data={['computer_science', 'accounting', 'marketing_managment']}
          error={inputError?.education}
        /> */}
        <Text
          style={[
            textStyles.text_Bold,
            {
              textTransform: 'capitalize',
         
              fontSize: 18,
              paddingVertical: 10,
            },
          ]}>
          {translate('skills_required')}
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
          currentSelected={jobData.professional_skills}
          onSelect={selectedKeywords =>
            setJobData(prevJobData => ({
              ...prevJobData,
              professional_skills: selectedKeywords,
            }))
          }
        />
        <Text
          style={[
            textStyles.text_Bold,
            {
              textTransform: 'capitalize',
       
              fontSize: 18,
              paddingVertical: 10,
            },
          ]}>
          {translate('Attitude')}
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
          currentSelected={jobData.personal_skills}
          onSelect={selectedKeywords =>
            setJobData(prevJobData => ({
              ...prevJobData,
              personal_skills: selectedKeywords,
            }))
          }
        />

        <Button
          label={'Next'}
          btnBG={color.primary}
          textcolor={color.white}
          onPress={() => {
            navigation.navigate('add-employee-details');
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

export default AddJobDetails;
