import React from 'react'
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Jobs from '../../../../screens/agent/jobs/Jobs';
import JobDetails from '../../../../screens/agent/jobs/JobDetails';
import SeeCandidate from '../../../../screens/agent/candidates/SeeCandidates';

import PostType from '../../../../screens/agent/jobs/PostType';
import PostVacancy from '../../../../screens/agent/jobs/PostVacancy/PostVacancy';
import PostJob from '../../../../screens/agent/jobs/PostJob/PostJob';
import Post from '../../../../screens/agent/jobs/Post/Post';
import Verify from '../../../../screens/agent/jobs/Verify/Verify';
import JobBasics from '../../../../screens/agent/jobs/PostVacancy/JobBasics';
import AddEmployee from '../../../../screens/agent/jobs/employee/AddEmployee';

import AddVacancy from '../../../../screens/agent/jobs/addVacancy/AddVacancy';
import AddEmployeeDetails from '../../../../screens/agent/jobs/addVacancy/AddEmployeeDetails';
import AddJobDetails from '../../../../screens/agent/jobs/addVacancy/AddJobDetails';
import AddJob from '../../../../screens/agent/jobs/addJob/AddJob';
import Interview from '../../../../screens/agent/jobs/Interview';
import AddCompany from '../../../../screens/agent/jobs/AddEmployer/AddCompany';
import AddPersonalEmployer from '../../../../screens/agent/jobs/AddEmployer/AddPersonalEmployer';



const Stack = createNativeStackNavigator();
function JobsStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      <Stack.Screen name="job-screen" component={Jobs} />
      <Stack.Screen name="jobdetail" component={JobDetails} />
      <Stack.Screen name="candidate-list" component={SeeCandidate} />
      <Stack.Screen name="postjob" component={PostVacancy} />
      <Stack.Screen name="posttype" component={PostType} />
      <Stack.Screen name="add-job" component={PostJob} />
      <Stack.Screen name="post" component={Post} />
      <Stack.Screen name="verify" component={Verify} />
      <Stack.Screen name="Job-basics" component={JobBasics} />
      <Stack.Screen name="add-employee" component={AddEmployee} />
      <Stack.Screen name="add-vacancy-details" component={AddJobDetails} />
      <Stack.Screen name="add-Job-only" component={AddJob} />

      <Stack.Screen name="add-vacancy" component={AddVacancy} />
      <Stack.Screen name="add-company" component={AddCompany} />
      <Stack.Screen name="add-personal-employer" component={AddPersonalEmployer} />
      <Stack.Screen
        name="add-employee-details"
        component={AddEmployeeDetails}
      />
      <Stack.Screen name="interview" component={Interview} />
    </Stack.Navigator>
  );
}

export default JobsStack