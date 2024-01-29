import React, { useContext, useState } from 'react'
import { Text, TouchableOpacity, View } from 'react-native';
import CustomTextInput from '../../../../../components/Input/CustomTextInput';
import { PreferenceContext } from '../../../../../Hooks/useContext/Preference';
import CustomDropDown from '../../../../../components/Input/CustomDropDown';
import { scale } from 'react-native-size-matters';
import FilterInput from '../../../../../components/Input/FilterInput';
import FileUpload from '../../../../../components/Input/FileUpload';
import { color, textStyles } from '../../../../../styles/Styles';
import Radio from '../../../../../components/Select/Radio';
import MultiSelect from '../../../../../components/Input/MultiSelect';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import Button from '../../../../../components/Button/Button';
import FilterSelect from '../../../../../components/Select/FilterSelect';
import BottomModal from '../../../../../components/modal/BottomModal';

function JobInformation({
  candidateData,
  setcandidateData,
  inputError,
  setinputError,
  handleValueChange,
  setSelectedContact,
  selectedVal,
  All
}) {
  const {translate} = useContext(PreferenceContext);
const jobPostData = [
  {id: 1, job: 'accounting', company: 'global services plc'},
  {id: 2, job: 'marketing', company: 'awash bank'},
  
  {id: 3, job: 'cleaner', company: 'smart plc'},
  {id: 4, job: 'guard', company: 'global services plc'},
];
  const [selectedVacancy, setselectedVacancy] = useState([]);
  const [showFilterModal, setShowFilterModal] = useState(false);
  return (
    <View>
      <FilterInput
        label={'job_catagory'}
        handleValueChange={handleValueChange}
        value={candidateData.job_catagory}
        data={['engineering', 'accounting', 'health']}
        error={inputError?.job_catagory}
      />
      <FilterInput
        label={'job_title'}
        handleValueChange={handleValueChange}
        value={candidateData.job_title}
        data={['accountatnt', 'doctor', 'web_developer']}
        error={inputError?.job_title}
      />
      <CustomDropDown
        currentSelected={candidateData.experience_level}
        label={'experience_level'}
        data={[
          {id: 1, name: '0-2 years'},
          {id: 2, name: '2-5 years'},
          {id: 3, name: '5-8 years'},
          {id: 4, name: '8-10 years'},
          {id: 5, name: 'above 10 years'},
          {id: 6, name: 'none'},
        ]}
        value={candidateData.education_level}
        setSelected={input => {
          setcandidateData({...candidateData, education_level: input});
          setinputError({
            ...inputError,
            education_level: '',
          });
        }}
        error={inputError?.gender}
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
        {translate('professional_skills_needed')}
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
        currentSelected={candidateData.skills}
        onSelect={selectedKeywords =>
          setcandidateData(prevcandidateData => ({
            ...prevcandidateData,
            skills: selectedKeywords,
          }))
        }
      />
      <View
        style={[
          {
            flexDirection: 'row',
            justifyContent: 'space-between',
            padding: 10,
            alignItems: 'center',
          },
        ]}>
        <Text
          style={[
            textStyles.text_regular,
            {textTransform: 'capitalize', fontSize: scale(18)},
          ]}>
          {translate('from_your_job_posts')}
        </Text>
        <TouchableOpacity
        onPress={()=>setShowFilterModal(true)}
          style={[
            {
              flexDirection: 'row',
              alignItems: 'center',
              borderWidth: 1,
              paddingVertical: 3,
              borderColor: color.outline,
              borderRadius: 5,
              paddingHorizontal: 10,
            },
          ]}>
          <Text style={[textStyles.text_regular_gray, {}]}>Filter</Text>
          <MaterialIcons name="filter-list" size={25} color={color.textGray} />
        </TouchableOpacity>
      </View>
      <View
        style={[
          {
            borderWidth: 1,
            borderRadius: 10,
            borderColor: color.outline,
          },
        ]}>
        {jobPostData &&
          jobPostData.map((item, index) => {
            return (
              <View
                key={index}
                style={[
                  {
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    borderBottomWidth: 1,
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 10,
                    borderColor: color.outline,
                  },
                ]}>
                <View>
                  <Text
                    style={[
                      textStyles.text_regular,
                      {textTransform: 'capitalize'},
                    ]}>
                    {item.job}
                  </Text>
                  <Text
                    style={[
                      textStyles.text_regular,
                      {color: color.primary, textTransform: 'capitalize'},
                    ]}>
                    {item.company}
                  </Text>
                </View>
                <MaterialIcons
                  name="radio-button-off"
                  size={24}
                  color="black"
                />
              </View>
            );
          })}
      </View>
      <BottomModal
        modalVisible={showFilterModal}
        setModalVisible={setShowFilterModal}
        innerModal={
          <View
            style={[
              {
                backgroundColor: 'white',
                borderTopLeftRadius: 20,
                borderTopRightRadius: 20,
                padding: 20,
                minHeight: 480,
              },
            ]}>
            <Text
              style={[
                textStyles.text_regular,
                {textAlign: 'center', textTransform: 'capitalize', padding: 10},
              ]}>
              {translate('filter')}
            </Text>
            <FilterSelect
              title={'Salary'}
              data={All}
              selectedVacancy={selectedVacancy}
              selectedVal={selectedVal}
              filter={[
                {filter: '1000 - 2000'},
                {filter: '2000 - 4000'},
                {filter: '4000 - 8000'},
                {filter: '>8000'},
              ]}
            />
            <FilterSelect
              title={'city'}
              data={All}
              selectedVacancy={selectedVacancy}
              selectedVal={selectedVal}
              filter={[
                {filter: 'Addis Ababa'},
                {filter: 'Dire Dawa'},
                {filter: 'Harar'},
              ]}
            />
            <Button
              theme={'primary'}
              label={'apply_filters'}
              height={40}
              onPress={() => {
                setShowFilterModal(false);
              }}
            />
          </View>
        }
      />
    </View>
  );
}
export default JobInformation