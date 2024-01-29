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

function AddPersonalEmployer({navigation}) {
  const {translate} = useContext(PreferenceContext);
  const [step, setstep] = React.useState(0);


  const [employerPersonData, setemployerPersonData] = useState({
    first_name:'',
    last_name:'',
    phone_number:'',
    region:'',
    city:'',
    id_type:'',
    id_number:'',
  });
  const [inputError, setinputError] = useState({
    first_name:'',
    last_name:'',
    phone_number:'',
    region:'',
    city:'',
    id_type:'',
    id_number:'',
  });
  const validation0 = () => {
    if (employerPersonData.job_catagory == '') {
      setinputError({
        ...inputError,
        job_catagory: 'job_catagory_is_required',
      });
      return false;
    }
    if (employerPersonData.job_title == '') {
      setinputError({
        ...inputError,
        job_title: 'job_title_is_required',
      });
      return false;
    }

    if (employerPersonData.education == '') {
      setinputError({
        ...inputError,
        education: 'education_is_required',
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


  const handleValueChange = (label, value) => {
    setemployerPersonData({
      ...employerPersonData,
      [label]: value,
    });
    setinputError({
      ...inputError,
      [label]: '',
    });
  };

  const setSelectedLocation = value => {
    setemployerPersonData({
      ...employerPersonData,
      company_location: value,
    });
  };
  return (
    <View
      contentContainerStyle={{}}
      style={{backgroundColor: 'white', flex: 1}}>
      <TransparentNav back={true} backLabel={'add_personal_employer'} />
      <ScrollView
        contentContainerStyle={[
          {gap: 10, paddingBottom: 50, paddingHorizontal: 20},
        ]}
        showsVerticalScrollIndicator={false}>
     
 
     <View>
          
          <CustomTextInput
            label={'employer_first_name'}
            placeholder={'employer_first_name'}
            paddingVertical={5}
            // input={employerData.employer}
            // setInput={text => {
            //   setemployeeData({...employerData, employer: text}),
            //     setinputError({
            //       ...inputError,
            //       employer: '',
            //     });
            // }}
            // error={employerError?.employer}
          />
          <CustomTextInput
            label={'employer_last_name'}
            placeholder={'employer_last_name'}
            paddingVertical={5}
            // input={employerData.employer}
            // setInput={text => {
            //   setemployeeData({...employerData, employer: text}),
            //     setinputError({
            //       ...inputError,
            //       employer: '',
            //     });
            // }}
            // error={employerError?.employer}
          />
          <CustomTextInput
            label={'phone_number'}
            placeholder={'phone_number'}
            paddingVertical={5}
            // input={employerData.employer}
            // setInput={text => {
            //   setemployeeData({...employerData, employer: text}),
            //     setinputError({
            //       ...inputError,
            //       employer: '',
            //     });
            // }}
            // error={employerError?.employer}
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
                label={'type'}
                handleValueChange={handleValueChange}
                // value={candidateData.region}
                data={['kebele', 'passport', 'driving_liscence']}
                // error={inputError?.region}
              />
            </View>
            <View style={[{width: '48%'}]}>
              <CustomTextInput
                label={'id_number'}
                placeholder={'id_number'}
                paddingVertical={5}
                // input={employerData.employer}
                // setInput={text => {
                //   setemployeeData({...employerData, employer: text}),
                //     setinputError({
                //       ...inputError,
                //       employer: '',
                //     });
                // }}
                // error={employerError?.employer}
              />
            </View>
          </View>
        </View>

        <Button
          label={'Submit'}
          btnBG={color.primary}
          textcolor={color.white}
          onPress={() => {
            navigation.navigate('addJob');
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

export default AddPersonalEmployer;
