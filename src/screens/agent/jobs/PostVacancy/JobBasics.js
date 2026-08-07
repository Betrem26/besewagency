import React, {useContext, useEffect, useState} from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';
import Input from '../../../../components/Input/Input';
import FilterInput from '../../../../components/Input/FilterInput';
import CustomTextInput from '../../../../components/Input/CustomTextInput';
import BottomModal from '../../../../components/modal/BottomModal';
import FilterModal from '../../../../components/modal/FilterModal';
import RadioButton from '../../../../select/RadioButton';
import {color, textStyles} from '../../../../styles/Styles';
import Button from '../../../../components/Button/Button';
import CustomDropDown from '../../../../components/Input/CustomDropDown';
import { scale } from 'react-native-size-matters';
import { PreferenceContext } from '../../../../Hooks/useContext/Preference';

import {JOB_URL} from '../../../../config/api';

function JobBasics({jobData,setJobData, inputError, setinputError, route}) {

  const {translate} = useContext(PreferenceContext);
  const [showJobType, setshowJobType] = useState(false);
  const [jobTypeList, setJobTypeList] = useState([
    'remote',
    'office',
    'on-site',
  ]);
    const [category, setcategory] = useState('');
    const [categoryList, setcategoryList] = useState('');
    const [showaddCatagory, setshowaddCatagory] = useState(false);
console.log({jobData: jobData});
  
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
  const updatedData =
    categoryList &&
    categoryList.map(obj => {
      const {categoryName, ...rest} = obj;
      return {name: categoryName, ...rest};
    });

  return (
    <ScrollView
      contentContainerStyle={[{gap: 10, paddingBottom: 50}]}
      showsVerticalScrollIndicator={false}>
      <CustomDropDown
        currentSelected={
          updatedData && updatedData?.filter(
            item => item.name == jobData.jobCategory,
          )[0]
        }
        label={'job_catagory'}
        data={updatedData}
        value={jobData.jobCategory}
        setSelected={input => {
          setJobData({...jobData, jobCategory: input});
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
          value={jobData.jobTitle}
          data={['accountant', 'cleaner', 'hair_dresser']}
          error={inputError?.jobTitle}
        />
      </View>
      <CustomTextInput
        label={'number_of_applicants_needed'}
        placeholder={'enter_here'}
        paddingVertical={5}
        keyboardType={'phone-pad'}
        input={jobData.applicantsNeeded}
        setInput={text => {
          setJobData({...jobData, applicantsNeeded: text}),
            setinputError({
              ...inputError,
              applicantsNeeded: '',
            });
        }}
        error={inputError?.applicantsNeeded}
      />
      <FilterInput
        label={'job_location'}
        handleValueChange={handleValueChange}
        placeholder={'enter_here'}
        value={jobData.jobLocation}
        data={['office', 'on-site', 'remote']}
        error={inputError?.job_location}
      />

      <CustomDropDown
        currentSelected={jobData.jobType}
        label={'job_type'}
        data={[
          {id: 1, name: 'causal'},
          {id: 2, name: 'contract'},
          {id: 3, name: 'permanent'},
        ]}
        value={jobData.jobType}
        setSelected={input => {
          setJobData({...jobData, jobType: input});
          setinputError({
            ...inputError,
            job_type: '',
          });
        }}
        error={inputError?.job_type}
      />
      {/* <FilterInput
        label={'working_location'}
        handleValueChange={handleValueChange}
        placeholder={'enter_here'}
        value={jobData.working_location}
        data={['addis_abeba', 'jimma', 'bole', 'kazanchis']}
        error={inputError?.working_location}
      /> */}
      <BottomModal
        modalVisible={showJobType}
        setModalVisible={setshowJobType}
        innerModal={
          <View
            style={[
              {
                backgroundColor: 'white',

                borderWidth: 1,
                borderTopLeftRadius: 20,
                borderTopRightRadius: 20,

                padding: 20,
              },
            ]}>
            {jobTypeList &&
              jobTypeList.map((type, index) => {
                return (
                  <RadioButton
                    color={color.primary}
                    value={jobData.job_type}
                    name={type}
                    key={index}
                    // status={jobData.job_type === name ? 'checked' : 'unchecked'}
                    // onPress={() => handleRadioCheck(name)}
                  />
                );
              })}
          </View>
        }
      />
    </ScrollView>
  );
}

export default JobBasics;
