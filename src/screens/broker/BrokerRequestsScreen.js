/**
 * Broker: Request Feed & Candidate Matching
 * See incoming household requests, claim them, match a candidate, send anonymized proposal
 */
import React, {useContext, useEffect, useState} from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput, Alert} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import TransparentNav from '../../components/TopNavigation/TransparentNav/TransparentNav';
import TrustScoreBadge from '../../components/TrustScore/TrustScoreBadge';
import Button from '../../components/Button/Button';
import SuccessFailModal from '../../components/modal/SuccessFailModal';
import {JobRequestContext, REQUEST_STATUS} from '../../Hooks/useContext/JobRequestContext';
import {TrustScoreContext} from '../../Hooks/useContext/TrustScoreContext';
import {AuthContext} from '../../Hooks/useContext/AuthContext';

// Demo verified candidates in broker's database
const BROKER_CANDIDATES = [
  {id:'c1', ref:'CAND-AB123', name:'Tigist B.', job_types:['Housemaid / General Help','Cleaner'],
   experience:'3 years', trust_score:88, trust_tier:'Gold',
   id_verified:true, health_verified:true, tb_tested:true, languages:'Amharic, English',
   salary_min:3000},
  {id:'c2', ref:'CAND-TH456', name:'Almaz H.', job_types:['Nanny / Childcare','Housemaid / General Help'],
   experience:'2 years', trust_score:74, trust_tier:'Silver',
   id_verified:true, health_verified:true, tb_tested:true, languages:'Amharic',
   salary_min:3500},
  {id:'c3', ref:'CAND-BT789', name:'Birke T.', job_types:['Elderly Care'],
   experience:'5 years', trust_score:91, trust_tier:'Gold',
   id_verified:true, health_verified:true, tb_tested:true, languages:'Amharic, Oromiffa',
   salary_min:4500},
  {id:'c4', ref:'CAND-HG012', name:'Hana G.', job_types:['Cook / Chef'],
   experience:'1 year', trust_score:60, trust_tier:'Bronze',
   id_verified:true, health_verified:false, tb_tested:true, languages:'Amharic',
   salary_min:2800},
];

const TIER_COLORS = {Gold:'#FFD700', Silver:'#A8A9AD', Bronze:'#CD7F32', Probation:color.red};

