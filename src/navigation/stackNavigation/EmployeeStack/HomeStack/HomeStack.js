import React from 'react'
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Home from '../../../../screens/employee/home/Home';
import Messages from '../../../../screens/employee/home/homeComponents/messages/Messages';
import Jobs from '../../../../screens/employee/jobs/Jobs';








const Stack = createNativeStackNavigator();
function HomeStack() {
  return (
    <Stack.Navigator
      screenOptions={{headerShown: false}}
      initialRouteName="home">
      {/* <Stack.Screen name="home-screen" component={HomeScreen} /> */}
      {/* <Stack.Screen name="home-screen" component={Dashboard} /> */}
      <Stack.Screen name="home" component={Home} />
      <Stack.Screen name="messages" component={Messages} />
      <Stack.Screen name="jobs" component={Jobs} />
    </Stack.Navigator>
  );
}

export default HomeStack