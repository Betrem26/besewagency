/**
 * Layer 2: Employer References (+10 pts)
 */
import React, {useContext, useState} from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity} from 'react-native';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import CustomTextInput from '../../../components/Input/CustomTextInput';
import CustomDropDown from '../../../components/Input/CustomDropDown';
import Button from '../../../components/Button/Button';
import SuccessFailModal from '../../../components/modal/SuccessFailModal';
import {TrustScoreContext, calculateTrustScore, getTrustTier} from '../../../Hooks/useContext/TrustScoreContext';
import {updateDomesticWorkerProfile} from '../../../services/BrokerApiService';

const DURATION_OPTIONS = [
  {id:1,name:'Less than 3 months'},{id:2,name:'3–6 months'},
  {id:3,name:'6–12 months'},{id:4,name:'1–2 years'},
  {id:5,name:'2–5 years'},{id:6,name:'More than 5 years'},
];
const LEAVE_REASONS = [
  {id:1,name:'Contract ended'},{id:2,name:'Better opportunity'},
  {id:3,name:'Family reasons'},{id:4,name:'Salary dispute'},
  {id:5,name:'Relocation'},{id:6,name:'Mutual agreement'},{id:7,name:'Other'},
];
const WOULD_REHIRE = [{id:1,name:'Yes'},{id:2,name:'No'},{id:3,name:'Maybe'}];

const empty = () => ({
  employer_name:'', employer_phone:'+251', employer_address:'',
  job_title:'', duration:null, leave_reason:null, would_rehire:null,
});

export default function EmployerReferenceForm({candidateId, onBack}) {
  const {updateScoreData, getScoreData} = useContext(TrustScoreContext);
  const saved = getScoreData(candidateId||'demo').employer_references || [empty(), empty()];
  const [refs, setRefs] = useState(saved.length >= 2 ? saved : [empty(), empty()]);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [modal, setModal] = useState({visible:false, fail:false, title:'', message:''});

  const set = (i, k, v) => {
    setRefs(p => { const u=[...p]; u[i]={...u[i],[k]:v}; return u; });
    setErrors(p => ({...p,[`${i}_${k}`]:''}));
  };

  const validate = () => {
    const e = {};
    refs.slice(0,2).forEach((r,i) => {
      if (!r.employer_name)  e[`${i}_employer_name`]  = 'Required';
      if (!r.employer_phone || r.employer_phone==='+251') e[`${i}_employer_phone`] = 'Required';
      if (!r.job_title)      e[`${i}_job_title`]      = 'Required';
      if (!r.duration)       e[`${i}_duration`]       = 'Required';
      if (!r.leave_reason)   e[`${i}_leave_reason`]   = 'Required';
      if (!r.would_rehire)   e[`${i}_would_rehire`]   = 'Required';
    });
    setErrors(e);
    return !Object.keys(e).length;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setIsLoading(true);
    try {
      const id = candidateId || 'demo';
      const count = refs.filter(r=>r.employer_name).length;
      const next = {...getScoreData(id),
        employer_refs_positive: count >= 2,
        employer_references: refs.map(r=>({...r})),
        employer_references_submitted: true,
      };
      await updateScoreData(id, next);
      if (candidateId) {
        const {total} = calculateTrustScore(next);
        const {tier}  = getTrustTier(total);
        await updateDomesticWorkerProfile(candidateId, {
          trust_score: total, trust_tier: tier.toLowerCase(),
          employer_references: refs.map(r=>({
            employer_name: r.employer_name, employer_phone: r.employer_phone,
            job_title: r.job_title, duration: r.duration?.name||r.duration,
            leave_reason: r.leave_reason?.name||r.leave_reason,
            would_rehire: r.would_rehire?.name||r.would_rehire,
          })),
        }).catch(()=>{});
      }
      setModal({visible:true, fail:false, title:'Saved', message:`${count} employer reference(s) saved.`});
    } catch {
      setModal({visible:true, fail:true, title:'Error', message:'Could not save references.'});
    } finally { setIsLoading(false); }
  };

  return (
    <View style={s.root}>
      <View style={s.header}>
        <TouchableOpacity onPress={onBack} style={s.backBtn}>
          <AntDesign name="arrowleft" size={20} color={color.textBlack}/>
          <Text style={s.headerTitle}>Employer References</Text>
        </TouchableOpacity>
        <View style={s.ptsBadge}>
          <Text style={s.ptsText}>+10 pts</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <View style={s.hint}>
          <AntDesign name="infocirlceo" size={13} color={color.primary}/>
          <Text style={s.hintText}>Minimum 2 previous employers required</Text>
        </View>

        {refs.map((r, i) => (
          <View key={i} style={[s.card, i<2 && {borderLeftWidth:3, borderLeftColor:color.primary}]}>
            <Text style={s.cardLabel}>{i<2 ? `Employer ${i+1} (Required)` : `Employer ${i+1} (Optional)`}</Text>
            <CustomTextInput label="Employer / Household Name" placeholder="e.g. Ato Bekele"
              input={r.employer_name} setInput={v=>set(i,'employer_name',v)}
              autoCapitalize="words" error={errors[`${i}_employer_name`]}/>
            <CustomTextInput label="Phone Number" placeholder="+251XXXXXXXXX"
              input={r.employer_phone} setInput={v=>set(i,'employer_phone',v)}
              keyboardType="phone-pad" error={errors[`${i}_employer_phone`]}/>
            <CustomTextInput label="Job Title" placeholder="e.g. Housekeeper, Nanny"
              input={r.job_title} setInput={v=>set(i,'job_title',v)}
              error={errors[`${i}_job_title`]}/>
            <CustomDropDown label="Employment Duration" data={DURATION_OPTIONS}
              currentSelected={r.duration} setSelected={v=>set(i,'duration',v)}
              PlaceHolders="Select duration" error={errors[`${i}_duration`]}/>
            <CustomDropDown label="Reason for Leaving" data={LEAVE_REASONS}
              currentSelected={r.leave_reason} setSelected={v=>set(i,'leave_reason',v)}
              PlaceHolders="Select reason" error={errors[`${i}_leave_reason`]}/>
            <CustomDropDown label="Would Employer Rehire?" data={WOULD_REHIRE}
              currentSelected={r.would_rehire} setSelected={v=>set(i,'would_rehire',v)}
              PlaceHolders="Select" error={errors[`${i}_would_rehire`]}/>
          </View>
        ))}

        {refs.length < 5 && (
          <TouchableOpacity style={s.addBtn} onPress={()=>setRefs(p=>[...p,empty()])}>
            <AntDesign name="pluscircleo" size={16} color={color.primary}/>
            <Text style={s.addBtnText}>Add another employer</Text>
          </TouchableOpacity>
        )}

        <View style={{marginTop:8}}>
          <Button theme="primary"
            label={isLoading ? 'Saving...' : 'Save Employer References'}
            onPress={handleSave} disabled={isLoading}/>
        </View>
      </ScrollView>

      <SuccessFailModal modalVisibility={modal.visible}
        setModalVisibility={v=>setModal(p=>({...p,visible:v}))}
        fail={modal.fail} title={modal.title} message={modal.message}
        handleClose={()=>{setModal(p=>({...p,visible:false})); if(!modal.fail) onBack();}}/>
    </View>
  );
}

