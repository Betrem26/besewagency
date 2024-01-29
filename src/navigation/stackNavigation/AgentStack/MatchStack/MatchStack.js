import React from 'react'
import {createNativeStackNavigator} from '@react-navigation/native-stack';

import MatchingSecond from '../../../../screens/agent/match/MatchingSecond';
import SeeCandidate from '../../../../screens/agent/candidates/SeeCandidates';
import SkillMatching from '../../../../screens/agent/match/SkillMatching';
import CompanyDetails from '../../../../screens/agent/match/company/CompanyDetails';
import MatchDetails from '../../../../screens/agent/match/matchDetails/MatchDetails';
import CandidateProfile from '../../../../screens/agent/match/profile/CandidateProfile';
import MatchFilter from '../../../../screens/agent/match/MatchFilter/MatchFilter';
import Match from '../../../../screens/agent/match/Match';
import FilteredCandidates from '../../../../screens/agent/match/MatchFilter/FilteredCandidates';
import MatchKSA from '../../../../screens/agent/match/MatchFilter/MatchKSA';
import MatchTable from '../../../../screens/agent/match/MatchTable';
import SelectMatch from '../../../../screens/agent/match/SelectMatch';

const Stack = createNativeStackNavigator();
function MatchStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      <Stack.Screen name="match-screen" component={Match} />
      <Stack.Screen name="matchsecond" component={MatchingSecond} />
      <Stack.Screen name="see-candidate" component={SeeCandidate} />
      <Stack.Screen name="skillm" component={SkillMatching} />
      <Stack.Screen name="company-details" component={CompanyDetails} />
      <Stack.Screen name="match-details" component={MatchDetails} />
      <Stack.Screen name="candidate-profile" component={CandidateProfile} />
      <Stack.Screen name="match-filter" component={MatchFilter} />
      <Stack.Screen name="filtred-candidates" component={FilteredCandidates} />
      <Stack.Screen name="match-ksa" component={MatchKSA} />
      <Stack.Screen name="match-table" component={MatchTable} />
      <Stack.Screen name="select-match" component={SelectMatch} />
    </Stack.Navigator>
  );
}

export default MatchStack