import React, { useContext, useState } from 'react'
import { Alert, Text, View } from 'react-native';
import CustomTextInput from '../../../../../components/Input/CustomTextInput';
import { PreferenceContext } from '../../../../../Hooks/useContext/Preference';
import CustomDropDown from '../../../../../components/Input/CustomDropDown';
import { scale } from 'react-native-size-matters';
import FilterInput from '../../../../../components/Input/FilterInput';
import FileUpload from '../../../../../components/Input/FileUpload';
import { textStyles } from '../../../../../styles/Styles';
import Radio from '../../../../../components/Select/Radio';
import BottomModal from '../../../../../components/modal/BottomModal';
import BurgerSelect from '../../../../../components/Select/BurgerSelect';
import FilterSelect from '../../../../../components/Select/FilterSelect';
import Button from '../../../../../components/Button/Button';

function CandidateInformation({
  candidateData,
  setcandidateData,
  inputError,
  setinputError,
  handleValueChange,
  setSelectedContact,
}) {
  const {translate} = useContext(PreferenceContext);

  return (
    <View>
      <CustomTextInput
        label={'first_name'}
        placeholder={translate('enter_here')}
        input={candidateData.first_name}
        setInput={text => {
          setcandidateData({...candidateData, first_name: text});
          setinputError({
            ...inputError,
            first_name: '',
          });
        }}
        autoCapitalize={'words'}
      />
      <CustomTextInput
        label={'last_name'}
        placeholder={translate('enter_here')}
        input={candidateData.last_name}
        setInput={text => {
          setcandidateData({...candidateData, last_name: text});
          setinputError({
            ...inputError,
            last_name: '',
          });
        }}
        autoCapitalize={'words'}
      />
      <View style={[{flexDirection: 'row', gap: 10}]}>
        <View style={{flex: 1}}>
          <CustomTextInput
            height={42}
            label={'phone_number'}
            placeholder={translate('enter_here')}
            input={candidateData.phone_number}
            keyboardType={'phone-pad'}
            setInput={text => {
              setcandidateData({...candidateData, phone_number: text});
              setinputError({
                ...inputError,
                phone_number: '',
              });
            }}
            autoCapitalize={'words'}
          />
        </View>
        <View view={{flex: 1}}>
          <CustomDropDown
            currentSelected={candidateData.gender}
            label={'gender'}
            data={[
              {id: 1, name: 'male'},
              {id: 2, name: 'female'},
            ]}
            value={candidateData.gender}
            setSelected={input => {
              setcandidateData({...candidateData, gender: input});
              setinputError({
                ...inputError,
                gender: '',
              });
            }}
            error={inputError?.gender}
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
            label={'region'}
            handleValueChange={handleValueChange}
            value={candidateData.region}
            data={['addis_ababa', 'amhara', 'tigray']}
            error={inputError?.region}
          />
        </View>
        <View style={[{width: '48%'}]}>
          <FilterInput
            label={'city'}
            handleValueChange={handleValueChange}
            value={candidateData.city}
            data={['addis_ababa', 'gondar', 'mekele']}
            error={inputError?.city}
          />
        </View>
      </View>
      <CustomDropDown
        currentSelected={candidateData.education_level}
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

      <View
        style={[
          {
            flexDirection: 'row',
            width: '100%',
            justifyContent: 'space-between',
          },
        ]}>
        <View style={[{width: '48%'}]}>
          <CustomDropDown
            currentSelected={candidateData.id_type}
            label={'id_type'}
            data={[
              {id: 1, name: 'kebele'},
              {id: 2, name: 'passport'},
              {id: 3, name: 'national_id'},
              {id: 4, name: 'driving_liscence'},
            ]}
            value={candidateData.id_type}
            setSelected={input => {
              setcandidateData({...candidateData, id_type: input});
              setinputError({
                ...inputError,
                id_type: '',
              });
            }}
            error={inputError?.id_type}
          />
        </View>
        <View style={[{width: '48%'}]}>
          <CustomTextInput
            height={42}
            label={'id_num'}
            placeholder={translate('enter_here')}
            input={candidateData.id_num}
            setInput={text => {
              setcandidateData({...candidateData, id_num: text});
              setinputError({
                ...inputError,
                id_num: '',
              });
            }}
            autoCapitalize={'words'}
          />
        </View>
      </View>

      {/* <FileUpload
        label={'photo/logo'}
        placeholder={'upload_photo'}
        setImage={value => handleValueChange('logo', value)}
        error={inputError?.logo}
      /> */}

      <FileUpload
        label={'photo'}
        placeholder={'upload_photo'}
        setImage={value => handleValueChange('photo', value)}
        error={inputError?.photo}
      />
      <FileUpload
        label={'cv/resume'}
        placeholder={'upload_cv'}
        setImage={value => handleValueChange('cv', value)}
        error={inputError?.cv}
      />

      <Text style={[textStyles.text_regular_gray]}>
        {translate('has_point_of_contact')}
      </Text>
      <Radio
        data={[
          {id: 1, name: 'yes'},
          {id: 2, name: 'no'},
        ]}
        selected={candidateData.has_contact.id}
        setSelected={setSelectedContact}
      />
    </View>
  );
}

export default CandidateInformation