import React from 'react'
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Candidates from '../../../../screens/agent/candidates/Candidates';


import TransferJob from '../../../../screens/agent/candidates/transferJob/TransferJob';
import PostCandidates from '../../../../screens/agent/candidates/PostCandidates/PostCandidates';
import AddCandidates from '../../../../screens/agent/candidates/addCandidates/AddCandidates';
import TransferAgency from '../../../../screens/agent/candidates/transferAgency/TransferAgency';
import EditCandidate from '../../../../screens/agent/candidates/editCandidate/EditCandidate';
import FeedBack from '../../../../screens/agent/candidates/FeedBack';
const Stack = createNativeStackNavigator();
function CandidatesStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      <Stack.Screen name="candidates-screen" component={Candidates} />
      {/* <Stack.Screen name="add-candidate" component={AddCandidate} /> */}
      <Stack.Screen name="edit-candidate" component={EditCandidate} />

      <Stack.Screen name="transfer-job" component={TransferJob} />
      <Stack.Screen name="post-candidates" component={PostCandidates} />
      <Stack.Screen name="add-candidate" component={AddCandidates} />
      <Stack.Screen name="transfer-agency" component={TransferAgency} />
      <Stack.Screen name="feedback-candidate" component={FeedBack} />
    </Stack.Navigator>
  );
}

export default CandidatesStack