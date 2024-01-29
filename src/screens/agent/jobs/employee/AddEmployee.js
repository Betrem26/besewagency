import React, {useContext, useState} from 'react';
import {View, ScrollView, Alert, TouchableOpacity, Text} from 'react-native';
import TransparentNav from '../../../../components/TopNavigation/TransparentNav/TransparentNav';
import Button from '../../../../components/Button/Button';
import {color} from '../../../../styles/Styles';
import Entypo from 'react-native-vector-icons/Entypo';
import LinearGradient from 'react-native-linear-gradient';
import {scale} from 'react-native-size-matters';
import TopFilterMenu from '../../../../components/Menu/TopFilterMenu';

import DecisionModal from '../../../../components/modal/DecisionModal';
import {PreferenceContext} from '../../../../Hooks/useContext/Preference';
import BottomModal from '../../../../components/modal/BottomModal';
import CustomTextInput from '../../../../components/Input/CustomTextInput';
import CustomDropDown from '../../../../components/Input/CustomDropDown';

export default function AddEmployee({navigation}) {
  const {translate} = useContext(PreferenceContext);
  const [filter, setFilter] = useState('by_company');
  const [step, setstep] = React.useState(0);
  const [selectView, setSelectView] = useState('1');

  const ViewList = [
    {
      id: 1,
      title: 'single_job_post',
      desc: 'post_each_job_individually',
    },
    {
      id: 2,
      title: 'grid_ayout',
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
  const [employeeData, setemployeeData] = useState({
    first_name: '',
    last_name: '',
    phone_number: '+251',
    address: 'addis ababa',
    id_type:    {name: 'kebele'},
    id_number: '',
 
  });
    const [inputError, setinputError] = useState({
      first_name: '',
      last_name: '',
      phone_number: '',
      address: '',
      id_type: '',
      id_number: '',
    });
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
        backLabel={'add_employee'}
       
      />

      <View
        style={[
          {flex: 1, backgroundColor: color.white, padding: 20, paddingTop: 0},
        ]}>
        <CustomTextInput
          label={'first_name'}
          placeholder={'enter_here'}
          paddingVertical={5}
          input={employeeData.first_name}
          setInput={text => {
            setemployeeData({...employeeData, first_name: text}),
              setinputError({
                ...inputError,
                first_name: '',
              });
          }}
          error={inputError?.first_name}
        />
        <CustomTextInput
          label={'last_name'}
          placeholder={'enter_here'}
          paddingVertical={5}
          input={employeeData.last_name}
          setInput={text => {
            setemployeeData({...employeeData, last_name: text}),
              setinputError({
                ...inputError,
                last_name: '',
              });
          }}
          error={inputError?.last_name}
        />
        <CustomTextInput
          label={'phone_number'}
          placeholder={'enter_here'}
          paddingVertical={5}
          keyboardType={'phone-pad'}
          input={employeeData.phone_number}
          setInput={text => {
            setemployeeData({...employeeData, phone_number: text}),
              setinputError({
                ...inputError,
                phone_number: '',
              });
          }}
          error={inputError?.phone_number}
        />
        <CustomTextInput
          label={'address'}
          placeholder={'enter_here'}
          paddingVertical={5}
          input={employeeData.address}
          setInput={text => {
            setemployeeData({...employeeData, address: text}),
              setinputError({
                ...inputError,
                address: '',
              });
          }}
          error={inputError?.address}
        />
        <View
          style={[{flexDirection: 'row', alignItems: 'flex-start', width: '100%', justifyContent:'space-between'}]}>
          <View
            style={[
              { width: '35%'},
            ]}>
            <CustomDropDown
              currentSelected={employeeData.id_type}
              label={'id_type'}
              data={[
                {name: 'kebele'},
                {name: 'national id'},
                {name: 'driving liscence'},
                {name: 'passport'},
              ]}
              value={employeeData.id_type}
              setSelected={input => {
                setJobData({...employeeData, id_type: input});
                setinputError({
                  ...inputError,
                  id_type: '',
                });
              }}
              error={inputError?.id_type}
            />
          </View>
          <View style={[{width: '60%'}]}>
            <CustomTextInput
            height={40}
              label={'id_number'}
              placeholder={'enter_here'}
              paddingVertical={5}
              keyboardType={'phone-pad'}
              input={employeeData.id_number}
              setInput={text => {
                setemployeeData({...employeeData, id_number: text}),
                  setinputError({
                    ...inputError,
                    id_number: '',
                  });
              }}
              error={inputError?.id_number}
            />
          </View>
        </View>
      </View>
      <View style={[{padding:20, backgroundColor:'white'}]}>
        <Button
          label={'Submit'}
          btnBG={color.primary}
          textcolor={color.white}
          onPress={() => {
            Alert.alert('employee Added');
          }}
        />
      </View>
    </View>
  );
}
