import React, { useContext, useState } from 'react'
import { Alert, Dimensions, ScrollView, Text, TouchableOpacity, View } from 'react-native'
import TransparentNav from '../../../../components/TopNavigation/TransparentNav/TransparentNav';
import { color, textStyles } from '../../../../styles/Styles';
import CustomDropDown from '../../../../components/Input/CustomDropDown';
import FilterInput from '../../../../components/Input/FilterInput';
import Button from '../../../../components/Button/Button';
import Radio from '../../../../components/Select/Radio';
import { PreferenceContext } from '../../../../Hooks/useContext/Preference';
import CustomTextInput from '../../../../components/Input/CustomTextInput';

import Feather from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Octicons from 'react-native-vector-icons/Octicons';
import SuccessFailModal from '../../../../components/modal/SuccessFailModal';

function AddEmployeeDetails({navigation}) {
  const {translate} = useContext(PreferenceContext);
  const handleValueChange = () => {};
  const [interview, setInterview] = useState(false);
  const [gender, setgender] = useState({id: 1, name: 'female'});
  const setGender = val => {
    setgender(val);
  };
  const [matchFilter, setmatchFilter] = useState([]);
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
  const [successModal, setSuccessModal] = useState({
    visibility: false,
    message: '',
    fail: false,
    title: '',
    id: '',
  });
 const  handleAddVacancy=()=>{
    setSuccessModal({
      visibility: true,
      message: 'vacancy_successfully_added',
      title: 'vacancy added',
      id: 'Confirmation ID : v000001',
      fail: false,
    });
   setTimeout(() => {
      setSuccessModal({
        visibility: false,
        message: '',
        title: '',
        id: '',
        fail: false,
      });
       navigation.navigate('job-screen');
   }, 1500);
  
   // validation0();
   // if (validation0() == true) {
   //   Alert.alert('vacancy Added');
   // }
 }

  return (
    <View
      contentContainerStyle={{}}
      style={{backgroundColor: 'white', flex: 1}}>
      <TransparentNav back={true} backLabel={'add_vacancy'} />
      <SuccessFailModal
        modalVisibility={successModal.visibility}
        setModalVisibility={value =>
          setSuccessModal({...successModal, visibility: value})
        }
        title={successModal.title}
        message={successModal.message}
        id={successModal.id}
        fail={successModal.fail}
        handleClose={() => {
          handleClose();
        }}
      />
      <ScrollView
        contentContainerStyle={[
          {gap: 10, paddingBottom: 50, paddingHorizontal: 20},
        ]}
        showsVerticalScrollIndicator={false}>
        <View>
          <FilterInput
            label={'employment_type'}
            handleValueChange={handleValueChange}
            // value={jobData.job_title}
            data={['full_time', 'part_time', 'flexible_hours']}
            // error={inputError?.job_title}
          />
        </View>
        <View>
          <FilterInput
            label={'experience'}
            handleValueChange={handleValueChange}
            // value={jobData.job_title}
            data={['0', '1 year', '2 year', '3 year', '4 year']}
            // error={inputError?.job_title}
          />
        </View>
        <View>
          <FilterInput
            label={'education'}
            handleValueChange={handleValueChange}
            // value={jobData.job_title}
            data={['any', 'TVET', '12 complete', 'degree']}
            // error={inputError?.job_title}
          />
        </View>
        <Text
          style={[textStyles.text_regular_gray, {textTransform: 'capitalize'}]}>
          {translate('gender')}
        </Text>
        <Radio
          data={[
            {id: 1, name: 'female'},
            {id: 2, name: 'male'},
          ]}
          flex={true}
          selected={gender.id}
          setSelected={setGender}
        />

        <CustomTextInput
          label={'vacancies'}
          placeholder={'vacancies'}
          paddingVertical={5}
          // input={jobData.liscence_number}
          // setInput={text => {
          //   setemployeeData({...jobData, liscence_number: text}),
          //     setinputError({
          //       ...inputError,
          //       liscence_number: '',
          //     });
          // }}
          // error={inputError?.liscence_number}
        />
        <CustomTextInput
          label={'deadline'}
          placeholder={'deadline'}
          paddingVertical={5}
          // input={jobData.liscence_number}
          // setInput={text => {
          //   setemployeeData({...jobData, liscence_number: text}),
          //     setinputError({
          //       ...inputError,
          //       liscence_number: '',
          //     });
          // }}
          // error={inputError?.liscence_number}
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
              label={'currency'}
              handleValueChange={handleValueChange}
              // value={candidateData.region}
              data={['ETB', 'USD', 'EUR']}
              // error={inputError?.region}
            />
          </View>
          <View style={[{width: '48%'}]}>
            <CustomTextInput
              label={'salary'}
              placeholder={'salary'}
              paddingVertical={5}
              // input={jobData.liscence_number}
              // setInput={text => {
              //   setemployeeData({...jobData, liscence_number: text}),
              //     setinputError({
              //       ...inputError,
              //       liscence_number: '',
              //     });
              // }}
              // error={inputError?.liscence_number}
            />
          </View>
        </View>

        <Text
          style={[textStyles.text_regular_gray, {textTransform: 'capitalize'}]}>
          {translate('requires_point_of_contact')}
        </Text>
        <Radio
          data={[
            {id: 1, name: 'yes'},
            {id: 2, name: 'no'},
          ]}
          flex={true}
          selected={gender.id}
          setSelected={setGender}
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
                    <TouchableOpacity onPress={() => update(item.id)}>
                      <Feather
                        name={
                          matchFilter.includes(item.id)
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
                navigation.navigate('job-screen');
                // navigation.navigate('add-employee-details');
                // validation0();
                Alert.alert('add another vacancy');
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
                handleAddVacancy();
              }}
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

export default AddEmployeeDetails