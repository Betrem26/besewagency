import React, {useState} from 'react';
import {View, Text, TouchableOpacity, StyleSheet} from 'react-native';
import {color, textStyles} from '../../../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import CustomTextInput from '../../../../../components/Input/CustomTextInput';
import CustomDropDown  from '../../../../../components/Input/CustomDropDown';

const RELS  = [{id:1,name:'Father'},{id:2,name:'Mother'},{id:3,name:'Sibling'},{id:4,name:'Spouse'},{id:5,name:'Other'}];
const REHIRE= [{id:1,name:'Yes'},{id:2,name:'No'},{id:3,name:'Maybe'}];

export default function Step4References({candidate, set}) {
  const [fam, setFam] = useState(candidate.family_refs[0] || {full_name:'',phone:'+251',relationship:null});
  const [emp1,setEmp1]= useState(candidate.employer_refs[0]||{name:'',phone:'+251',would_rehire:null});
  const [emp2,setEmp2]= useState(candidate.employer_refs[1]||{name:'',phone:'+251',would_rehire:null});

  const save = () => {
    set('family_refs',   [fam]);
    set('employer_refs', [emp1, emp2]);
  };

  return (
    <View>
      {/* Family reference */}
      <View style={s.card}>
        <SH icon="home-heart" c="#E91E63" label="Family Reference (Required)" />
        <CustomTextInput label="family_member_name" placeholder="enter_here"
          input={fam.full_name} setInput={v=>{setFam(p=>({...p,full_name:v})); save();}} autoCapitalize="words"/>
        <CustomDropDown label="relationship" data={RELS} currentSelected={fam.relationship}
          setSelected={v=>{setFam(p=>({...p,relationship:v})); save();}} PlaceHolders="Select"/>
        <CustomTextInput label="phone_number" placeholder="+251XXXXXXXXX"
          input={fam.phone} setInput={v=>{setFam(p=>({...p,phone:v})); save();}} keyboardType="phone-pad"/>
        <View style={s.verifyRow}>
          <MaterialCommunityIcons name="phone-check" size={14} color={color.primary}/>
          <Text style={[textStyles.text_regular_gray,{fontSize:scale(11),marginLeft:5}]}>
            Verified via phone call
          </Text>
        </View>
      </View>

      {/* Employer references */}
      {[{ref:emp1,set:setEmp1,label:'Employer Reference 1 (Required)'},
        {ref:emp2,set:setEmp2,label:'Employer Reference 2 (Required)'}].map((e,i)=>(
        <View key={i} style={s.card}>
          <SH icon="briefcase-account" c="#3680E1" label={e.label}/>
          <CustomTextInput label="employer_name" placeholder="enter_here"
            input={e.ref.name} setInput={v=>{e.set(p=>({...p,name:v})); save();}} autoCapitalize="words"/>
          <CustomTextInput label="employer_phone" placeholder="+251XXXXXXXXX"
            input={e.ref.phone} setInput={v=>{e.set(p=>({...p,phone:v})); save();}} keyboardType="phone-pad"/>
          <CustomDropDown label="would_rehire" data={REHIRE} currentSelected={e.ref.would_rehire}
            setSelected={v=>{e.set(p=>({...p,would_rehire:v})); save();}} PlaceHolders="Would rehire?"/>
        </View>
      ))}

      {/* Privacy note */}
      <View style={s.info}>
        <MaterialCommunityIcons name="robot-outline" size={14} color="#FF9800"/>
        <Text style={[textStyles.text_regular,{fontSize:scale(11),flex:1,marginLeft:6,color:color.textGray}]}>
          AI-powered fake reference detection active. Duplicate phone numbers and inconsistent responses will be flagged.
        </Text>
      </View>
    </View>
  );
}
const SH = ({icon, c, label}) => (
  <View style={s.head}>
    <MaterialCommunityIcons name={icon} size={18} color={c}/>
    <Text style={[textStyles.text_Bold,{fontSize:scale(13),marginLeft:8,color:c}]}>{label}</Text>
  </View>
);
const s = StyleSheet.create({
  card:     {backgroundColor:color.white,borderRadius:14,padding:14,marginBottom:12,elevation:2},
  head:     {flexDirection:'row',alignItems:'center',marginBottom:12,paddingBottom:8,borderBottomWidth:1,borderColor:color.light_primary},
  verifyRow:{flexDirection:'row',alignItems:'center',backgroundColor:color.white_primary,borderRadius:8,padding:8,marginTop:4},
  info:     {flexDirection:'row',alignItems:'flex-start',backgroundColor:'#FFF3E0',borderRadius:10,padding:12,marginBottom:12},
});
