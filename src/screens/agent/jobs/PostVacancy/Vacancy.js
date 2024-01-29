import React, { useContext, useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import GrowingTextInput from '../../../../components/Input/GrowingTextInput'
import { PreferenceContext } from '../../../../Hooks/useContext/Preference'

function Vacancy({jobData, setJobData}) {

const [vacancy, setVacancy]=useState('')
const {translate}=useContext(PreferenceContext)
function capitalizeText(text) {
  return text
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}
const translateArray=(text, key)=>{
  let val = jobData[text]
 
  if (val.length > 0) {
    return translate(key) + ' : ' + translate(val.join(', '));
  }else{
    return ''
  }
}


useEffect(() => {
setVacancy(
     ' '+translate("job_title")+' : ' + translate(jobData.job_title)  + "\n" + ' '+
    translate("job_type")+' : ' + translate(jobData.job_type?.name)  + "\n" + ' '+
    translate("job_catagory")+' : ' + translate(jobData.job_catagory?.name && jobData.job_catagory?.name)  + "\n" + ' '+
    translate("experience_level")+' : ' + (jobData.min_experience) +'-'+ (jobData.max_experience) + ' '+translate('years') + "\n" + ' '+
    translate("open_positions")+' : ' + translate(jobData.appplicants_needed)  + "\n" + ' '+
    translate("education_level")+' : ' + translate(jobData?.education_level?.name && jobData?.education_level?.name)  + "\n" + ' '+

translateArray('professional_skills','professional_skills') + "\n" + ' '+
    translateArray('personal_skills','personal_skills') + "\n" + ' '+
    translate("company_background")+' ' +  "\n" + ' '+
    translateArray('company_keywords','our_company_is') + "\n" + ' '+
    translateArray('applicant_keywords','applicants_needs_to_be') + "\n" + ' '


    // translateArray('applicants_needs_to_be') + "\n" + ' '


   
 


    

)

}, [jobData]);
  return (
    <View>
        <Text>This is AI generated vacancy text based on your inputs, you can edit and submit your final vacancy</Text>
      <GrowingTextInput
        input={capitalizeText(vacancy)}
        setinput={val => setVacancy(val)}
      />
    </View>
  );
}

export default Vacancy