import React, {useContext, useState} from 'react';
import {ScrollView, Text, View} from 'react-native';
import Input from '../../../../components/Input/Input';
import FilterInput from '../../../../components/Input/FilterInput';
import CustomTextInput from '../../../../components/Input/CustomTextInput';
import BottomModal from '../../../../components/modal/BottomModal';
import FilterModal from '../../../../components/modal/FilterModal';
import RadioButton from '../../../../select/RadioButton';
import {color, textStyles} from '../../../../styles/Styles';
import Button from '../../../../components/Button/Button';
import CustomDropDown from '../../../../components/Input/CustomDropDown';
import { PreferenceContext } from '../../../../Hooks/useContext/Preference';
import MultiSelect from '../../../../components/Input/MultiSelect';

function EmployeeNedded({jobData, setJobData, inputError,setinputError}) {
  const {translate} = useContext(PreferenceContext);
  const [showJobType, setshowJobType] = useState(false);
  const [jobTypeList, setJobTypeList] = useState([
    'remote',
    'office',
    'on-site',
  ]);
 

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
  return (
    <ScrollView
      style={[{gap: 10}]}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[{paddingBottom: 50}]}>
      <CustomDropDown
        currentSelected={jobData.educationLevel}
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
        value={jobData.educationLevel}
        setSelected={input => {
          setJobData({...jobData, educationLevel: input});
          setinputError({
            ...inputError,
            education_level: '',
          });
        }}
        error={inputError?.education_level}
      />

      {jobData?.educationLevel?.id > 5 ? (
        <FilterInput
          label={'education'}
          handleValueChange={handleValueChange}
          value={jobData.education}
          data={['computer_science', 'accounting', 'marketing_managment']}
          error={inputError?.education}
        />
      ) : null}
      <Text
        style={[
          textStyles.text_Bold,
          {textTransform: 'capitalize', color: color.textGray, fontSize: 18},
        ]}>
        {translate('experience')}({translate('in_years')})
      </Text>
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
            label={'min'}
            placeholder={'enter_here'}
            paddingVertical={5}
            keyboardType={'phone-pad'}
            input={jobData.minExperience}
            setInput={text => {
              setJobData({...jobData, minExperience: text}),
                setinputError({
                  ...inputError,
                  min_experience: '',
                });
            }}
            error={inputError?.min_experience}
          />
        </View>
        <View style={[{width: '49%'}]}>
          <CustomTextInput
            optional={true}
            label={'max'}
            placeholder={'enter_here'}
            input={jobData.maxExperience}
            paddingVertical={5}
            keyboardType={'phone-pad'}
            setInput={text => setJobData({...jobData, maxExperience: text})}
          />
        </View>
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
        ]}
        currentSelected={jobData.skills}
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
        ]}
        currentSelected={jobData.attitude}
        onSelect={selectedKeywords =>
          setJobData(prevJobData => ({
            ...prevJobData,
            personal_skills: selectedKeywords,
          }))
        }
      />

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
            ]}></View>
        }
      />
    </ScrollView>
  );
}

export default EmployeeNedded;
