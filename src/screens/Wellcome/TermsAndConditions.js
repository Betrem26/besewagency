import React, { useState } from "react";
import { View , Button ,Image ,ScrollView,TextInput,Dimensions,TouchableOpacity,Text,TouchableWithoutFeedback } from "react-native";
const screenWidth = Dimensions.get('window').width
const screenHeight = Dimensions.get('window').height
import { IndexPath, Layout, Select, SelectItem ,Input,Radio, RadioGroup,Toggle} from '@ui-kitten/components';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import { color, textStyles } from "../../styles/Styles";
export default function TermsAndConditions({navigation}){
    const [checked, setChecked] = React.useState(false);
    const [selectedIndex, setSelectedIndex] = useState(0)
    const MainCont =()=>{
   return (
     <View style={{  paddingHorizontal:20}}>
       <Text style={[textStyles.text_regular, {color: '#535252'}]}>
         Welcome to Besew! These terms and conditions outline the agreement
         between you the Agent/Recruiter, regarding the use of our app. By
         accessing or using the app, you agree to comply with and be bound by
         these Terms. If you do not agree with these Terms, please refrain from
         using the app.
         {'\n'}1. Account Registration: You must create an account to access the
         full features of the app. Provide accurate and complete information
         during the registration process. You are responsible for maintaining
         the confidentiality of your account credentials
         {'\n'} {'\n'}
         2. Agent Responsibilities: As an Agent/Recruiter, you are solely
         responsible for the candidates you register and job vacancies you post.
         Ensure that the information provided is accurate, lawful, and does not
         infringe on the rights of others.{'\n'}
         {'\n'}
         3. Candidate Information: You have permission to add and manage
         candidates under your account. Respect candidate privacy and adhere to
         data protection regulations when handling candidate information.{'\n'}
         {'\n'}
         4.Job Postings: Post accurate and genuine job vacancies. Clearly state
         job requirements, responsibilities, and any applicable terms and
         conditions. -As an Agent/Recruiter, you are solely responsible for the
         candidates you register and job vacancies you post.{'\n'}
         {'\n'}
         5.Commission and Fees: Agents are entitled to a commission for
         successfully placing candidates into jobs.{'\n'}
         {'\n'}
         6.Data Usage: [Your Company Name] may collect and use data in
         accordance with our Privacy Policy. Agents are responsible for
         obtaining necessary consents from candidates for data processing.{'\n'}
         {'\n'}
         7.Code of Conduct: Maintain professionalism and ethical conduct. Do not
         engage in discriminatory practices, harassment, or any illegal
         activities.{'\n'}
         {'\n'}
         8.Termination of Account: [Your Company Name] reserves the right to
         terminate an account if there is a breach of these Terms. Agents can
         terminate their account at any time.
         {'\n'}
         {'\n'}
         9.Changes to Terms: [Your Company Name] may update these Terms at any
         time. Agents will be notified of changes, and continued use of the app
         constitutes acceptance of the revised Terms.
         {'\n'}
         {'\n'}
         10.Disclaimer: [Your Company Name] is not responsible for the accuracy
         of information provided by Agents, Employers, or Candidates. The app is
         provided "as is," without any warranties.
         {'\n'}
         {'\n'}
         11.Governing Law: These Terms are governed by and construed in
         accordance with the laws of [Your Jurisdiction].
         {'\n'}
       </Text>
       <View style={[{flexDirection: 'row', paddingHorizontal:20, gap:5}]}>
         <TouchableOpacity>
           <FontAwesome
             onPress={() => setChecked(!checked)}
             name={
               checked
                 ? // selected.some(
                   //   obj =>
                   //     obj.index === output.index &&
                   //     obj.jobJndex === output.jobJndex,
                   // )
                   'check-square'
                 : 'square-o'
             }
             size={24}
             color={'black'}
           />
         </TouchableOpacity>
         <Text style={[textStyles.text_regular]}>
           By checking this mark, you acknowledge that you have read,
           understood, and agree to abide by these Terms. If you have any
           questions or concerns, please contact us at +251-213242349. Last
           Updated: [Date]
         </Text>
       </View>
     </View>
   );
    }
    return(
        <ScrollView contentContainerStyle={{}} style={{backgroundColor:"white"}} >
        <View style={{flexDirection:'row',marginTop:40}}>
  
          <Text style={[textStyles.text_Bold,{color:"#273469",fontSize:20,color:color.primary, paddingHorizontal:20}]}>Terms and conditions</Text>
          
            </View>
          
        {MainCont()}

       <TouchableOpacity 
       onPress={()=>{checked?navigation.navigate('signup'):null}}
       
       style={{height:42,backgroundColor:"#3680E1",borderWidth:1,borderColor:'#3680E1',borderRadius:10,alignSelf:"center",marginBottom:20, width:'80%', marginHorizontal:20, marginTop:10}}>

        <Text style={{fontSize:14,color:"white",alignSelf:'center',textAlignVertical:"center",flex:1}}>Agree & Continue</Text>
       </TouchableOpacity>
    </ScrollView>
    )
}