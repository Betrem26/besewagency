import React from 'react';
import {StyleSheet} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import TopLevelStack      from './src/navigation/TopLevelStack';
import {PreferenceProvider}   from './src/Hooks/useContext/Preference';
import {AuthProvider}         from './src/Hooks/useContext/AuthContext';
import {PartyProvider}        from './src/Hooks/useContext/PartyContext';
import {TrustScoreProvider}   from './src/Hooks/useContext/TrustScoreContext';
import {FeedbackProvider}     from './src/Hooks/useContext/FeedbackContext';
import {ContractProvider}     from './src/Hooks/useContext/ContractContext';
import {JobRequestProvider}   from './src/Hooks/useContext/JobRequestContext';
import {enableScreens} from 'react-native-screens';

enableScreens();

function App() {
  return (
    <PreferenceProvider>
      <AuthProvider>
        <PartyProvider>
          <TrustScoreProvider>
            <FeedbackProvider>
              <ContractProvider>
                <JobRequestProvider>
                  <NavigationContainer>
                    <TopLevelStack />
                  </NavigationContainer>
                </JobRequestProvider>
              </ContractProvider>
            </FeedbackProvider>
          </TrustScoreProvider>
        </PartyProvider>
      </AuthProvider>
    </PreferenceProvider>
  );
}

const styles = StyleSheet.create({});
export default App;
