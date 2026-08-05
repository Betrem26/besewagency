import React from 'react';
import {StyleSheet, LogBox} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import TopLevelStack from './src/navigation/TopLevelStack';
import {PreferenceProvider} from './src/Hooks/useContext/Preference';
import {AuthProvider} from './src/Hooks/useContext/AuthContext';
import {PartyProvider} from './src/Hooks/useContext/PartyContext';
import {TrustScoreProvider} from './src/Hooks/useContext/TrustScoreContext';
import {FeedbackProvider} from './src/Hooks/useContext/FeedbackContext';
import {ContractProvider} from './src/Hooks/useContext/ContractContext';
import {JobRequestProvider} from './src/Hooks/useContext/JobRequestContext';
import {BrokerProvider} from './src/Hooks/useContext/BrokerContext';
import FloatingLanguageButton from './src/components/FloatingLanguageButton';
import {enableScreens} from 'react-native-screens';

enableScreens();

// Emulator clock drift is not fixable without root on production AVD images
LogBox.ignoreLogs(['Debugger and device times have drifted']);

function App() {
  return (
    <PreferenceProvider>
      <AuthProvider>
        <PartyProvider>
          <TrustScoreProvider>
            <FeedbackProvider>
              <ContractProvider>
                <JobRequestProvider>
                  <BrokerProvider>
                    <NavigationContainer>
                      <TopLevelStack />
                      {/* Floating Language Selector - Modern Design */}
                      <FloatingLanguageButton
                        position="bottom-right"
                        theme="primary"
                        size="medium"
                      />
                    </NavigationContainer>
                  </BrokerProvider>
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
