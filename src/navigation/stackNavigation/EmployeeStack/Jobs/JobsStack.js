import React from 'react'
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Jobs from '../../../../screens/employee/jobs/Jobs';
import AddVacancy from '../../../../screens/employee/jobs/addVacancy/AddVacancy';
import AddJobDetails from '../../../../screens/employee/jobs/addVacancy/AddJobDetails';
import AddEmployeeDetails from '../../../../screens/employee/jobs/addVacancy/AddEmployeeDetails';
import AddNewEmployer from '../../../../screens/employee/jobs/addVacancy/AddNewEmployer';





const Stack = createNativeStackNavigator();
function JobsStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      <Stack.Screen name="job-screen" component={Jobs} />
      <Stack.Screen name="add-vacancy" component={AddVacancy} />
      <Stack.Screen name="add-vacancy-details" component={AddJobDetails} />
      <Stack.Screen name="add-employee-details" component={AddEmployeeDetails} />
      <Stack.Screen name="add-new-employer" component={AddNewEmployer} />
      {/* <Stack.Screen name="add-new-employer" component={AddNewEmployer} /> */}
    </Stack.Navigator>
  );
}

export default JobsStack