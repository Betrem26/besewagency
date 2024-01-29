import React, { useState,useCallback } from "react";
import { View  ,Image ,ScrollView,TextInput,Dimensions,TouchableOpacity,Text,TouchableWithoutFeedback, Alert, StyleSheet } from "react-native";
const screenWidth = Dimensions.get('window').width
const screenHeight = Dimensions.get('window').height
// import { IndexPath, Layout, Select, SelectItem ,Input,Radio, RadioGroup,Toggle} from '@ui-kitten/components';


import { Checkbox } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import TransparentNav from "../../../../components/TopNavigation/TransparentNav/TransparentNav";
import JobBasics from "./JobBasics";
import Button from "../../../../components/Button/Button";
import { color } from "../../../../styles/Styles";
import EmployeeNedded from "./EmployeeNedded";
import KeyWords from "./KeyWords";
import Vacancy from "./Vacancy";




export default function PostVacancy ({navigation}){
    const [checked, setChecked] = React.useState(false);
    const [step, setstep] = React.useState(0);

    const [isnext , setIsNext] = useState(false)
    const [isSelected,setIsSelected] = useState(false)
    const nav = useNavigation();
    // const obj = [
    //     'job Title','Education'
    // ]




  const [jobData, setJobData] = useState({
    company: '',
    job_catagory: '',
    job_title: '',
    job_location: 'office',
    appplicants_needed: '1',
    job_type: {name:'full time'},
    working_location: 'addis ababa',

    education_level: '',
    education: '',
    min_experience: '0',
    max_experience: '',
    professional_skills: [],
    personal_skills: [],

    company_keywords: [],
    applicant_keywords: [],
    company_background: '',
    min_salary: '',
    max_salary: '',
    deadline: '',
    contact: '',

    isInterviewd: false,
    payment_type: 'month',
    currency: 'ETB',
    verified: false,
    posted: false,
    description:'',

  });

   const [inputError, setinputError] = useState({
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
     deadline: '',
     contact: '',
   });

const validation0=()=>{
  if (jobData.job_catagory==''){
      setinputError({
        ...inputError,
        job_catagory: 'job_catagory_is_required',
      });
    return false
  } 
  if (jobData.job_title==''){
      setinputError({
        ...inputError,job_title: 'job_title_is_required',  
      });
        return false;
    }

      if (jobData.appplicants_needed==''){
      setinputError({
        ...inputError,appplicants_needed: 'appplicants_needed_is_required',  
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
}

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

  const next=(step)=>{
    validation0()
    if (step == 0 && validation0()==true) {
      setstep(step + 1);
    }else if(step == 1 && validation1()==true){
       setstep(step + 1);
    }else if(step>1){
       setstep(step + 1);
    }
  }
    return (
      <View style={[{flex: 1}]}>
        <TransparentNav title={'post_job'} back={true} />

        <ScrollView
          style={{backgroundColor: 'white'}}
          contentContainerStyle={{
            padding: 20,
            justifyContent: 'space-between',
            alignItems: 'stretch',
            flex: 1,
          }}>
          {step == 0 ? (
            <JobBasics
              jobData={jobData}
              setJobData={setJobData}
              inputError={inputError}
              setinputError={setinputError}
            />
          ) : null}
          {step == 1 ? (
            <EmployeeNedded jobData={jobData} setJobData={setJobData} inputError={inputError} setinputError={setinputError} />
          ) : null}
          {step == 2 ? (
            <KeyWords jobData={jobData} setJobData={setJobData} inputError={inputError} setinputError={setinputError} />
          ) : null}
          {step == 3 ? (
            <Vacancy jobData={jobData} setJobData={setJobData} inputError={inputError} setinputError={setinputError} />
          ) : null}

          <View style={[{flexDirection: 'row', width: '100%', gap: 5}]}>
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
            {step < 3 ? (
              <View style={[{width: step > 0 && step < 3 ? '50%' : '100%'}]}>
                <Button
                  label={'next'}
                  btnBG={color.primary}
                  textcolor={color.white}
                  onPress={() => next(step)}
                />
              </View>
            ) : null}
            {step == 3 ? (
              <View style={[{flexDirection: 'row', width: '100%', gap: 5}]}>
                <View style={[{width: '50%'}]}>
                  <Button
                    label={'back'}
                    btnBG={color.primary}
                    textcolor={color.white}
                    onPress={() => setstep(step - 1)}
                  />
                </View>
                <View style={[{width: '50%'}]}>
                  <Button
                    label={'finish'}
                    btnBG={color.primary}
                    textcolor={color.white}
                    onPress={() => {Alert.alert('vacancy posted'), navigation.navigate('job-screen')}}
                  />
                </View>
              </View>
            ) : null}
          </View>
          {/* {mainCont()} */}
          {/* {isSelected ? selectInfo():mainCont()}
{ isSelected &&           <TouchableOpacity 
onPress={()=>{navigation.navigate('posttype')}}
style={{height:48,width:250,backgroundColor:'#3680E1',marginTop:40,
borderWidth:1,borderRadius:10,borderColor:'#3EC6FF',marginRight:10,alignSelf:'center',marginBottom:20
}}><Text 
style={{flex:1,textAlignVertical:'center',alignSelf:"center",color:'white'}}>Next</Text></TouchableOpacity>}
{!isSelected &&
            <TouchableOpacity onPress={()=>{setIsSelected(true)}} style={{height:48,width:250,backgroundColor:'#3680E1',marginTop:40,
borderWidth:1,borderRadius:10,borderColor:'#3EC6FF',marginRight:10,alignSelf:'center',marginBottom:20,
bottom:0,position:'absolute'}}><Text 
style={{flex:1,textAlignVertical:'center',alignSelf:"center",color:'white'}}>Post</Text></TouchableOpacity>} */}
        </ScrollView>
      </View>
    );
}
