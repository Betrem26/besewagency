import React from 'react'
import {createNativeStackNavigator} from '@react-navigation/native-stack';

import FeedBack from '../../../../screens/agent/candidates/FeedBack';
import NotificationRing from '../../../../screens/agent/home/NotificationRing';
import NotificationDetails from '../../../../screens/agent/home/NotificationDetails';
import PaymentPage from '../../../../screens/agent/home/PaymentPage';
import Profile from '../../../../screens/agent/account/Profile';

import EditPro from '../../../../screens/agent/home/EditPro';
import Dashboard from '../../../../screens/agent/home/homeComponents/DashBoard';
import Home from '../../../../screens/agent/home/Home';
import ManageEmployees from '../../../../screens/agent/account/ManageEmployees';
import Settings from '../../../../screens/agent/account/Settings.js';
import EditAgencyInfo from '../../../../screens/agent/account/EditAgencyInfo';
import EditEmployee from '../../../../screens/agent/account/EditEmployee';
import NotificationSetting from '../../../../screens/agent/account/Settings/NotificationSetting';
import Bank from '../../../../screens/agent/account/Settings/Bank';
import Reports from '../../../../screens/agent/account/Settings/Reports';
import TrustScoreDashboard from '../../../../screens/agent/trustScore/TrustScoreDashboard';
import WorkerVerification from '../../../../screens/agent/verification/WorkerVerification';
import ReferenceSystem from '../../../../screens/agent/references/ReferenceSystem';
import HouseholdRatingScreen from '../../../../screens/agent/feedback/HouseholdRatingScreen';
import WorkerRatingScreen from '../../../../screens/agent/feedback/WorkerRatingScreen';
import FeedbackHistoryScreen from '../../../../screens/agent/feedback/FeedbackHistoryScreen';
import CreateContractScreen from '../../../../screens/agent/contracts/CreateContractScreen';
import ContractDetailScreen from '../../../../screens/agent/contracts/ContractDetailScreen';
import DisputeScreen from '../../../../screens/agent/disputes/DisputeScreen';
import SalaryTrackerScreen from '../../../../screens/agent/payments/SalaryTrackerScreen';
import TrainingScreen from '../../../../screens/agent/training/TrainingScreen';
import IncomingJobRequests from '../../../../screens/agent/requests/IncomingJobRequests';
import LanguageSettingsScreen from '../../../../screens/LanguageSettingsScreen';







const Stack = createNativeStackNavigator();
function HomeStack() {
  return (
    <Stack.Navigator
      screenOptions={{headerShown: false}}
      initialRouteName="home">
      {/* <Stack.Screen name="home-screen" component={HomeScreen} /> */}
      {/* <Stack.Screen name="home-screen" component={Dashboard} /> */}
      <Stack.Screen name="home" component={Home} />

      <Stack.Screen name="notification" component={NotificationDetails} />
      <Stack.Screen name="feedback" component={FeedBack} />
      <Stack.Screen name="notir" component={NotificationRing} />
      <Stack.Screen name="ndetail" component={NotificationDetails} />
      <Stack.Screen name="payment" component={PaymentPage} />
      <Stack.Screen name="profile" component={Profile} />
      <Stack.Screen name="editpro" component={EditPro} />
      <Stack.Screen name="manage-employees" component={ManageEmployees} />
      <Stack.Screen name="settings" component={Settings} />
      <Stack.Screen name="edit-agency-info" component={EditAgencyInfo} />
      <Stack.Screen name="edit-employee" component={EditEmployee} />

      <Stack.Screen name="notification-setting" component={NotificationSetting} />
      <Stack.Screen name="bank" component={Bank} />
      <Stack.Screen name="reports" component={Reports} />
      <Stack.Screen name="trust-score" component={TrustScoreDashboard} />
      <Stack.Screen name="worker-verification" component={WorkerVerification} />
      <Stack.Screen name="health-verification" component={WorkerVerification} />
      <Stack.Screen name="references" component={ReferenceSystem} />
      <Stack.Screen name="household-rating" component={HouseholdRatingScreen} />
      <Stack.Screen name="worker-rating" component={WorkerRatingScreen} />
      <Stack.Screen name="feedback-history" component={FeedbackHistoryScreen} />
      <Stack.Screen name="create-contract"  component={CreateContractScreen} />
      <Stack.Screen name="contract-detail"  component={ContractDetailScreen} />
      <Stack.Screen name="dispute"          component={DisputeScreen} />
      <Stack.Screen name="salary-tracker"   component={SalaryTrackerScreen} />
      <Stack.Screen name="training"         component={TrainingScreen} />
      <Stack.Screen name="household-requests" component={IncomingJobRequests} />
      <Stack.Screen name="language-settings" component={LanguageSettingsScreen} />


      {/* <Stack.Screen name="notification-setting" component={NotificationSetting} /> */}

    </Stack.Navigator>
  );
}

export default HomeStack