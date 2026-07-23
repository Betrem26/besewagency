import React from 'react';
import {View, Text, TouchableOpacity, Image, StyleSheet} from 'react-native';
import {color, textStyles} from '../../../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {launchImageLibrary} from 'react-native-image-picker';
import CustomTextInput from '../../../../../components/Input/CustomTextInput';
import CustomDropDown  from '../../../../../components/Input/CustomDropDown';

const HEALTH_STATUS = [{id:1,name:'Fit for Work'},{id:2,name:'Fit with Conditions'},{id:3,name:'Pending'}];
const TB_RESULTS    = [{id:1,name:'Negative'},{id:2,name:'Positive'},{id:3,name:'Inconclusive'}];
const YES_NO        = [{id:1,name:'Yes'},{id:2,name:'No'}];

export default function Step3Health({candidate, set}) {
  const pick = async (field) => {
    const res = await launchImageLibrary({mediaType:'photo',selectionLimit:1});
    if (res.assets?.[0]) set(field, res.assets[0].uri);
  };
  const PhotoBtn = ({label, field}) => (
    <TouchableOpacity style={s.photoBox} onPress={()=>pick(field)}>
      {candidate[field]
        ? <Image source={{uri:candidate[field]}} style={{width:'100%',height:'100%'}} resizeMode="cover"/>
        : <View style={s.phCenter}>
            <MaterialCommunityIcons name="file-document-plus-outline" size={22} color={color.outline}/>
            <Text style={[textStyles.text_regular_gray,{fontSize:scale(10),marginTop:4,textAlign:'center'}]}>{label}</Text>
          </View>}
    </TouchableOpacity>
  );
  return (
    <View>
      <View style={s.card}>
        <SH icon="file-certificate-outline" c="#E91E63" label="Medical Certificate" />
        <PhotoBtn label="Upload Medical Certificate *" field="medical_cert_photo"/>
        <View style={s.row}>
          <View style={{flex:1}}>
            <CustomTextInput label="issue_date" placeholder="DD/MM/YYYY" input={candidate.medical_cert_date}
              setInput={v=>set('medical_cert_date',v)} keyboardType="numbers-and-punctuation"/>
          </View>
          <View style={{flex:1}}>
            <CustomTextInput label="expiry_date" placeholder="DD/MM/YYYY" input={candidate.medical_cert_expiry}
              setInput={v=>set('medical_cert_expiry',v)} keyboardType="numbers-and-punctuation"/>
          </View>
        </View>
        <CustomDropDown label="health_status" data={HEALTH_STATUS} currentSelected={candidate.health_status}
          setSelected={v=>set('health_status',v)} PlaceHolders="Select health status"/>
        <CustomTextInput label="clinic_hospital_name" placeholder="enter_here" input={candidate.clinic_name}
          setInput={v=>set('clinic_name',v)}/>
      </View>
      <View style={s.card}>
        <SH icon="lungs" c="#9C27B0" label="TB Test (Required for Live-in)" />
        <CustomDropDown label="tb_test_result" data={TB_RESULTS} currentSelected={candidate.tb_result}
          setSelected={v=>set('tb_result',v)} PlaceHolders="Select result"/>
        <CustomTextInput label="test_date" placeholder="DD/MM/YYYY" input={candidate.tb_test_date}
          setInput={v=>set('tb_test_date',v)} keyboardType="numbers-and-punctuation"/>
        <PhotoBtn label="TB Test Document (optional)" field="tb_test_photo"/>
      </View>
      <View style={s.card}>
        <SH icon="test-tube" c="#FF9800" label="Optional Tests (with consent)" />
        <CustomDropDown label="hiv_test_done" data={YES_NO} currentSelected={candidate.hiv_tested}
          setSelected={v=>set('hiv_tested',v)} PlaceHolders="HIV/AIDS test done?"/>
      </View>
      <View style={s.card}>
        <SH icon="medical-bag" c="#4CAF50" label="First Aid Certification (+2 pts)" />
        <PhotoBtn label="First Aid Certificate (optional)" field="first_aid_cert_photo"/>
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
  card:    {backgroundColor:color.white,borderRadius:14,padding:14,marginBottom:12,elevation:2},
  head:    {flexDirection:'row',alignItems:'center',marginBottom:12,paddingBottom:8,borderBottomWidth:1,borderColor:color.light_primary},
  row:     {flexDirection:'row',gap:10},
  photoBox:{height:90,borderWidth:1.5,borderColor:color.outline,borderRadius:10,overflow:'hidden',borderStyle:'dashed',marginBottom:10},
  phCenter:{flex:1,alignItems:'center',justifyContent:'center'},
});
