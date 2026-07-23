import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Jobs               from '../../../../screens/employee/jobs/Jobs';
import AddVacancy         from '../../../../screens/employee/jobs/addVacancy/AddVacancy';
import AddJobDetails      from '../../../../screens/employee/jobs/addVacancy/AddJobDetails';
import AddEmployeeDetails from '../../../../screens/employee/jobs/addVacancy/AddEmployeeDetails';
import AddNewEmployer     from '../../../../screens/employee/jobs/addVacancy/AddNewEmployer';

// Agent screens reused by employee flow
import AddJob             from '../../../../screens/agent/jobs/addJob/AddJob';
import AddCompany         from '../../../../screens/agent/jobs/AddEmployer/AddCompany';
import AddPersonalEmployer from '../../../../screens/agent/jobs/AddEmployer/AddPersonalEmployer';

const Stack = createNativeStackNavigator();

function JobsStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      <Stack.Screen name="job-screen"            component={Jobs} />
      <Stack.Screen name="add-vacancy"           component={AddVacancy} />
      <Stack.Screen name="add-vacancy-details"   component={AddJobDetails} />
      <Stack.Screen name="add-employee-details"  component={AddEmployeeDetails} />
      <Stack.Screen name="add-new-employer"      component={AddNewEmployer} />
      <Stack.Screen name="add-personal-employer" component={AddPersonalEmployer} />
      <Stack.Screen name="add-company"           component={AddCompany} />
      <Stack.Screen name="add-Job-only"          component={AddJob} />
    </Stack.Navigator>
  );
}

export default JobsStack;
