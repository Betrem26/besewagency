import React, { useCallback, useContext, useState } from 'react'
import { ScrollView, Text, TouchableOpacity, View } from 'react-native'
import TransparentNav from '../../../../components/TopNavigation/TransparentNav/TransparentNav'
import Button from '../../../../components/Button/Button'
import { PreferenceContext } from '../../../../Hooks/useContext/Preference'
import { color, textStyles } from '../../../../styles/Styles'
import CustomTextInput from '../../../../components/Input/CustomTextInput'
import Radio from '../../../../components/Select/Radio'
import Slider from 'react-native-a11y-slider';
import CustomModal from '../../../../components/modal/CustomModal'
import ConfirmationModal from '../../../../components/modal/ConfirmationModal'



function EditCandidate({navigation}) {
  const {translate}=useContext(PreferenceContext)
  const [showDeleteConfirm,setshowDeleteConfirm]=useState(false)
  const [showFeedbackConfirm, setshowFeedbackConfirm] = useState(false);
  const [candidateData, setcandidateData] = useState({
    id: '',
    first_name: '',
    last_name: '',
    phone_number: '',
    address: '',
    education_level: '',

    job_title: '',
    employment_type: '',
    min_salary: 100,
    max_salary: '',
    has_contact_point: '',

    skills: '',
    photo: '',
    added_date: '',
  });
    const [inputError, setinputError] = useState({
      id: '',
      first_name: '',
      last_name: '',
      phone_number: '',
      address: '',
      education_level: '',

      job_title: '',
      employment_type: '',
      min_salary: '',
      max_salary: '',
      has_contact_point: '',

      skills: '',
      photo: '',
      added_date: '',
    });

const handleAccept=()=>{
  setshowFeedbackConfirm(true);
  setshowDeleteConfirm(false)
}

const handleopenFeedback = () => {
 navigation.navigate('feedback-candidate')
};

  return (
    <View style={[{flex: 1}]}>
      <TransparentNav
        back={true}
        backLabel={'edit'}
        rightBtns={
          <View>
            <TouchableOpacity>
              <Text
                style={[
                  textStyles.text_Bold,
                  {color: color.green, fontSize: 20},
                ]}>
                {translate('Save')}
              </Text>
            </TouchableOpacity>
          </View>
        }
      />
      <ScrollView>
        <View style={[{padding: 20, backgroundColor: color.white}]}>
          <CustomTextInput
            height={42}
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
            bottomBorder={true}
          />
          <CustomTextInput
            height={42}
            label={'last_name'}
            placeholder={translate('last_name')}
            input={candidateData.last_name}
            setInput={text => {
              setcandidateData({...candidateData, last_name: text});
              setinputError({
                ...inputError,
                last_name: '',
              });
            }}
            autoCapitalize={'words'}
            bottomBorder={true}
          />
          <CustomTextInput
            height={42}
            label={'phone_number'}
            placeholder={translate('enter_here')}
            input={candidateData.phone_number}
            setInput={text => {
              setcandidateData({...candidateData, phone_number: text});
              setinputError({
                ...inputError,
                phone_number: '',
              });
            }}
            autoCapitalize={'words'}
            bottomBorder={true}
          />

          <CustomTextInput
            height={42}
            label={'address'}
            placeholder={translate('enter_here')}
            input={candidateData.address}
            setInput={text => {
              setcandidateData({...candidateData, address: text});
              setinputError({
                ...inputError,
                address: '',
              });
            }}
            autoCapitalize={'words'}
            bottomBorder={true}
          />
          <CustomTextInput
            height={42}
            label={'education_level'}
            placeholder={translate('education_level')}
            input={candidateData.education_level}
            setInput={text => {
              setcandidateData({...candidateData, education_level: text});
              setinputError({
                ...inputError,
                education_level: '',
              });
            }}
            autoCapitalize={'words'}
            bottomBorder={true}
          />
          <CustomTextInput
            height={42}
            label={'job_title'}
            placeholder={translate('enter_here')}
            input={candidateData.job_title}
            setInput={text => {
              setcandidateData({...candidateData, job_title: text});
              setinputError({
                ...inputError,
                job_title: '',
              });
            }}
            autoCapitalize={'words'}
            bottomBorder={true}
          />
          <CustomTextInput
            height={42}
            label={'employment_type'}
            placeholder={translate('enter_here')}
            input={candidateData.employment_type}
            setInput={text => {
              setcandidateData({...candidateData, employment_type: text});
              setinputError({
                ...inputError,
                employment_type: '',
              });
            }}
            autoCapitalize={'words'}
            bottomBorder={true}
          />
          <CustomTextInput
            height={42}
            label={'employment_type'}
            placeholder={translate('enter_here')}
            input={candidateData.employment_type}
            setInput={text => {
              setcandidateData({...candidateData, employment_type: text});
              setinputError({
                ...inputError,
                employment_type: '',
              });
            }}
            autoCapitalize={'words'}
            bottomBorder={true}
          />
          {/* <Text style={[textStyles.text_regular_gray]}>
            {translate('salary_range')}
          </Text>
          <Slider
            min={candidateData.min_salary}
            max={50000}
            values={[10, 10000]}
            increment={100}
            onChange={(values)=>setcandidateData({...candidateData, min_salary: values[0]})}
          /> */}
          <Text style={[textStyles.text_regular_gray]}>
            {translate('has_point_of_contact')}?
          </Text>
          <Radio
            flex={true}
            data={[
              {id: 1, name: 'yes'},
              {id: 2, name: 'no'},
            ]}
            selected={candidateData.has_contact_point.id}
            setSelected={val =>
              setcandidateData({...candidateData, has_contact_point: val})
            }
          />
        </View>
        <View style={[{padding: 30, backgroundColor: color.white}]}>
          <Button
            onPress={() => setshowDeleteConfirm(true)}
            label={'delete'}
            theme={'primary'}
            btnBG={color.red}
          />
        </View>
      </ScrollView>

      <ConfirmationModal
        message={'are_you_sure_you_want_to_delete_this_candidate'}
        modalVisibility={showDeleteConfirm}
        setModalVisibility={setshowDeleteConfirm}
        accept={handleAccept}
      />
      <ConfirmationModal
        message={'do_you_want_to_provide_feedback_on_this_candidate'}
        modalVisibility={showFeedbackConfirm}
        setModalVisibility={setshowFeedbackConfirm}
        accept={handleopenFeedback}
      />
    </View>
  );
}

export default EditCandidate