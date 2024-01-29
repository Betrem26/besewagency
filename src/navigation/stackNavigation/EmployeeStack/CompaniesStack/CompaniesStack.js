import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Companies from '../../../../screens/employee/companies/Companies';
import CompanyDetails from '../../../../screens/employee/companies/CompanyDetails';
import Map from '../../../../components/map/Map';
import Commision from '../../../../screens/employee/companies/Commision';
import AddNewEmployer from '../../../../screens/employee/jobs/addVacancy/AddNewEmployer';
import Drag from '../../../../screens/employee/companies/Drag';
import Invoice from '../../../../screens/employee/companies/invoice/Invoice';
import SingleInvoice from '../../../../screens/employee/companies/invoice/SingleInvoice';

const Stack = createNativeStackNavigator();
function CompaniesStack() {
  return (
    <Stack.Navigator
      screenOptions={{headerShown: false}}
      initialRouteName="companies-screen">
      <Stack.Screen name="companies-screen" component={Companies} />
      <Stack.Screen name="company-details" component={CompanyDetails} />
      <Stack.Screen name="map" component={Map} />
      <Stack.Screen name="commission" component={Commision} />
      <Stack.Screen name="add-new-employer" component={AddNewEmployer} />
      <Stack.Screen name="invoice" component={Invoice} />
      <Stack.Screen name="single-invoice" component={SingleInvoice} />
      {/* <Stack.Screen name="drag" component={Drag} /> */}

    </Stack.Navigator>
  );
}

export default CompaniesStack;