const s = StyleSheet.create({
  root:       {flex:1, backgroundColor:'#F4F6FB'},
  header:     {flexDirection:'row', alignItems:'center', justifyContent:'space-between',
               paddingHorizontal:16, paddingVertical:12, backgroundColor:'#fff',
               borderBottomWidth:1, borderColor:'#E5E7EB'},
  backBtn:    {flexDirection:'row', alignItems:'center', gap:8},
  headerTitle:{fontFamily:'Nunito-Bold', fontSize:scale(16), color:color.textBlack},
  ptsBadge:   {backgroundColor:'#E3F2FD', paddingHorizontal:10, paddingVertical:4, borderRadius:12},
  ptsText:    {fontFamily:'Nunito-Bold', fontSize:scale(12), color:color.primary},
  scroll:     {padding:16, paddingBottom:40},
  hint:       {flexDirection:'row', alignItems:'center', gap:6, backgroundColor:'#EEF2FF',
               borderRadius:10, padding:10, marginBottom:12},
  hintText:   {fontFamily:'Kanit-Regular', fontSize:scale(12), color:color.primary},
  card:       {backgroundColor:'#fff', borderRadius:12, padding:14, marginBottom:12, elevation:1},
  cardLabel:  {fontFamily:'Nunito-Bold', fontSize:scale(13), color:color.textBlack, marginBottom:10},
  addBtn:     {flexDirection:'row', alignItems:'center', justifyContent:'center', gap:8,
               padding:12, borderWidth:1.5, borderStyle:'dashed', borderColor:color.primary,
               borderRadius:12, marginBottom:14},
  addBtnText: {fontFamily:'Kanit-Regular', fontSize:scale(13), color:color.primary},
});