export default function BrokerRequestsScreen({navigation}) {
  const {userInfo}    = useContext(AuthContext);
  const {availableRequests, claimRequest, sendProposal, loadRequests, STATUS_META} = useContext(JobRequestContext);

  const agentId   = userInfo?._id || 'demo_broker';
  const agentName = userInfo?.agency_name || 'Demo Broker';

  const [activeTab, setActiveTab]          = useState('open');   // 'open' | 'my'
  const [matchingRequest, setMatching]      = useState(null);
  const [selectedCandidate, setCandidate]   = useState(null);
  const [proposedSalary, setProposedSalary] = useState('');
  const [proposedStart, setProposedStart]   = useState('');
  const [agentNote, setAgentNote]           = useState('');
  const [isLoading, setLoading]             = useState(false);
  const [modal, setModal]                   = useState({visible:false,fail:false,title:'',message:''});

  useEffect(() => { loadRequests('all'); }, []);

  const openRequests  = availableRequests.filter(r => r.status === REQUEST_STATUS.PENDING);
  const myRequests    = availableRequests.filter(r => r.agency_id === agentId);
  const displayList   = activeTab === 'open' ? openRequests : myRequests;

  const handleClaim = (req) => {
    Alert.alert('Claim Request',
      `Claim the request for "${req.job_type}" from ${req.household_name||'household'}?`,
      [{text:'Cancel', style:'cancel'},
       {text:'Claim & Match', onPress: async () => {
         await claimRequest(req.id, agentId, agentName);
         setMatching({...req, status:REQUEST_STATUS.ASSIGNED, agency_id:agentId, agency_name:agentName});
       }}]);
  };

  const handleSendProposal = async () => {
    if (!selectedCandidate || !proposedSalary) {
      setModal({visible:true,fail:true,title:'Missing Info',message:'Please select a candidate and enter proposed salary.'});
      return;
    }
    setLoading(true);
    try {
      await sendProposal(matchingRequest.id, {
        reference_code:     selectedCandidate.ref,
        experience_summary: selectedCandidate.experience,
        trust_score:        selectedCandidate.trust_score,
        trust_tier:         selectedCandidate.trust_tier,
        id_verified:        selectedCandidate.id_verified,
        health_verified:    selectedCandidate.health_verified,
        tb_tested:          selectedCandidate.tb_tested,
        languages:          selectedCandidate.languages,
        proposed_salary:    `${proposedSalary} ETB/month`,
        proposed_start_date:proposedStart || 'To be agreed',
        agent_note:         agentNote,
        // ⛔ name, phone, address NOT included
      });
      setModal({visible:true, fail:false,
        title:'Proposal Sent!',
        message:`Anonymized proposal for ${selectedCandidate.ref} sent to household. They will review and respond.`});
    } catch {
      setModal({visible:true,fail:true,title:'Error',message:'Could not send proposal.'});
    } finally { setLoading(false); }
  };

  // ── Matching view ─────────────────────────────────────────────────────────
  if (matchingRequest) {
    const matched = BROKER_CANDIDATES.filter(c => c.job_types.includes(matchingRequest.job_type));
    return (
      <View style={styles.container}>
        <TransparentNav back backLabel="requests"
          title={`Match: ${matchingRequest.job_type}`} />
        <ScrollView contentContainerStyle={styles.scroll}>
          {/* Request summary */}
          <View style={styles.summaryCard}>
            <Text style={[textStyles.text_Bold,{fontSize:scale(14),marginBottom:8}]}>
              Household Request
            </Text>
            {[['Job Type',matchingRequest.job_type],['Arrangement',matchingRequest.arrangement],
              ['Salary Range',matchingRequest.salary_range],['Experience',matchingRequest.experience_level],
              ['Region',matchingRequest.region],['Notes',matchingRequest.additional_notes||'—']
            ].map(([l,v],i) => (
              <View key={i} style={styles.detailRow}>
                <Text style={[textStyles.text_regular_gray,{fontSize:scale(12),flex:1}]}>{l}</Text>
                <Text style={[textStyles.text_Bold,{fontSize:scale(12),flex:1,textAlign:'right'}]}>{v||'—'}</Text>
              </View>
            ))}
          </View>

          <View style={styles.privacyNote}>
            <MaterialCommunityIcons name="shield-lock-outline" size={14} color="#FF9800" />
            <Text style={[textStyles.text_regular,{fontSize:scale(11),flex:1,marginLeft:6,color:color.textGray}]}>
              Only Trust Score, verification badges, and experience will be sent. Worker identity stays confidential until contract is signed.
            </Text>
          </View>

          <Text style={[textStyles.text_Bold,{fontSize:scale(14),marginBottom:8}]}>
            Select a Verified Candidate
          </Text>

          {matched.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={[textStyles.text_regular_gray,{textAlign:'center'}]}>
                No candidates match this job type yet. Add more candidates first.
              </Text>
            </View>
          ) : matched.map((c,i) => {
            const tc = TIER_COLORS[c.trust_tier];
            const isSelected = selectedCandidate?.id === c.id;
            return (
              <TouchableOpacity key={i}
                style={[styles.candidateCard, isSelected && {borderColor:color.primary, borderWidth:2}]}
                onPress={() => setCandidate(c)}>
                <View style={styles.candRow}>
                  <View style={[styles.candAvatar,{backgroundColor:tc+'20'}]}>
                    <MaterialCommunityIcons name="account-outline" size={24} color={tc}/>
                  </View>
                  <View style={{flex:1,marginLeft:10}}>
                    <Text style={[textStyles.text_Bold,{fontSize:scale(13)}]}>{c.ref}</Text>
                    <Text style={[textStyles.text_regular_gray,{fontSize:scale(11)}]}>{c.experience}</Text>
                    <Text style={[textStyles.text_regular_gray,{fontSize:scale(10)}]}>{c.languages}</Text>
                  </View>
                  <View style={{alignItems:'center'}}>
                    <TrustScoreBadge score={c.trust_score} size="sm"/>
                  </View>
                </View>
                <View style={styles.verifyBadges}>
                  {[{icon:'card-account-details-outline',label:'ID',done:c.id_verified},
                    {icon:'heart-pulse',label:'Health',done:c.health_verified},
                    {icon:'lungs',label:'TB',done:c.tb_tested}].map((b,j) => (
                    <View key={j} style={[styles.vBadge,{backgroundColor:b.done?color.light_green:'#F5F5F5'}]}>
                      <MaterialCommunityIcons name={b.icon} size={11} color={b.done?color.green:color.outline}/>
                      <Text style={[{fontSize:scale(9),marginLeft:3,fontFamily:'Kanit-Regular',
                        color:b.done?color.green:color.textGray}]}>{b.label}</Text>
                    </View>
                  ))}
                </View>
                {isSelected && (
                  <View style={styles.selectedRow}>
                    <AntDesign name="checkcircle" size={14} color={color.primary}/>
                    <Text style={[{color:color.primary,fontSize:scale(11),marginLeft:4,fontFamily:'Kanit-Regular'}]}>
                      Selected for proposal
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}

          {selectedCandidate && (
            <View style={styles.card}>
              <Text style={[textStyles.text_Bold,{fontSize:scale(14),marginBottom:12}]}>Proposal Details</Text>
              {[{label:'Proposed salary (ETB/month)',key:'salary',setter:setProposedSalary,val:proposedSalary,kb:'numeric'},
                {label:'Proposed start date',key:'start',setter:setProposedStart,val:proposedStart,kb:'default'}
              ].map((f,i) => (
                <View key={i} style={{marginBottom:10}}>
                  <Text style={[textStyles.text_regular_gray,{fontSize:scale(12),marginBottom:4,textTransform:'capitalize'}]}>
                    {f.label} {i===0?'*':''}
                  </Text>
                  <View style={styles.inputBox}>
                    <TextInput
                      style={[textStyles.text_regular,{flex:1,fontSize:scale(13)}]}
                      value={f.val} onChangeText={f.setter}
                      keyboardType={f.kb}
                      placeholder={i===0?'e.g. 3500':'DD/MM/YYYY or ASAP'}
                      placeholderTextColor={color.outline}/>
                  </View>
                </View>
              ))}
              <Text style={[textStyles.text_regular_gray,{fontSize:scale(12),marginBottom:4,textTransform:'capitalize'}]}>
                Note to household
              </Text>
              <View style={[styles.inputBox,{minHeight:70}]}>
                <TextInput style={[textStyles.text_regular,{flex:1,fontSize:scale(13),textAlignVertical:'top'}]}
                  value={agentNote} onChangeText={v => v.length<=300 && setAgentNote(v)}
                  placeholder="Why this candidate is a good match..." placeholderTextColor={color.outline} multiline/>
              </View>
              <View style={{marginTop:12}}>
                <Button theme="primary"
                  label={isLoading?'sending...':'send_proposal_to_household'}
                  onPress={handleSendProposal} disabled={isLoading}/>
              </View>
            </View>
          )}

          <View style={{marginTop:8}}>
            <Button theme="secondary" label="back_to_requests" onPress={() => setMatching(null)}/>
          </View>
          <View style={{height:30}}/>
        </ScrollView>
        <SuccessFailModal modalVisibility={modal.visible}
          setModalVisibility={v=>setModal(p=>({...p,visible:v}))}
          fail={modal.fail} title={modal.title} message={modal.message}
          handleClose={() => { setModal(p=>({...p,visible:false})); if(!modal.fail) setMatching(null); }}/>
      </View>
    );
  }

  // ── Request list view ─────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <TransparentNav back={false} title="household_requests"/>
      <View style={styles.tabBar}>
        {[{key:'open',label:`Open (${openRequests.length})`},{key:'my',label:`My Requests (${myRequests.length})`}]
          .map(t => (
          <TouchableOpacity key={t.key} style={[styles.tab, activeTab===t.key&&styles.tabActive]}
            onPress={() => setActiveTab(t.key)}>
            <Text style={[textStyles.text_regular,{fontSize:scale(13),
              color:activeTab===t.key?color.primary:color.textGray}]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        {displayList.length === 0 ? (
          <View style={styles.emptyCard}>
            <MaterialCommunityIcons name="inbox-outline" size={48} color={color.outline}/>
            <Text style={[textStyles.text_Bold,{fontSize:scale(15),marginTop:12}]}>
              {activeTab==='open'?'No open requests':'No claimed requests yet'}
            </Text>
            <Text style={[textStyles.text_regular_gray,{textAlign:'center',fontSize:scale(12),marginTop:6}]}>
              {activeTab==='open'?'New household requests will appear here.':'Claim an open request to start matching.'}
            </Text>
          </View>
        ) : displayList.map((req,i) => {
          const meta = STATUS_META[req.status];
          const isMine = req.agency_id === agentId;
          return (
            <View key={i} style={styles.reqCard}>
              <View style={styles.reqHeader}>
                <View style={[styles.reqIcon,{backgroundColor:meta.bg}]}>
                  <MaterialCommunityIcons name="home-outline" size={20} color={meta.color}/>
                </View>
                <View style={{flex:1,marginLeft:10}}>
                  <Text style={[textStyles.text_Bold,{fontSize:scale(14)}]}>{req.job_type}</Text>
                  <Text style={[textStyles.text_regular_gray,{fontSize:scale(11)}]}>
                    {req.arrangement} · {req.salary_range}
                  </Text>
                  <Text style={[textStyles.text_regular_gray,{fontSize:scale(10)}]}>
                    {req.region} · Req: {req.id}
                  </Text>
                </View>
                <View style={[styles.statusChip,{backgroundColor:meta.bg}]}>
                  <Text style={[{color:meta.color,fontSize:scale(9),fontFamily:'Kanit-Regular'}]}>
                    {meta.label}
                  </Text>
                </View>
              </View>
              {req.additional_notes ? (
                <Text style={[textStyles.text_regular_gray,{fontSize:scale(11),marginTop:4,
                  fontStyle:'italic',paddingHorizontal:4}]}>
                  "{req.additional_notes}"
                </Text>
              ) : null}
              <View style={styles.reqFooter}>
                <Text style={[textStyles.text_regular_gray,{fontSize:scale(10)}]}>
                  {new Date(req.created_at).toLocaleDateString()}
                </Text>
                {req.status === REQUEST_STATUS.PENDING && (
                  <TouchableOpacity style={styles.claimBtn} onPress={() => handleClaim(req)}>
                    <MaterialCommunityIcons name="briefcase-plus-outline" size={14} color={color.white}/>
                    <Text style={[{color:color.white,fontSize:scale(11),fontFamily:'Nunito-Bold',marginLeft:4}]}>
                      Claim & Match
                    </Text>
                  </TouchableOpacity>
                )}
                {isMine && req.status === REQUEST_STATUS.ASSIGNED && (
                  <TouchableOpacity style={[styles.claimBtn,{backgroundColor:'#9C27B0'}]}
                    onPress={() => setMatching(req)}>
                    <MaterialCommunityIcons name="account-search-outline" size={14} color={color.white}/>
                    <Text style={[{color:color.white,fontSize:scale(11),fontFamily:'Nunito-Bold',marginLeft:4}]}>
                      Select Candidate
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        })}
        <View style={{height:30}}/>
      </ScrollView>
      <SuccessFailModal modalVisibility={modal.visible}
        setModalVisibility={v=>setModal(p=>({...p,visible:v}))}
        fail={modal.fail} title={modal.title} message={modal.message}
        handleClose={()=>setModal(p=>({...p,visible:false}))}/>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex:1,backgroundColor:color.white},
  scroll:    {padding:16,paddingBottom:40,backgroundColor:'#F4F6FB'},
  tabBar:    {flexDirection:'row',backgroundColor:color.white,borderBottomWidth:1,borderColor:color.light_primary},
  tab:       {flex:1,alignItems:'center',paddingVertical:12},
  tabActive: {borderBottomWidth:3,borderBottomColor:color.primary},
  summaryCard:{backgroundColor:color.white,borderRadius:12,padding:14,marginBottom:12,elevation:2},
  detailRow:  {flexDirection:'row',justifyContent:'space-between',paddingVertical:5,borderBottomWidth:1,borderColor:'#F8F9FA'},
  privacyNote:{flexDirection:'row',alignItems:'flex-start',backgroundColor:'#FFF3E0',borderRadius:10,padding:10,marginBottom:12},
  emptyCard:  {backgroundColor:color.white,borderRadius:14,padding:40,alignItems:'center',elevation:2},
  candidateCard:{backgroundColor:color.white,borderRadius:14,padding:14,marginBottom:10,elevation:2,borderWidth:1.5,borderColor:color.outline},
  candRow:    {flexDirection:'row',alignItems:'center',marginBottom:10},
  candAvatar: {width:46,height:46,borderRadius:23,alignItems:'center',justifyContent:'center'},
  verifyBadges:{flexDirection:'row',gap:6,flexWrap:'wrap'},
  vBadge:    {flexDirection:'row',alignItems:'center',paddingHorizontal:7,paddingVertical:3,borderRadius:8},
  selectedRow:{flexDirection:'row',alignItems:'center',marginTop:8,backgroundColor:color.white_primary,borderRadius:8,padding:6},
  card:      {backgroundColor:color.white,borderRadius:14,padding:14,marginBottom:12,elevation:2},
  inputBox:  {borderWidth:1.5,borderColor:color.outline,borderRadius:10,paddingHorizontal:10,paddingVertical:8},
  reqCard:   {backgroundColor:color.white,borderRadius:14,padding:14,marginBottom:12,elevation:2},
  reqHeader: {flexDirection:'row',alignItems:'flex-start'},
  reqIcon:   {width:42,height:42,borderRadius:21,alignItems:'center',justifyContent:'center'},
  statusChip:{paddingHorizontal:8,paddingVertical:3,borderRadius:8},
  reqFooter: {flexDirection:'row',justifyContent:'space-between',alignItems:'center',
    marginTop:10,paddingTop:8,borderTopWidth:1,borderColor:color.light_primary},
  claimBtn:  {flexDirection:'row',alignItems:'center',backgroundColor:color.primary,
    borderRadius:10,paddingHorizontal:12,paddingVertical:6},
});
