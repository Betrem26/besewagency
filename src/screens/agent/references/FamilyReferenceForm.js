/**
 * Layer 1: Family References (+5 pts)
 */
import React, {useContext, useState} from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator} from 'react-native';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import CustomTextInput from '../../../components/Input/CustomTextInput';
import CustomDropDown from '../../../components/Input/CustomDropDown';
import Button from '../../../components/Button/Button';
import SuccessFailModal from '../../../components/modal/SuccessFailModal';
import {TrustScoreContext, calculateTrustScore, getTrustTier} from '../../../Hooks/useContext/TrustScoreContext';
import {updateDomesticWorkerProfile} from '../../../services/BrokerApiService';

const RELATIONSHIPS = [
  {id:1,name:'Father'},{id:2,name:'Mother'},{id:3,name:'Sibling'},
  {id:4,name:'Spouse'},{id:5,name:'Uncle/Aunt'},{id:6,name:'Cousin'},
  {id:7,name:'Grandparent'},{id:8,name:'Other'},
];
const empty = () => ({full_name:'', relationship:null, phone:'+251', address:'', kebele:''});

export default function FamilyReferenceForm({candidateId, onBack}) {
  const {updateScoreData, getScoreData} = useContext(TrustScoreContext);
  const saved = getScoreData(candidateId||'demo').family_references || [empty(), empty()];
  const [refs, setRefs] = useState(saved.length >= 1 ? saved : [empty(), empty()]);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [modal, setModal] = useState({visible:false, fail:false, title:'', message:''});

  const set = (i, k, v) => {
    setRefs(p => { const u=[...p]; u[i]={...u[i],[k]:v}; return u; });
    setErrors(p => ({...p,[`${i}_${k}`]:''}));
  };

  const validate = () => {
    const e = {};
    if (!refs[0].full_name)    e['0_full_name']    = 'Required';
    if (!refs[0].relationship) e['0_relationship'] = 'Required';
    if (!refs[0].phone || refs[0].phone==='+251') e['0_phone'] = 'Required';
    if (!refs[0].address)      e['0_address']      = 'Required';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setIsLoading(true);
    try {
      const id = candidateId || 'demo';
      const next = {...getScoreData(id),
        family_refs_verified: refs.filter(r=>r.full_name).length >= 1,
        family_references: refs.map(r=>({...r})),
        family_references_submitted: true,
      };
      await updateScoreData(id, next);
      if (candidateId) {
        const {total} = calculateTrustScore(next);
        const {tier}  = getTrustTier(total);
        await updateDomesticWorkerProfile(candidateId, {
          trust_score: total, trust_tier: tier.toLowerCase(),
          family_references: refs.map(r=>({
            full_name: r.full_name,
            relationship: r.relationship?.name||r.relationship,
            phone: r.phone, address: r.address,
          })),
        }).catch(()=>{});
      }
      setModal({visible:true, fail:false, title:'Saved', message:`${refs.filter(r=>r.full_name).length} family reference(s) saved.`});
    } catch {
      setModal({visible:true, fail:true, title:'Error', message:'Could not save references.'});
    } finally { setIsLoading(false); }
  };

  return (
    <View style={s.root}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={onBack} style={s.backBtn}>
          <AntDesign name="arrowleft" size={20} color={color.textBlack}/>
          <Text style={s.headerTitle}>Family References</Text>
        </TouchableOpacity>
        <View style={s.ptsBadge}>
          <Text style={s.ptsText}>+5 pts</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        {refs.map((r, i) => (
          <View key={i} style={[s.card, i===0 && {borderLeftWidth:3, borderLeftColor:'#E91E63'}]}>
            <Text style={s.cardLabel}>{i===0 ? 'Primary Contact *' : `Contact ${i+1}`}</Text>
            <CustomTextInput label="Full Name" placeholder="Contact's full name"
              input={r.full_name} setInput={v=>set(i,'full_name',v)}
              autoCapitalize="words" error={errors[`${i}_full_name`]}/>
            <CustomDropDown label="Relationship" data={RELATIONSHIPS}
              currentSelected={r.relationship} setSelected={v=>set(i,'relationship',v)}
              PlaceHolders="Select relationship" error={errors[`${i}_relationship`]}/>
            <CustomTextInput label="Phone Number" placeholder="+251XXXXXXXXX"
              input={r.phone} setInput={v=>set(i,'phone',v)}
              keyboardType="phone-pad" error={errors[`${i}_phone`]}/>
            <CustomTextInput label="Address (Kebele/Woreda)" placeholder="e.g. Bole, Woreda 03"
              input={r.address} setInput={v=>set(i,'address',v)} error={errors[`${i}_address`]}/>
          </View>
        ))}

        {refs.length < 3 && (
          <TouchableOpacity style={s.addBtn} onPress={()=>setRefs(p=>[...p,empty()])}>
            <AntDesign name="pluscircleo" size={16} color={color.primary}/>
            <Text style={s.addBtnText}>Add another contact</Text>
          </TouchableOpacity>
        )}

        <View style={{marginTop:8}}>
          <Button theme="primary"
            label={isLoading ? 'Saving...' : 'Save Family References'}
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
  ptsBadge:   {backgroundColor:'#FCE4EC', paddingHorizontal:10, paddingVertical:4, borderRadius:12},
  ptsText:    {fontFamily:'Nunito-Bold', fontSize:scale(12), color:'#E91E63'},
  scroll:     {padding:16, paddingBottom:40},
  card:       {backgroundColor:'#fff', borderRadius:12, padding:14, marginBottom:12, elevation:1},
  cardLabel:  {fontFamily:'Nunito-Bold', fontSize:scale(13), color:color.textBlack, marginBottom:10},
  addBtn:     {flexDirection:'row', alignItems:'center', justifyContent:'center', gap:8,
               padding:12, borderWidth:1.5, borderStyle:'dashed', borderColor:color.primary,
               borderRadius:12, marginBottom:14},
  addBtnText: {fontFamily:'Kanit-Regular', fontSize:scale(13), color:color.primary},
});
