/**
 * Layer 3: Community References (+3 pts)
 */
import React, {useContext, useState} from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity} from 'react-native';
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

const COMMUNITY_ROLES = [
  {id:1,name:'Kebele Chairman'},{id:2,name:'Kebele Administrator'},
  {id:3,name:'Community Leader'},{id:4,name:'Religious Leader'},{id:5,name:'Village Elder'},
];
const TRAINING_TYPES = [
  {id:1,name:'Domestic Work Training'},{id:2,name:'Childcare Training'},
  {id:3,name:'Elderly Care Training'},{id:4,name:'Cooking/Catering Course'},
  {id:5,name:'First Aid Course'},{id:6,name:'Language Training'},{id:7,name:'Other'},
];
const YES_NO = [{id:1,name:'Yes'},{id:2,name:'No'}];

export default function CommunityReferenceForm({candidateId, onBack}) {
  const {updateScoreData, getScoreData} = useContext(TrustScoreContext);
  const existing = getScoreData(candidateId||'demo');
  const saved  = existing.community_reference  || {};
  const savedT = existing.training_reference   || {};

  const [comm, setComm] = useState({
    ref_name:          saved.ref_name||'',
    role:              saved.role||null,
    phone:             saved.phone||'+251',
    kebele:            saved.kebele||'',
    woreda:            saved.woreda||'',
    no_criminal:       saved.no_criminal??null,
    address_confirmed: saved.address_confirmed??null,
  });
  const [train, setTrain] = useState({
    institution_name: savedT.institution_name||'',
    training_type:    savedT.training_type||null,
    completion_date:  savedT.completion_date||'',
    has_cert:         savedT.has_cert??null,
  });
  const [hasComm,  setHasComm]  = useState(!!saved.ref_name);
  const [hasTrain, setHasTrain] = useState(!!savedT.institution_name);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [modal, setModal] = useState({visible:false, fail:false, title:'', message:''});

  const sc = (k,v) => { setComm(p=>({...p,[k]:v})); setErrors(p=>({...p,[`c_${k}`]:''})); };
  const st = (k,v) => { setTrain(p=>({...p,[k]:v})); setErrors(p=>({...p,[`t_${k}`]:''})); };

  const validate = () => {
    const e = {};
    if (hasComm) {
      if (!comm.ref_name) e.c_ref_name = 'Required';
      if (!comm.role)     e.c_role     = 'Required';
      if (!comm.phone||comm.phone==='+251') e.c_phone = 'Required';
      if (!comm.kebele)   e.c_kebele   = 'Required';
    }
    if (hasTrain) {
      if (!train.institution_name) e.t_institution_name = 'Required';
      if (!train.training_type)    e.t_training_type    = 'Required';
    }
    if (!hasComm && !hasTrain) e.general = 'Add at least one community reference';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setIsLoading(true);
    try {
      const id = candidateId || 'demo';       // ← fix: effectiveId was missing before
      const next = {...getScoreData(id),
        community_ref_verified: hasComm && !!comm.ref_name,
        community_reference:    hasComm  ? {...comm}  : null,
        training_reference:     hasTrain ? {...train} : null,
        community_references_submitted: true,
      };
      await updateScoreData(id, next);
      if (candidateId) {
        const {total} = calculateTrustScore(next);
        const {tier}  = getTrustTier(total);
        await updateDomesticWorkerProfile(candidateId, {
          trust_score: total, trust_tier: tier.toLowerCase(),
          community_reference: hasComm ? {
            ref_name: comm.ref_name,
            role: comm.role?.name||comm.role,
            phone: comm.phone, kebele: comm.kebele,
          } : undefined,
        }).catch(()=>{});
      }
      setModal({visible:true, fail:false, title:'Saved', message:'Community reference saved.'});
    } catch {
      setModal({visible:true, fail:true, title:'Error', message:'Could not save references.'});
    } finally { setIsLoading(false); }
  };

  return (
    <View style={s.root}>
      <View style={s.header}>
        <TouchableOpacity onPress={onBack} style={s.backBtn}>
          <AntDesign name="arrowleft" size={20} color={color.textBlack}/>
          <Text style={s.headerTitle}>Community References</Text>
        </TouchableOpacity>
        <View style={s.ptsBadge}>
          <Text style={s.ptsText}>+3 pts</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        {errors.general && (
          <View style={s.errorBox}>
            <AntDesign name="exclamationcircle" size={13} color={color.red}/>
            <Text style={s.errorText}>{errors.general}</Text>
          </View>
        )}

        {/* Kebele / Community Leader toggle */}
        <TouchableOpacity style={[s.toggle, hasComm && {borderColor:'#9C27B0'}]}
          onPress={()=>setHasComm(p=>!p)}>
          <MaterialCommunityIcons
            name={hasComm ? 'checkbox-marked' : 'checkbox-blank-outline'}
            size={22} color={hasComm ? '#9C27B0' : color.outline}/>
          <Text style={s.toggleText}>Kebele / Community Leader</Text>
          <View style={[s.ptsMini, {backgroundColor:'#F3E5F5'}]}>
            <Text style={{color:'#9C27B0', fontSize:scale(10), fontFamily:'Kanit-Regular'}}>+3 pts</Text>
          </View>
        </TouchableOpacity>

        {hasComm && (
          <View style={s.card}>
            <CustomTextInput label="Leader Name" placeholder="Full name"
              input={comm.ref_name} setInput={v=>sc('ref_name',v)}
              autoCapitalize="words" error={errors.c_ref_name}/>
            <CustomDropDown label="Role / Title" data={COMMUNITY_ROLES}
              currentSelected={comm.role} setSelected={v=>sc('role',v)}
              PlaceHolders="Select role" error={errors.c_role}/>
            <CustomTextInput label="Phone Number" placeholder="+251XXXXXXXXX"
              input={comm.phone} setInput={v=>sc('phone',v)}
              keyboardType="phone-pad" error={errors.c_phone}/>
            <View style={{flexDirection:'row', gap:10}}>
              <View style={{flex:1}}>
                <CustomTextInput label="Kebele" placeholder="Kebele number/name"
                  input={comm.kebele} setInput={v=>sc('kebele',v)} error={errors.c_kebele}/>
              </View>
              <View style={{flex:1}}>
                <CustomTextInput label="Woreda (optional)" placeholder="Woreda"
                  input={comm.woreda} setInput={v=>sc('woreda',v)} optional/>
              </View>
            </View>
            <CustomDropDown label="Confirms no criminal record" data={YES_NO}
              currentSelected={comm.no_criminal} setSelected={v=>sc('no_criminal',v)}
              PlaceHolders="Select"/>
            <CustomDropDown label="Confirms worker address" data={YES_NO}
              currentSelected={comm.address_confirmed} setSelected={v=>sc('address_confirmed',v)}
              PlaceHolders="Select"/>
          </View>
        )}

        {/* Training Institution toggle */}
        <TouchableOpacity style={[s.toggle, hasTrain && {borderColor:'#9C27B0'}]}
          onPress={()=>setHasTrain(p=>!p)}>
          <MaterialCommunityIcons
            name={hasTrain ? 'checkbox-marked' : 'checkbox-blank-outline'}
            size={22} color={hasTrain ? '#9C27B0' : color.outline}/>
          <Text style={s.toggleText}>Training Institution</Text>
        </TouchableOpacity>

        {hasTrain && (
          <View style={s.card}>
            <CustomTextInput label="Institution Name" placeholder="e.g. TVET College"
              input={train.institution_name} setInput={v=>st('institution_name',v)}
              autoCapitalize="words" error={errors.t_institution_name}/>
            <CustomDropDown label="Training Type" data={TRAINING_TYPES}
              currentSelected={train.training_type} setSelected={v=>st('training_type',v)}
              PlaceHolders="Select training type" error={errors.t_training_type}/>
            <CustomTextInput label="Completion Date" placeholder="DD/MM/YYYY"
              input={train.completion_date} setInput={v=>st('completion_date',v)}
              keyboardType="numbers-and-punctuation"/>
            <CustomDropDown label="Has Completion Certificate?" data={YES_NO}
              currentSelected={train.has_cert} setSelected={v=>st('has_cert',v)}
              PlaceHolders="Select"/>
          </View>
        )}

        <View style={{marginTop:8}}>
          <Button theme="primary"
            label={isLoading ? 'Saving...' : 'Save Community References'}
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
  ptsBadge:   {backgroundColor:'#F3E5F5', paddingHorizontal:10, paddingVertical:4, borderRadius:12},
  ptsText:    {fontFamily:'Nunito-Bold', fontSize:scale(12), color:'#9C27B0'},
  scroll:     {padding:16, paddingBottom:40},
  errorBox:   {flexDirection:'row', alignItems:'center', gap:6, backgroundColor:color.light_red,
               borderRadius:10, padding:10, marginBottom:12},
  errorText:  {fontFamily:'Kanit-Regular', fontSize:scale(12), color:color.red, flex:1},
  toggle:     {flexDirection:'row', alignItems:'center', gap:8, backgroundColor:'#fff',
               borderRadius:12, padding:14, marginBottom:10, elevation:1,
               borderWidth:1.5, borderColor:'#E5E7EB'},
  toggleText: {fontFamily:'Nunito-Bold', fontSize:scale(13), color:color.textBlack, flex:1},
  ptsMini:    {paddingHorizontal:8, paddingVertical:2, borderRadius:8},
  card:       {backgroundColor:'#fff', borderRadius:12, padding:14, marginBottom:12, elevation:1},
});
