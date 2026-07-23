import React, {useContext} from 'react';
import {View, Text, TouchableOpacity, StyleSheet} from 'react-native';
import {color, textStyles} from '../../../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import CustomTextInput from '../../../../../components/Input/CustomTextInput';
import CustomDropDown  from '../../../../../components/Input/CustomDropDown';
import FileUpload      from '../../../../../components/Input/FileUpload';
import {PreferenceContext} from '../../../../../Hooks/useContext/Preference';

const JOB_CATS = [
  {id:1,name:'Housemaid / General Help'},{id:2,name:'Nanny / Childcare'},
  {id:3,name:'Cook / Chef'},{id:4,name:'Elderly Care'},{id:5,name:'Driver'},
  {id:6,name:'Cleaner'},{id:7,name:'Gardener'},{id:8,name:'Security Guard'},
];
const EXP_LEVELS = [
  {id:1,name:'No experience (new)'},{id:2,name:'0-2 years'},
  {id:3,name:'2-5 years'},{id:4,name:'5+ years'},
];
const LANGUAGES = ['Amharic','English','Oromiffa','Tigrinya','Somali'];
const DOM_SKILLS = [
  'Cooking (Ethiopian)','Cooking (International)','Cleaning','Childcare',
  'Elderly Care','Laundry','Ironing','Gardening','Driving','First Aid',
];

export default function Step5Skills({candidate, set}) {
  const {translate} = useContext(PreferenceContext);

  const toggleSkill = (skill) => {
    const current = candidate.domestic_skills || [];
    const updated = current.includes(skill)
      ? current.filter(s=>s!==skill)
      : [...current, skill];
    set('domestic_skills', updated);
  };

  const toggleLang = (lang) => {
    const current = candidate.languages || [];
    const updated = current.includes(lang)
      ? current.filter(l=>l!==lang)
      : [...current, lang];
    set('languages', updated);
  };

  return (
    <View>
      <View style={s.card}>
        <SH icon="briefcase-outline" c="#FF9800" label="Job Information" />
        <CustomDropDown label="job_category" data={JOB_CATS}
          currentSelected={candidate.job_category}
          setSelected={v=>set('job_category',v)} PlaceHolders="Select job category"/>
        <CustomTextInput label="job_title" placeholder="e.g. Housekeeper, Nanny"
          input={candidate.job_title} setInput={v=>set('job_title',v)}/>
        <CustomDropDown label="experience_level" data={EXP_LEVELS}
          currentSelected={candidate.experience_level}
          setSelected={v=>set('experience_level',v)} PlaceHolders="Select experience"/>
        <CustomTextInput label="monthly_salary_expectation_etb"
          placeholder="e.g. 3000" input={candidate.salary_expectation}
          setInput={v=>set('salary_expectation',v)} keyboardType="numeric"/>
      </View>

      <View style={s.card}>
        <SH icon="star-circle-outline" c="#9C27B0" label="Domestic Skills" />
        <Text style={[textStyles.text_regular_gray,{fontSize:scale(11),marginBottom:8}]}>
          Select all applicable skills:
        </Text>
        <View style={s.chips}>
          {DOM_SKILLS.map((skill,i)=>{
            const selected = (candidate.domestic_skills||[]).includes(skill);
            return (
              <TouchableOpacity key={i}
                style={[s.chip, selected && {backgroundColor:color.primary, borderColor:color.primary}]}
                onPress={()=>toggleSkill(skill)}>
                <Text style={[{fontSize:scale(11), fontFamily:'Kanit-Regular',
                  color: selected ? color.white : color.textGray}]}>
                  {skill}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={s.card}>
        <SH icon="translate" c="#4CAF50" label="Languages" />
        <View style={s.chips}>
          {LANGUAGES.map((lang,i)=>{
            const selected = (candidate.languages||[]).includes(lang);
            return (
              <TouchableOpacity key={i}
                style={[s.chip, selected && {backgroundColor:'#4CAF50', borderColor:'#4CAF50'}]}
                onPress={()=>toggleLang(lang)}>
                <Text style={[{fontSize:scale(11), fontFamily:'Kanit-Regular',
                  color: selected ? color.white : color.textGray}]}>
                  {lang}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={s.card}>
        <SH icon="file-account-outline" c="#3680E1" label="CV / Resume (Optional)" />
        <FileUpload label="" placeholder="upload_cv" setImage={v=>set('cv',v)}/>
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
  card:  {backgroundColor:color.white,borderRadius:14,padding:14,marginBottom:12,elevation:2},
  head:  {flexDirection:'row',alignItems:'center',marginBottom:12,paddingBottom:8,
    borderBottomWidth:1,borderColor:color.light_primary},
  chips: {flexDirection:'row',flexWrap:'wrap',gap:8},
  chip:  {paddingHorizontal:12,paddingVertical:6,borderRadius:20,
    borderWidth:1.5,borderColor:color.outline,backgroundColor:color.white},
});
