import React, {useContext, useEffect, useState} from 'react';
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

function AddVacancy({navigation}) {
  const {translate} = useContext(PreferenceContext);
  const [filter, setFilter] = useState('by_company');
  const [step, setstep] = React.useState(0);
  const [selectView, setSelectView] = useState('1');
  const [company_dataType, setcompany_dataType]=useState('')

  const allCompany=[{company_id:1,name: 'awash bank'},
  {company_id:2,name: 'hibret bank'},
  {company_id:3,name: 'commercial bank'},
  {company_id:4,name: 'dembel city center'},
  {company_id:5,name: 'shoa super market'},]

  const allPresonalcompany_datas=[{company_data_id:1,name: 'abebe alemi'},
  {company_data_id:2,name: 'denait alemu'},
  {company_data_id:3,name: 'natnael desta'},
  {company_data_id:4,name: 'kirubel asrat'},
  {company_data_id:5,name: 'shoa super market'},]

  const allJob=[{job_id:1,name: 'accountant'},
  {job_id:2,name: 'sales'},
  {job_id:3,name: 'cleaner'},
  {job_id:4,name: 'security guard'},
  {job_id:5,name: 'secretary'},]


  const [vacancyData, setvacancyData] = useState({
    company_data_type: {id: 1, name: 'Company'},
    company_data:'',
    company_data:"",
    job:'',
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
    company_data_type: '',
    company_data:'',
    job:'',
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
    if (vacancyData.job_catagory == '') {
      setinputError({
        ...inputError,
        job_catagory: 'job_catagory_is_required',
      });
      return false;
    }
    if (vacancyData.job_title == '') {
      setinputError({
        ...inputError,
        job_title: 'job_title_is_required',
      });
      return false;
    }

    if (vacancyData.education == '') {
      setinputError({
        ...inputError,
        education: 'education_is_required',
      });
      return false;
    }

    return true;
  };

  const validation1 = () => {
    if (vacancyData.education_level == '') {
      setinputError({
        ...inputError,
        education_level: 'education_level_is_required',
      });
      return false;
    }

    if (vacancyData.min_experience == '') {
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
useEffect(()=>{
console.log(vacancyData.company_data_type)
},[vacancyData.company_data_type])

  const handleValueChange = (label, value) => {
    setvacancyData({
      ...vacancyData,
      [label]: value,
    });
    setinputError({
      ...inputError,
      [label]: '',
    });
  };

  const setSelectedLocation = value => {
    setvacancyData({
      ...vacancyData,
      company_location: value,
    });
  };

  return (
    <View style={{backgroundColor: 'white', flex: 1}}>
      <TransparentNav back={true} backLabel={'company_data'} />
      <ScrollView
        contentContainerStyle={[
          {
            gap: 10,
            paddingBottom: 50,
            paddingHorizontal: 20,
            flex: 1,
            justifyContent: 'space-between',
          },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={[{gap: 20}]}>
          <View>
            <Text
              style={[
                textStyles.text_regular_gray,
                {textTransform: 'capitalize'},
              ]}>
              {translate('select_company_data_type')}
            </Text>
            <Radio
              data={[
                {id: 1, name: 'Company'},
                {id: 2, name: 'Personal'},
              ]}
              flex={true}
              selected={vacancyData.company_data_type?.id}
              // setSelected={setcompany_dataType}
              setSelected={value =>
                setvacancyData({
                  ...vacancyData,
                  company_data_type: value,
                  company_data: '',
                })
              }
            />
          </View>

          {vacancyData.company_data_type.id == '1' ? (
            <CustomDropDown
              currentSelected={vacancyData.company_data}
              label={'select_company'}
              data={allCompany}
              onPressAdd={() => navigation.navigate('add-company')}
              value={vacancyData.company_data}
              setSelected={input => {
                setvacancyData({...vacancyData, company_data: input});
                setinputError({
                  ...inputError,
                  company_data: '',
                });
              }}
              error={inputError?.company_data}
            />
          ) : null}
          {vacancyData.company_data_type.id == '2' ? (
            <CustomDropDown
              currentSelected={vacancyData.company_data}
              label={'select_company_data_person'}
              data={allPresonalcompany_datas}
              onPressAdd={() => navigation.navigate('add-personal-company_data')}
              value={vacancyData.company_data}
              setSelected={input => {
                setvacancyData({...vacancyData, company_data: input});
                setinputError({
                  ...inputError,
                  company_data: '',
                });
              }}
              error={inputError?.company_data}
            />
          ) : null}
          {vacancyData.company_data != '' ? (
            <CustomDropDown
              currentSelected={vacancyData.job}
              label={'select_job'}
              data={allJob}
              onPressAdd={() => navigation.navigate('add-Job-only')}
              value={vacancyData.job}
              setSelected={input => {
                setvacancyData({...vacancyData, job: input});
                setinputError({
                  ...inputError,
                  job: '',
                });
              }}
              error={inputError?.job}
            />
          ) : null}
        </View>

        <Button
          label={'next'}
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

export default AddVacancy;
