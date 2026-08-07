/**
 * ProposalReview — summary screen before sending proposals
 * Broker sees all selected workers with their data, can edit any field, then sends.
 * Flow: AssignWorker → ProposalReview → send → back to requests
 */
import React, {useContext, useState} from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, TextInput, ActivityIndicator,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import {color} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import Button from '../../../components/Button/Button';
import SuccessFailModal from '../../../components/modal/SuccessFailModal';
import {JobRequestContext} from '../../../Hooks/useContext/JobRequestContext';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';
import {getUnifiedTrustTier} from '../../../utils/trustScoreCalculator';
import {updateWorkerAvailability, updateDomesticWorkerProfile} from '../../../services/BrokerApiService';

export default function ProposalReview({route, navigation}) {
  const {request, workers} = route.params || {};
  const {sendProposal} = useContext(JobRequestContext);
  const {userInfo} = useContext(AuthContext);
  const brokerId = userInfo?.party_id || userInfo?._id || userInfo?.sub || '';

  // Each entry: { worker, editedData }
  const [proposals, setProposals] = useState(
    (workers || []).map(w => ({
      worker: w,
      name:         w.full_name || w.name || 'Worker',
      age:          w.age ? String(w.age) : '',
      experience:   String(w.experience_years || 0),
      location:     w.preferred_location || w.region || '',
      work_history: Array.isArray(w.work_history) ? w.work_history : [],
      // Keep languages as array internally — join only for display/editing
      languages:    Array.isArray(w.languages)
                      ? w.languages
                      : String(w.languages || 'Amharic').split(',').map(l => l.trim()).filter(Boolean),
      salary:       String(w.salary_expectation || w.expected_salary || ''),
      note:         '',
      score:        w._unifiedScore || 0,
      tier:         w._tier || 'probation',
      services:     (w.offered_services || []).join(', '),
      id_verified:  !!(w.id_verified),
      health_verified: !!(w.health_verified),
    })),
  );

  const [expandedIdx, setExpandedIdx] = useState(null);
  const [isSending,   setIsSending]   = useState(false);
  const [modal,       setModal]       = useState({visible:false, fail:false, title:'', message:''});

  const update = (idx, field, value) => {
    setProposals(prev => prev.map((p, i) => i === idx ? {...p, [field]: value} : p));
  };

  const removeWorker = idx => {
    setProposals(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSend = async () => {
    if (proposals.length === 0) return;
    const requestId = request?._id || request?.id;
    if (!requestId) {
      setModal({visible:true, fail:true, title:'Error', message:'Request not found.'});
      return;
    }
    setIsSending(true);
    const results = [];
    for (const p of proposals) {
      try {
        const workerPartyId = p.worker.party_id || p.worker._id || p.worker.id || '';
        const salary = Number(p.salary) || request?.salary_budget || 0;
        const res = await sendProposal(requestId, {
          candidate_party_id:     workerPartyId,
          worker_party_id:        workerPartyId,  // explicit — used as worker_id in contract
          reference_code:         workerPartyId,
          worker_id:              workerPartyId,  // contract server field
          broker_party_id:        brokerId,
          agency_id:              brokerId,
          worker_name:            p.name || p.worker?.full_name || p.worker?.name || 'Worker',
          worker_age:             p.age ? Number(p.age) : null,
          worker_location:        p.location || '',
          job_type:               request?.job_type || p.services || 'Household services',
          experience_summary:     p.work_history && p.work_history.length
                                    ? `${p.experience} yrs exp · Previous: ${p.work_history.map(w => `${w.employer}${w.position ? ' ('+w.position+')' : ''}`).join(', ')}`
                                    : `${p.experience} years · ${p.services}`,
          work_history:           p.work_history && p.work_history.length ? p.work_history : undefined,
          trust_score:            p.score,
          trust_tier:             p.tier,
          id_verified:            p.id_verified,
          health_verified:        p.health_verified,
          tb_tested:              p.health_verified,
          languages:              Array.isArray(p.languages)
                                  ? p.languages
                                  : String(p.languages || 'Amharic').split(',').map(l => l.trim()).filter(Boolean),
          employer_rating:        p.worker.average_rating,
          proposed_salary:        salary ? `${Number(salary).toLocaleString()} ${request?.salary_currency||'ETB'}/month` : 'Negotiable',
          proposed_salary_amount: salary,
          proposed_start_date:    request?.start_date || 'To be agreed',
          agent_note:             p.note,
        });
        results.push({name: p.name, success: !!res?.success, message: res?.message});
        // Lock worker — cannot be sent to another household while proposal is pending
        if (res?.success) {
          updateWorkerAvailability(workerPartyId, 'pending_proposal').catch(() => {});
          // Also update local worker cache so MyWorkers roster shows correct status
          updateDomesticWorkerProfile(workerPartyId, {availability_status: 'pending_proposal'}).catch(() => {});
        }
      } catch (e) {
        results.push({name: p.name, success: false, message: e?.message});
      }
    }
    setIsSending(false);
    const sent   = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;
    setModal({
      visible: true,
      fail: sent === 0,
      title: sent > 0 ? `${sent} Proposal${sent>1?'s':''} Sent ✓` : 'Failed',
      message: sent > 0
        ? `${sent} proposal${sent>1?'s':''} sent to household.${failed>0?` ${failed} failed.`:''}\n\nHousehold will review and choose the best fit.`
        : `Could not send.\n${results.map(r=>r.message).filter(Boolean).join('\n')||'Please try again.'}`,
    });
  };

  if (!request || proposals.length === 0) {
    return (
      <View style={{flex:1,alignItems:'center',justifyContent:'center',padding:32}}>
        <MaterialCommunityIcons name="clipboard-alert-outline" size={52} color={color.outline}/>
        <Text style={{fontFamily:'Nunito-Bold',fontSize:scale(15),color:'#111827',marginTop:14,textAlign:'center'}}>
          No proposals to review
        </Text>
        <TouchableOpacity style={{marginTop:16,backgroundColor:color.primary,borderRadius:12,paddingVertical:12,paddingHorizontal:24}}
          onPress={() => navigation.goBack()}>
          <Text style={{color:'#fff',fontFamily:'Nunito-Bold',fontSize:scale(13)}}>← Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{flex:1,backgroundColor:'#F4F6FB'}}>
      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v => setModal(p=>({...p,visible:v}))}
        title={modal.title} message={modal.message} fail={modal.fail}
        handleClose={() => {
          setModal(p=>({...p,visible:false}));
          if (!modal.fail) {
            navigation.navigate('broker-requests', {initialTab: 'proposals'});
          }
        }}
      />
      <TransparentNav back backLabel="Select Workers" />

      <ScrollView contentContainerStyle={{padding:14,paddingBottom:120}}>

        {/* Request summary */}
        <View style={s.reqCard}>
          <View style={s.reqRow}>
            <MaterialCommunityIcons name="home-outline" size={18} color={color.primary}/>
            <Text style={s.reqTitle}>{request.job_type || 'Household Request'}</Text>
          </View>
          <Text style={s.reqSub}>📍 {request.region||'—'} · {request.employment_type||request.arrangement||'—'}</Text>
          <Text style={s.reqSub}>Budget: {request.salary_budget ? `${Number(request.salary_budget).toLocaleString()} ${request.salary_currency||'ETB'}/mo` : '—'}</Text>
        </View>

        {/* Privacy note */}
        <View style={s.privacyNote}>
          <MaterialCommunityIcons name="shield-lock-outline" size={13} color="#9C27B0"/>
          <Text style={s.privacyText}>
            Worker name and contact are hidden from household until contract is signed. Only score, experience, and skills are shown.
          </Text>
        </View>

        <Text style={s.sectionTitle}>{proposals.length} Proposal{proposals.length>1?'s':''} to Send</Text>

        {proposals.map((p, idx) => {
          const tier    = getUnifiedTrustTier(p.score);
          const isOpen  = expandedIdx === idx;
          return (
            <View key={idx} style={[s.card, isOpen && s.cardOpen]}>

              {/* Header row */}
              <View style={s.cardHeader}>
                <View style={[s.avatar, {borderColor: tier.border}]}>
                  <MaterialCommunityIcons name="account" size={24} color={tier.color}/>
                </View>
                <View style={{flex:1, marginLeft:10}}>
                  <Text style={s.workerName}>{p.services || 'Household services'}</Text>
                  <Text style={s.workerMeta}>{p.name}{p.age ? ` · Age ${p.age}` : ''}</Text>
                  <Text style={s.workerMeta}>{p.experience} yrs</Text>
                  {/* Work history */}
                  {p.work_history && p.work_history.length > 0 && (
                    <View style={{marginTop:4}}>
                      {p.work_history.map((wh, wi) => (
                        <Text key={wi} style={[s.workerMeta, {color:'#374151'}]}>
                          🏠 {wh.employer}{wh.position ? ` · ${wh.position}` : ''}{wh.years ? ` (${wh.years}yr)` : ''}
                        </Text>
                      ))}
                    </View>
                  )}
                  {/* Matched services badges: show which request services this proposal covers */}
                  {(() => {
                    const reqSV = (request?.required_services || []).map(sv => String(sv).toLowerCase());
                    const pSV = (p.services || '').split(',').map(s => s.trim()).filter(Boolean).map(s => s.toLowerCase());
                    const fromMatcher = p.matchDetails && p.matchDetails.badges && p.matchDetails.badges.length ? p.matchDetails.badges : null;
                    const matched = fromMatcher && fromMatcher.length
                      ? fromMatcher
                      : reqSV.filter(sv => pSV.includes(sv)).map(sv => sv.charAt(0).toUpperCase() + sv.slice(1));

                    return matched && matched.length > 0 ? (
                      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6}}>
                        {matched.map((m, i) => (
                          <View key={i} style={{backgroundColor: color.light_primary, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6, marginRight: 6}}>
                            <Text style={{fontSize: scale(10), color: color.primary, fontFamily: 'Kanit-Regular'}}>✓ {m}</Text>
                          </View>
                        ))}
                      </View>
                    ) : null;
                  })()}
                  <Text style={s.workerMeta}>{Array.isArray(p.languages) ? p.languages.join(', ') : p.languages}</Text>
                  {p.location ? <Text style={s.workerMeta}>📍 {p.location}</Text> : null}
                  {p.salary ? (
                    <Text style={s.salaryText}>Salary: {Number(p.salary).toLocaleString()} ETB/mo</Text>
                  ) : (
                    <Text style={[s.salaryText,{color:'#9CA3AF'}]}>Salary: not set (tap edit)</Text>
                  )}
                </View>
                {/* Trust badge */}
                <View style={[s.scoreBadge,{backgroundColor:tier.bg,borderColor:tier.border}]}>
                  <Text style={[s.scoreNum,{color:tier.color}]}>{p.score}</Text>
                  <Text style={[s.scoreTier,{color:tier.color}]}>{tier.label}</Text>
                </View>
              </View>

              {/* Verification chips */}
              <View style={s.verRow}>
                <View style={[s.verChip,{backgroundColor:p.id_verified?'#E8F5E9':'#F3F4F6'}]}>
                  <MaterialCommunityIcons name="card-account-details-outline" size={11} color={p.id_verified?color.green:'#9CA3AF'}/>
                  <Text style={[s.verText,{color:p.id_verified?color.green:'#9CA3AF'}]}>ID {p.id_verified?'✓':'✗'}</Text>
                </View>
                <View style={[s.verChip,{backgroundColor:p.health_verified?'#E8F5E9':'#F3F4F6'}]}>
                  <MaterialCommunityIcons name="heart-pulse" size={11} color={p.health_verified?color.green:'#9CA3AF'}/>
                  <Text style={[s.verText,{color:p.health_verified?color.green:'#9CA3AF'}]}>Health {p.health_verified?'✓':'✗'}</Text>
                </View>
              </View>

              {/* Actions: Edit / Send */}
              <View style={s.actionRow}>
                <TouchableOpacity style={s.editBtn} onPress={()=>setExpandedIdx(isOpen?null:idx)}>
                  <MaterialCommunityIcons name={isOpen?'chevron-up':'pencil-outline'} size={14} color={color.primary}/>
                  <Text style={s.editBtnText}>{isOpen?'Collapse':'Edit info'}</Text>
                </TouchableOpacity>
                {idx === 0 ? (
                  <TouchableOpacity
                    style={[s.sendBtn, proposals.length === 0 && s.disabledBtn]}
                    onPress={handleSend}
                    disabled={proposals.length === 0}>
                    <MaterialCommunityIcons name="send" size={14} color="#fff"/>
                    <Text style={s.sendBtnText}>Send {proposals.length} Proposal{proposals.length>1?'s':''}</Text>
                  </TouchableOpacity>
                ) : null}
              </View>

              {/* Expanded edit form */}
              {isOpen && (
                <View style={s.editForm}>
                  <Text style={s.formTitle}>Edit proposal info</Text>
                  <EditRow label="Full Name" value={p.name} onChangeText={v=>update(idx,'name',v)}/>
                  <EditRow label="Age" value={p.age} onChangeText={v=>update(idx,'age',v)} keyboard="numeric" placeholder="e.g. 28"/>
                  <EditRow label="Location (general area)" value={p.location} onChangeText={v=>update(idx,'location',v)} placeholder="e.g. Bole, Addis Ababa"/>
                  <EditRow label="Experience (years)" value={p.experience} onChangeText={v=>update(idx,'experience',v)} keyboard="numeric"/>
                  <EditRow label="Languages" 
                    value={Array.isArray(p.languages) ? p.languages.join(', ') : p.languages} 
                    onChangeText={v=>update(idx,'languages', v.split(',').map(l=>l.trim()).filter(Boolean))} 
                    placeholder="e.g. Amharic, English"/>
                  <EditRow label="Expected Salary (ETB)" value={p.salary} onChangeText={v=>update(idx,'salary',v)} keyboard="numeric" placeholder="e.g. 3500"/>
                  <EditRow label="Services" value={p.services} onChangeText={v=>update(idx,'services',v)} placeholder="e.g. cooking, cleaning"/>
                  <View style={{marginTop:6}}>
                    <Text style={s.fieldLabel}>Note to household (optional)</Text>
                    <TextInput
                      style={[s.fieldInput,{minHeight:64,textAlignVertical:'top'}]}
                      value={p.note} onChangeText={v=>update(idx,'note',v)}
                      placeholder="Why this worker is a good fit..."
                      placeholderTextColor="#9CA3AF" multiline maxLength={300}
                    />
                    <Text style={{fontFamily:'Kanit-Regular',fontSize:scale(9),color:'#9CA3AF',textAlign:'right'}}>{(p.note||'').length}/300</Text>
                  </View>
                  <TouchableOpacity style={s.doneBtn} onPress={()=>setExpandedIdx(null)}>
                    <AntDesign name="check" size={14} color="#fff"/>
                    <Text style={s.doneBtnText}>Done editing</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>

    </View>
  );
}

function EditRow({label, value, onChangeText, keyboard, placeholder}) {
  return (
    <View style={{marginBottom:10}}>
      <Text style={s.fieldLabel}>{label}</Text>
      <TextInput
        style={s.fieldInput}
        value={value} onChangeText={onChangeText}
        keyboardType={keyboard||'default'}
        placeholder={placeholder||''}
        placeholderTextColor="#9CA3AF"
        autoCapitalize={keyboard?'none':'words'}
      />
    </View>
  );
}

const s = StyleSheet.create({
  reqCard:    {backgroundColor:'#fff',borderRadius:14,padding:14,marginBottom:10,elevation:2,borderWidth:1,borderColor:color.light_primary},
  reqRow:     {flexDirection:'row',alignItems:'center',gap:6,marginBottom:4},
  reqTitle:   {fontFamily:'Nunito-Bold',fontSize:scale(15),color:'#111827'},
  reqSub:     {fontFamily:'Kanit-Regular',fontSize:scale(12),color:color.textGray,marginTop:2},
  privacyNote:{flexDirection:'row',alignItems:'flex-start',gap:6,backgroundColor:'#F3E5F5',borderRadius:10,padding:10,marginBottom:10},
  privacyText:{fontFamily:'Kanit-Regular',fontSize:scale(10),color:'#9C27B0',flex:1,lineHeight:15},
  sectionTitle:{fontFamily:'Nunito-Bold',fontSize:scale(14),color:'#111827',marginBottom:8},
  card:       {backgroundColor:'#fff',borderRadius:14,padding:14,marginBottom:10,elevation:2,borderWidth:1.5,borderColor:'#E5E7EB'},
  cardOpen:   {borderColor:color.primary},
  cardHeader: {flexDirection:'row',alignItems:'flex-start',marginBottom:8},
  avatar:     {width:46,height:46,borderRadius:23,borderWidth:2,alignItems:'center',justifyContent:'center',backgroundColor:'#F9FAFB'},
  workerName: {fontFamily:'Nunito-Bold',fontSize:scale(14),color:'#111827'},
  workerMeta: {fontFamily:'Kanit-Regular',fontSize:scale(11),color:color.textGray,marginTop:2},
  salaryText: {fontFamily:'Kanit-Regular',fontSize:scale(11),color:'#16A34A',marginTop:2},
  scoreBadge: {alignItems:'center',borderRadius:10,borderWidth:1.5,paddingHorizontal:10,paddingVertical:6,minWidth:54,marginLeft:8},
  scoreNum:   {fontFamily:'Nunito-Bold',fontSize:scale(18)},
  scoreTier:  {fontFamily:'Kanit-Regular',fontSize:scale(8),textTransform:'capitalize'},
  verRow:     {flexDirection:'row',gap:6,marginBottom:8},
  verChip:    {flexDirection:'row',alignItems:'center',gap:3,borderRadius:6,paddingHorizontal:7,paddingVertical:3},
  verText:    {fontFamily:'Kanit-Regular',fontSize:scale(10)},
  actionRow:  {flexDirection:'row',gap:8,paddingTop:8,borderTopWidth:1,borderColor:'#F3F4F6'},
  editBtn:    {flexDirection:'row',alignItems:'center',gap:5,flex:1,justifyContent:'center',paddingVertical:8,borderRadius:8,borderWidth:1,borderColor:color.primary},
  editBtnText:{fontFamily:'Nunito-Bold',fontSize:scale(11),color:color.primary},
  removeBtn:  {flexDirection:'row',alignItems:'center',gap:5,paddingVertical:8,paddingHorizontal:14,borderRadius:8,borderWidth:1,borderColor:'#EF4444'},
  removeBtnText:{fontFamily:'Nunito-Bold',fontSize:scale(11),color:'#EF4444'},
  sendBtn:    {flexDirection:'row',alignItems:'center',gap:5,justifyContent:'center',flex:1,paddingVertical:8,borderRadius:8,backgroundColor:color.primary},
  sendBtnText:{fontFamily:'Nunito-Bold',fontSize:scale(11),color:'#fff'},
  disabledBtn:{backgroundColor:'#CBD5E1'},
  editForm:   {marginTop:12,backgroundColor:'#F8FAFC',borderRadius:10,padding:12,borderWidth:1,borderColor:'#E0E7FF'},
  formTitle:  {fontFamily:'Nunito-Bold',fontSize:scale(13),color:'#3730A3',marginBottom:10},
  fieldLabel: {fontFamily:'Nunito-Bold',fontSize:scale(11),color:'#374151',marginBottom:4},
  fieldInput: {fontFamily:'Kanit-Regular',fontSize:scale(13),color:'#111827',borderWidth:1.5,borderColor:'#E5E7EB',borderRadius:8,paddingHorizontal:10,paddingVertical:8,backgroundColor:'#fff'},
  doneBtn:    {flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6,backgroundColor:color.primary,borderRadius:8,paddingVertical:10,marginTop:10},
  doneBtnText:{fontFamily:'Nunito-Bold',fontSize:scale(12),color:'#fff'},
  footer:     {position:'absolute',bottom:0,left:0,right:0,backgroundColor:'#fff',padding:14,borderTopWidth:1,borderColor:color.light_primary,elevation:8},
});
