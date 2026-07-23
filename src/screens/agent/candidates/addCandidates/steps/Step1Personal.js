import React, {useContext} from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {color, textStyles} from '../../../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import CustomTextInput from '../../../../../components/Input/CustomTextInput';
import CustomDropDown  from '../../../../../components/Input/CustomDropDown';
import FilterInput     from '../../../../../components/Input/FilterInput';
import FileUpload      from '../../../../../components/Input/FileUpload';
import {PreferenceContext} from '../../../../../Hooks/useContext/Preference';

const GENDERS     = [{id:1,name:'male'},{id:2,name:'female'}];
const EDUCATION   = [{id:1,name:'any'},{id:2,name:'can read/write'},{id:3,name:'elementary'},
  {id:4,name:'high school'},{id:5,name:'TVET'},{id:6,name:'degree'},{id:7,name:'other'}];
const REGIONS     = ['Addis Ababa','Oromia','Amhara','Tigray','SNNPR','Dire Dawa','Harari','Somali','Afar'];

export default function Step1Personal({candidate, set}) {
  const {translate} = useContext(PreferenceContext);
  return (
    <View style={s.card}>
      <View style={s.head}><MaterialCommunityIcons name="account-outline" size={18} color="#3680E1"/>
        <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginLeft:8, color:"#3680E1"}]}>Personal Information</Text>
      </View>
      <View style={s.row}>
        <View style={{flex:1}}>
          <CustomTextInput label="first_name" placeholder={translate('enter_here')} input={candidate.first_name}
            setInput={v=>set('first_name',v)} autoCapitalize="words" />
        </View>
        <View style={{flex:1}}>
          <CustomTextInput label="last_name" placeholder={translate('enter_here')} input={candidate.last_name}
            setInput={v=>set('last_name',v)} autoCapitalize="words" />
        </View>
      </View>
      <CustomTextInput label="phone_number" placeholder="+251XXXXXXXXX" input={candidate.phone_number}
        setInput={v=>set('phone_number',v)} keyboardType="phone-pad" />
      <View style={s.row}>
        <View style={{flex:1}}>
          <CustomDropDown label="gender" data={GENDERS} currentSelected={candidate.gender}
            setSelected={v=>set('gender',v)} PlaceHolders="Select" />
        </View>
        <View style={{flex:1}}>
          <CustomTextInput label="date_of_birth" placeholder="DD/MM/YYYY"
            input={candidate.dob} setInput={v=>set('dob',v)} keyboardType="numbers-and-punctuation" />
        </View>
      </View>
      <FilterInput label="region" handleValueChange={(_,v)=>set('region',v)}
        value={candidate.region} data={REGIONS} />
      <View style={s.row}>
        <View style={{flex:1}}>
          <CustomTextInput label="woreda" placeholder={translate('enter_here')} input={candidate.woreda}
            setInput={v=>set('woreda',v)} optional />
        </View>
        <View style={{flex:1}}>
          <CustomTextInput label="kebele" placeholder={translate('enter_here')} input={candidate.kebele}
            setInput={v=>set('kebele',v)} optional />
        </View>
      </View>
      <CustomDropDown label="education_level" data={EDUCATION} currentSelected={candidate.education_level}
        setSelected={v=>set('education_level',v)} PlaceHolders="Select" />
      <FileUpload label="candidate_photo" placeholder="upload_photo"
        setImage={v=>set('photo',v)} />
    </View>
  );
}
const s = StyleSheet.create({
  card: {backgroundColor:color.white, borderRadius:14, padding:14, marginBottom:12, elevation:2},
  head: {flexDirection:'row', alignItems:'center', marginBottom:12, paddingBottom:8,
    borderBottomWidth:1, borderColor:color.light_primary},
  row:  {flexDirection:'row', gap:10},
});
