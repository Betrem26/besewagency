/**
 * Layer 4: Peer References (+2 pts)
 */
import React, {useContext, useState} from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity} from 'react-native';
import {color} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import CustomTextInput from '../../../components/Input/CustomTextInput';
import CustomDropDown from '../../../components/Input/CustomDropDown';
import Button from '../../../components/Button/Button';
import SuccessFailModal from '../../../components/modal/SuccessFailModal';
import {TrustScoreContext, calculateTrustScore, getTrustTier} from '../../../Hooks/useContext/TrustScoreContext';
import {updateDomesticWorkerProfile} from '../../../services/BrokerApiService';

const HOW_KNOWN = [
  {id:1,name:'Worked together'},{id:2,name:'Same agency'},
  {id:3,name:'Same neighbourhood'},{id:4,name:'Training classmates'},{id:5,name:'Other'},
];
const WORK_ETHIC = [
  {id:1,name:'Excellent'},{id:2,name:'Good'},{id:3,name:'Average'},{id:4,name:'Below average'},
];
const empty = () => ({full_name:'', phone:'+251', how_known:null, work_ethic:null});

export default function PeerReferenceForm({candidateId, onBack}) {
  const {updateScoreData, getScoreData} = useContext(TrustScoreContext);
  const saved = getScoreData(candidateId||'demo').peer_references || [empty(), empty()];
  const [refs, setRefs] = useState(saved.length >= 2 ? saved : [empty(), empty()]);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [modal, setModal] = useState({visible:false, fail:false, title:'', message:''});

  const set = (i,k,v) => {
    setRefs(p => { const u=[...p]; u[i]={...u[i],[k]:v}; return u; });
    setErrors(p => ({...p,[`${i}_${k}`]:''}));
  };

  const validate = () => {
    const e = {};
    if (!refs[0].full_name)  e['0_full_name']  = 'Required';
    if (!refs[0].phone||refs[0].phone==='+251') e['0_phone'] = 'Required';
    if (!refs[0].how_known)  e['0_how_known']  = 'Required';
    if (!refs[0].work_ethic) e['0_work_ethic'] = 'Required';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setIsLoading(true);
    try {
      const id = candidateId || 'demo';
      const count = refs.filter(r=>r.full_name).length;
      const next = {...getScoreData(id),
        peer_refs_verified: count >= 2,
        peer_references: refs.map(r=>({...r})),
        peer_references_submitted: true,
      };
      await updateScoreData(id, next);
      if (candidateId) {
        const {total} = calculateTrustScore(next);
        const {tier}  = getTrustTier(total);
        await updateDomesticWorkerProfile(candidateId, {
          trust_score: total, trust_tier: tier.toLowerCase(),
          peer_references: refs.filter(r=>r.full_name).map(r=>({
            full_name: r.full_name, phone: r.phone,
            how_known: r.how_known?.name||r.how_known,
            work_ethic: r.work_ethic?.name||r.work_ethic,
          })),
        }).catch(()=>{});
      }
      setModal({visible:true, fail:false, title:'Saved', message:`${count} peer reference(s) saved.`});
    } catch {
      setModal({visible:true, fail:true, title:'Error', message:'Could not save references.'});
    } finally { setIsLoading(false); }
  };

  return (
    <View style={s.root}>
      <View style={s.header}>
        <TouchableOpacity onPress={onBack} style={s.backBtn}>
          <AntDesign name="arrowleft" size={20} color={color.textBlack}/>
          <Text style={s.headerTitle}>Peer References</Text>
        </TouchableOpacity>
        <View style={s.ptsBadge}>
          <Text style={s.ptsText}>+2 pts</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <View style={s.hint}>
          <AntDesign name="infocirlceo" size={13} color={color.primary}/>
          <Text style={s.hintText}>At least 2 peer references for full points</Text>
        </View>

        {refs.map((r, i) => (
          <View key={i} style={[s.card, i<2 && {borderLeftWidth:3, borderLeftColor:'#4CAF50'}]}>
            <Text style={s.cardLabel}>{i<2 ? `Peer ${i+1} (Required)` : `Peer ${i+1} (Optional)`}</Text>
            <CustomTextInput label="Full Name" placeholder="Peer's full name"
              input={r.full_name} setInput={v=>set(i,'full_name',v)}
              autoCapitalize="words" error={errors[`${i}_full_name`]}/>
            <CustomTextInput label="Phone Number" placeholder="+251XXXXXXXXX"
              input={r.phone} setInput={v=>set(i,'phone',v)}
              keyboardType="phone-pad" error={errors[`${i}_phone`]}/>
            <CustomDropDown label="How do they know each other?" data={HOW_KNOWN}
              currentSelected={r.how_known} setSelected={v=>set(i,'how_known',v)}
              PlaceHolders="Select" error={errors[`${i}_how_known`]}/>
            <CustomDropDown label="Work Ethic" data={WORK_ETHIC}
              currentSelected={r.work_ethic} setSelected={v=>set(i,'work_ethic',v)}
              PlaceHolders="Select" error={errors[`${i}_work_ethic`]}/>
          </View>
        ))}

        {refs.length < 4 && (
          <TouchableOpacity style={s.addBtn} onPress={()=>setRefs(p=>[...p,empty()])}>
            <AntDesign name="pluscircleo" size={16} color={color.primary}/>
            <Text style={s.addBtnText}>Add another peer</Text>
          </TouchableOpacity>
        )}

        <View style={{marginTop:8}}>
          <Button theme="primary"
            label={isLoading ? 'Saving...' : 'Save Peer References'}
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
  ptsBadge:   {backgroundColor:'#E8F5E9', paddingHorizontal:10, paddingVertical:4, borderRadius:12},
  ptsText:    {fontFamily:'Nunito-Bold', fontSize:scale(12), color:'#4CAF50'},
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
