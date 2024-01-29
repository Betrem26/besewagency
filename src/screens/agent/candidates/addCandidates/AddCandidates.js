import React, {useState} from 'react';
import {View, ScrollView, Alert} from 'react-native';
import TransparentNav from '../../../../components/TopNavigation/TransparentNav/TransparentNav';
import Steps from '../../../../components/Steps/Steps';
import CandidateInformation from './candidateInformation/CandidateInformation';
import Button from '../../../../components/Button/Button';
import { color } from '../../../../styles/Styles';
import JobInformation from './jobInformation/JobInformation';
import Payment from './payment/Payment';
import Apply from './apply/Appply';


function AddCandidates({navigation}) {
  const [step, setstep] = useState(0);
  const [candidateData, setcandidateData] = useState({
    first_name: '',
    last_name: '',
    phone_number: '',
    gender: {id: 1, name: 'male'},
    region: 'addis ababa',
    city: 'addis ababa',
    education_level: {id: 1, name: 'any'},
    id_type: {id: 1, name: 'kebele'},
    id_num: '',
    photo: '',
    cv: '',
    has_contact: {id: 1, name: 'yes'},

    job_catagory: 'accounting',
    job_title: 'accuntant',
    experience_level: {id: 1, name: '0-2 years'},
    skills_required: '',
    commission_reference:'',
  });
  const [inputError, setinputError] = useState({
    first_name: '',
    last_name: '',
    phone_number: '',
    gender: '',
    region: '',
    city: '',
    education_level: '',
    id_type: '',
    id_num: '',
    photo: '',
    cv: '',
    has_contact: '',

    job_catagory: '',
    job_title: '',
    experience_level: '',
    skills_required: '',
    commision_reference:"",
  });
  const All = [
    {
      id: 1,
      company_id: 1,
      job_id: 1,
      company: 'Global Services Inc.',
      job_catagory: 'Services',
      job_title: 'cleaner',
      job_location: 'Office',
      appplicants_needed: '10',
      job_type: 'Full Time',
      working_location: 'Addis Ababa',
      education_level: {id: 1, name: 'any'},
      education: '',
      min_experience: '1',
      max_experience: '2',
      professional_skills: [],
      personal_skills: [],

      company_keywords: [],
      applicant_keywords: [],
      company_background: '',
      min_salary: '5000',
      max_salary: '10000',
      deadline: 'Nov 10',
      isInterviewd: true,
      payment_type: 'monthly',
      currency: 'ETB',
      verified: false,
      posted: true,
      description:
        'Customer service representatives help customers with complaints and questions, give customers information about products and services, take orders, and process returns. By helping customers understand the product and answering questions about their reservations, they are sometimes seen as having a role in sales.',
      contact: '+251955446688',
    },
    {
      id: 2,
      company_id: 1,
      job_id: 1,
      company: 'Global Services Inc.',
      job_catagory: 'Services',
      job_title: 'Customer Service Representative',
      job_location: 'Office',
      appplicants_needed: '10',
      job_type: 'Full Time',
      working_location: 'Addis Ababa',
      education_level: {id: 1, name: 'any'},
      education: '',
      min_experience: 0,
      max_experience: '',
      professional_skills: [],
      personal_skills: [],

      company_keywords: [],
      applicant_keywords: [],
      company_background: '',
      min_salary: '1000',
      max_salary: '',
      deadline: 'Nov 10',
      isInterviewd: true,
      payment_type: 'month',
      currency: 'ETB',
      verified: false,
      posted: true,
      description:
        'Customer service representatives help customers with complaints and questions, give customers information about products and services, take orders, and process returns. By helping customers understand the product and answering questions about their reservations, they are sometimes seen as having a role in sales.',
    },
    {
      id: 3,
      company_id: 2,
      job_id: 1,
      company: 'Awash Bank',
      job_catagory: 'Services',
      job_title: 'marketing manager',
      job_location: 'Office',
      appplicants_needed: '10',
      job_type: {name: 'full_time'},
      working_location: 'bahir dar',
      education_level: {id: 1, name: 'any'},
      education: '',
      min_experience: '3',
      max_experience: '',
      professional_skills: [],
      personal_skills: [],

      company_keywords: [],
      applicant_keywords: [],
      company_background: '',
      min_salary: '10000',
      max_salary: '',
      deadline: 'Nov 10',
      isInterviewd: true,
      payment_type: 'month',
      currency: 'ETB',
      verified: false,
      posted: true,
      description:
        'Customer service representatives help customers with complaints and questions, give customers information about products and services, take orders, and process returns. By helping customers understand the product and answering questions about their reservations, they are sometimes seen as having a role in sales.',
      contact: '+251955446688',
    },
    {
      id: 4,
      company_id: 2,
      job_id: 1,
      company: 'Awash Bank',
      job_catagory: 'bank',
      job_title: 'accountant',
      job_location: 'Office',
      appplicants_needed: '10',
      job_type: 'Full Time',
      working_location: 'Addis Ababa',
      education_level: {id: 1, name: 'any'},
      education: '',
      min_experience: 0,
      max_experience: '',
      professional_skills: [],
      personal_skills: [],

      company_keywords: [],
      applicant_keywords: [],
      company_background: '',
      min_salary: '1000',
      max_salary: '',
      deadline: 'Nov 10',
      isInterviewd: true,
      payment_type: 'month',
      currency: 'ETB',
      verified: false,
      posted: true,
      description:
        'Customer service representatives help customers with complaints and questions, give customers information about products and services, take orders, and process returns. By helping customers understand the product and answering questions about their reservations, they are sometimes seen as having a role in sales.',
      contact: '+251955446688',
    },
    {
      id: 5,
      company_id: 2,
      job_id: 1,
      company: 'Awash Bank',
      job_catagory: 'bank',
      job_title: 'casher',
      job_location: 'Office',
      appplicants_needed: '10',
      job_type: 'Full Time',
      working_location: 'Addis Ababa',
      education_level: {id: 1, name: 'any'},
      education: '',
      min_experience: 0,
      max_experience: '',
      professional_skills: [],
      personal_skills: [],

      company_keywords: [],
      applicant_keywords: [],
      company_background: '',
      min_salary: '1000',
      max_salary: '',
      deadline: 'Nov 10',
      isInterviewd: true,
      payment_type: 'month',
      currency: 'ETB',
      verified: false,
      posted: true,
      description:
        'Customer service representatives help customers with complaints and questions, give customers information about products and services, take orders, and process returns. By helping customers understand the product and answering questions about their reservations, they are sometimes seen as having a role in sales.',
      contact: '+251955446688',
    },
  ];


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
  const handleValueChange = (label, value) => {
    setcandidateData({
      ...candidateData,
      [label]: value,
    });
    setinputError({
      ...inputError,
      [label]: '',
    });
  };
  const setSelectedContact = val => {
    setcandidateData({
      ...candidateData,
      has_contact: val,
    });
    // setcandidateData.has_contact(has_contact);
  };


  const setSelectedPayment=val=>{

     setcandidateData({
       ...candidateData,
       commission_reference: val,
     });
  }





  return (
    <View style={[{flex: 1}]}>
      <TransparentNav back={true} backLabel={'add_new_candidate'} />
      <View
        style={[
          {
            justifyContent: 'space-between',
            flex: 1,
            padding: 20,
            backgroundColor: color.white,
          },
        ]}>
        <Steps
          selected={step}
          data={[
            {step: 1, name: 'candidate_information'},
            {step: 2, name: 'job_information'},
            {step: 3, name: 'payment'},
            {step: 4, name: 'apply'},
          ]}
        />
        <ScrollView>
          {step == 0 ? (
            <View style={[{flex: 1, paddingTop: 15}]}>
              <CandidateInformation
                candidateData={candidateData}
                setcandidateData={setcandidateData}
                inputError={inputError}
                setinputError={setinputError}
                handleValueChange={handleValueChange}
                setSelectedContact={setSelectedContact}
              />
            </View>
          ) : null}
          {step == 1 ? (
            <View style={[{flex: 1, paddingTop: 15}]}>
              <JobInformation
                candidateData={candidateData}
                setcandidateData={setcandidateData}
                inputError={inputError}
                setinputError={setinputError}
                handleValueChange={handleValueChange}
                All={All}
                selectedVal={selectedVal}
              />
            </View>
          ) : null}
          {step == 2 ? (
            <View style={[{flex: 1, paddingTop: 15}]}>
              <Payment
                candidateData={candidateData}
                setcandidateData={setcandidateData}
                inputError={inputError}
                setinputError={setinputError}
                handleValueChange={handleValueChange}
                setSelectedPayment={setSelectedPayment}
              />
            </View>
          ) : null}
          {step == 3 ? (
            <View style={[{flex: 1, paddingTop: 15}]}>
              <Apply
                candidateData={candidateData}
                setcandidateData={setcandidateData}
                inputError={inputError}
                setinputError={setinputError}
                handleValueChange={handleValueChange}
                setSelectedPayment={setSelectedPayment}
                navigation={navigation}
              />
            </View>
          ) : null}
        </ScrollView>
        <View
          style={[
            {
              flexDirection: 'row',
              width: '100%',
              gap: 5,
              paddingHorizontal: 20,
              paddingTop: 10,
              backgroundColor: color.white,
            },
          ]}>
          {step == 0 ? (
            <View style={[{width: step > 0 && step < 3 ? '50%' : '100%'}]}>
              <Button
                label={'next'}
                btnBG={color.primary}
                textcolor={color.white}
                onPress={() => setstep(step + 1)}
              />
            </View>
          ) : null}
          {step > 0 && step < 3 ? (
            <View style={[{width: step > 0 && step < 3 ? '50%' : '100%'}]}>
              <Button
                label={'back'}
                btnBG={color.primary}
                textcolor={color.white}
                onPress={() => setstep(step - 1)}
              />
            </View>
          ) : null}
          {step < 3 && step > 0 ? (
            <View style={[{width: step > 0 && step < 3 ? '50%' : '100%'}]}>
              <Button
                label={'next'}
                btnBG={color.primary}
                textcolor={color.white}
                onPress={() => setstep(step + 1)}
              />
            </View>
          ) : null}
          {step == 3 ? (
            <View style={[{flexDirection: 'row', width: '100%', gap: 5}]}>
              <View style={[{width: '100%'}]}>
                <Button
                  label={'back'}
                  btnBG={color.primary}
                  textcolor={color.white}
                  onPress={() => setstep(step - 1)}
                />
              </View>
             
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

export default AddCandidates;
