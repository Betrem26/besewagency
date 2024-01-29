import React from 'react';
import  {PropsWithChildren} from 'react';
import {
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';

import {
  Colors,
  DebugInstructions,
  Header,
  LearnMoreLinks,
  ReloadInstructions,
} from 'react-native/Libraries/NewAppScreen';
import {NavigationContainer} from '@react-navigation/native';
import TopLevelStack from './src/navigation/TopLevelStack';
import { AuthProvider } from './src/Hooks/useContext/AuthContext';
import { PreferenceProvider } from './src/Hooks/useContext/Preference';
import {REACT_NATIVE_GET_ACCOUNTS} from '@env';
// type SectionProps = PropsWithChildren<{
//   title: string,
// }>;


function App(){
  

console.log(REACT_NATIVE_GET_ACCOUNTS);
  

  return (
    <PreferenceProvider>
      <AuthProvider>
        <NavigationContainer>
          <TopLevelStack />
        </NavigationContainer>
      </AuthProvider>
    </PreferenceProvider>
  );
}

const styles = StyleSheet.create({

});

export default App;
