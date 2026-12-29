/**
 * Broker Request Feed — See household requests, claim, match candidates, send proposal
 * Business Rule: Proposals sent to household are anonymized (no direct contact)
 */
import React, {useContext, useEffect, useState, useMemo, useCallback} from 'react';
import {View, Text, FlatList, StyleSheet, TouchableOpacity, TextInput, Alert} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import TransparentNav from '../../components/TopNavigation/TransparentNav/TransparentNav';
import TrustScoreBadge from '../../components/TrustScore/TrustScoreBadge';
import Button from '../../components/Button/Button';
import SuccessFailModal from '../../components/modal/SuccessFailModal';
import {JobRequestContext, REQUEST_STATUS} from '../../Hooks/useContext/JobRequestContext';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {getBrokerWorkers, calculateCommission, createCommissionOrder, rankWorkersForRequest} from '../../services/BrokerApiService';
import {rankCandidates} from '../../services/MatchingService';
import {getUnifiedTrustScore} from '../../utils/trustScoreCalculator';

const TIER_COLORS = {Gold:'#FFD700',Silver:'#A8A9AD',Bronze:'#CD7F32'};

export default function BrokerRequestFeed({navigation, route}) {
  const {userInfo} = useContext(AuthContext);
  const {availableRequests, claimRequest, sendProposal, loadRequests, STATUS_META,
    fetchBrokerRequests} = useContext(JobRequestContext);

  const brokerId   = String(userInfo?.party_id || userInfo?.sub || userInfo?.uid || userInfo?._id || userInfo?.agency_id || '');
  const brokerName = userInfo?.agency_name || userInfo?.agencyName || userInfo?.name || '';

  const [view, setView]             = useState('list');
  const [selected, setSelected]     = useState(null);
  const [modal, setModal]           = useState({visible:false,fail:false,title:'',message:''});
  const [activeTab, setActiveTab]   = useState(route?.params?.initialTab || 'open');
  const [myWorkers, setMyWorkers]   = useState([]);

  useEffect(() => {
    if (route?.params?.initialTab && route.params.initialTab !== activeTab) {
      setActiveTab(route.params.initialTab);
    }
  }, [route?.params?.initialTab, activeTab]);

  useEffect(() => {
    // Load requests filtered by broker's city if available
    const brokerCity = userInfo?.city || userInfo?.region || '';
    fetchBrokerRequests(brokerCity ? {location: brokerCity} : {})
      .catch(() => loadRequests(brokerId));
    // Load real workers — try matching service ranking first
    getBrokerWorkers().then(async data => {
      const list = Array.isArray(data) ? data : data?.data || [];
      setMyWorkers(list);
    }).catch(() => setMyWorkers([]));
  }, [brokerId]);

  const dataSource = availableRequests;

  // Claimed = assigned to this broker. agency_id may be string or object — normalise.
  const getAgencyIdText = useCallback((r) => {
    // Check if broker sent any proposals for this request
    if (Array.isArray(r?.proposals) && r.proposals.some(p => String(p.broker_party_id || p.agency_id || p.broker_id || '') === brokerId)) {
      return brokerId;
    }
    const agencyValue = r?.agency_id ?? r?.broker_party_id ?? r?.broker_id ?? r?.agency?.id ?? r?.agency?.party_id ?? '';
    return typeof agencyValue === 'object'
      ? String(agencyValue?._id || agencyValue?.party_id || '')
      : String(agencyValue ?? '');
  }, [brokerId]);

  const isMineReq = useCallback((r) => {
    const agencyIdText = getAgencyIdText(r);
    return brokerId !== '' && agencyIdText === brokerId;
  }, [brokerId, getAgencyIdText]);

  const openReqs = useMemo(() => dataSource.filter(r => r.status === REQUEST_STATUS.PENDING || r.status === 'pending'), [dataSource]);
  const targetedReqs = useMemo(() => openReqs.filter(r => getAgencyIdText(r) === brokerId), [openReqs, brokerId, getAgencyIdText]);
  const generalReqs = useMemo(() => openReqs.filter(r => getAgencyIdText(r) !== brokerId), [openReqs, brokerId, getAgencyIdText]);
  const orderedOpen = useMemo(() => [...targetedReqs, ...generalReqs], [targetedReqs, generalReqs]);

  const claimedReqs = useMemo(() => dataSource.filter(r =>
    isMineReq(r) && [REQUEST_STATUS.ASSIGNED, 'claimed', 'assigned_to_agency'].includes(r.status),
  ), [dataSource, isMineReq]);

  const proposalsSentReqs = useMemo(() => dataSource.filter(r =>
    isMineReq(r) && [REQUEST_STATUS.PROPOSAL_SENT, 'proposal_sent', 'proposal_received'].includes(r.status),
  ), [dataSource, isMineReq]);

  const acceptedReqs = useMemo(() => dataSource.filter(r =>
    isMineReq(r) && [REQUEST_STATUS.MATCH_ACCEPTED, 'match_accepted', 'accepted', 'ACCEPTED'].includes(r.status),
  ), [dataSource, isMineReq]);

  const activeReqs = useMemo(() => dataSource.filter(r =>
    isMineReq(r) && [REQUEST_STATUS.ACTIVE, REQUEST_STATUS.CONTRACT_PENDING, REQUEST_STATUS.COMPLETED, 'active', 'completed'].includes(r.status),
  ), [dataSource, isMineReq]);

  const TABS = [
    {key:'open',      label:`Open (${openReqs.length})`,              data: orderedOpen},
    {key:'claimed',   label:`Claimed (${claimedReqs.length})`,        data: claimedReqs},
    {key:'proposals', label:`Proposals (${proposalsSentReqs.length})`, data: proposalsSentReqs},
    {key:'accepted',  label:`Accepted (${acceptedReqs.length})`,     data: acceptedReqs},
    {key:'active',    label:`Active (${activeReqs.length})`,          data: activeReqs},
  ];
  const currentData = TABS.find(t=>t.key===activeTab)?.data || [];

  const handleClaim = (req) => {
    Alert.alert('Claim Request',
      `Claim request from "${req.household_name||'Household'}" for ${req.job_type}?`,
      [{text:'Cancel',style:'cancel'},
       {text:'Claim',onPress:async()=>{
         const result = await claimRequest(req.id, brokerId, brokerName);
         if (!result?.success) {
           setModal({visible:true, fail:true, title:'Could not claim request', message:result?.message || 'Please try again.'});
           return;
         }
         const claimedReq = {...req, status:REQUEST_STATUS.ASSIGNED, agency_id:brokerId, agency_name:brokerName};
         // Open new detail screen (Accept & Upload flow) instead of legacy assign-worker
         navigation.navigate('request-detail', {request: claimedReq});
       }}]);
  };


  const renderTabBar = useCallback(() => (
    <View style={styles.tabBar}>
      {TABS.map(t => (
        <TouchableOpacity key={t.key} style={[styles.tab, activeTab === t.key && styles.tabActive]}
          onPress={() => setActiveTab(t.key)}>
          <Text style={[textStyles.text_regular, {fontSize: scale(12),
            color: activeTab === t.key ? color.primary : color.textGray}]}>{t.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  ), [activeTab, TABS]);

  const renderEmpty = () => (
    <View style={[styles.card, {alignItems: 'center', padding: 40}]}> 
      <MaterialCommunityIcons name="inbox-outline" size={48} color={color.outline}/>
      <Text style={[textStyles.text_regular_gray, {marginTop: 12, textAlign: 'center', fontSize: scale(13)}]}>
        {activeTab === 'open'
          ? 'No open household requests in your area yet.\n\nHouseholds post requests from the web. You will see them here and can claim them to match a worker.'
          : activeTab === 'claimed'
            ? 'No requests claimed yet. Go to Open Requests and tap "Claim & Find Worker" to start matching.'
            : activeTab === 'accepted'
              ? 'No accepted proposals yet.\n\nWhen a household accepts your proposal, it appears here. You can then create the contract.'
              : 'No active placements yet.'}
      </Text>
    </View>
  );

  const renderRequestItem = useCallback(({item: req}) => {
    const meta = STATUS_META[req.status] || {
      label: req.status || 'Unknown',
      color: color.textGray,
      bg: '#F5F5F5',
      icon: 'information-outline',
    };
    const isMine = isMineReq(req);
    return (
      <View style={styles.reqCard}>
        {req.agency_id === brokerId && req.status === REQUEST_STATUS.PENDING && (
          <View style={styles.targetedBadge}>
            <MaterialCommunityIcons name="target" size={11} color="#fff"/>
            <Text style={{color:'#fff',fontSize:scale(9),fontFamily:'Nunito-Bold',marginLeft:3}}>
              {req.worker_name_hint ? 'Worker Requested' : 'Sent to you'}
            </Text>
          </View>
        )}
        <View style={styles.reqTop}>
          <View style={[styles.reqIcon,{backgroundColor:meta.bg}]}> 
            <MaterialCommunityIcons name="home-outline" size={20} color={meta.color}/>
          </View>
          <View style={{flex:1,marginLeft:10}}>
            <Text style={[textStyles.text_Bold,{fontSize:scale(14)}]}>{String(req.job_type || 'Worker Request')}</Text>
            <Text style={[textStyles.text_regular_gray,{fontSize:scale(11)}]}>
              {String(req.employment_type || req.arrangement || '—')} · {String(req.salary_range || '—')}
            </Text>
            <Text style={[textStyles.text_regular_gray,{fontSize:scale(10)}]}>
              📍 {String(req.region || '—')}{req.woreda ? ` · ${req.woreda}` : ''} · {String(req.experience_level || '—')}
            </Text>
            {/* Worker-first: show requested worker hint */}
            {req.worker_name_hint ? (
              <Text style={{fontSize:scale(10),fontFamily:'Nunito-Bold',color:'#4F46E5',marginTop:2}}>
                👤 Requested: {String(req.worker_name_hint)}{req.preferred_start_date ? `  ·  ${req.preferred_start_date}` : ''}
              </Text>
            ) : null}
            {req.schedule && (
              <Text style={[textStyles.text_regular_gray,{fontSize:scale(10)}]}>
                📅 {String(req.schedule)}
              </Text>
            )}
          </View>
          {activeTab !== 'claimed' && req.status !== REQUEST_STATUS.ASSIGNED && req.status !== 'claimed' && (
            <View style={[styles.statusChip,{backgroundColor:meta.bg}]}> 
              <Text style={[{color:meta.color,fontSize:scale(9),fontFamily:'Kanit-Regular'}]}>
                {String(meta.label || req.status || '—')}
              </Text>
            </View>
          )}
        </View>
        <View style={styles.reqFooter}>
          <Text style={[textStyles.text_regular_gray,{fontSize:scale(10)}]}>
            {req.created_at ? new Date(req.created_at).toLocaleDateString() : '—'}
            {req.household_name ? `  ·  ${req.household_name}` : null}
          </Text>
          {req.status===REQUEST_STATUS.PENDING && (
            <TouchableOpacity style={styles.claimBtn}
              onPress={()=>{setSelected(req);handleClaim(req);}}>
              <MaterialCommunityIcons name="briefcase-plus-outline" size={14} color={color.white}/>
              <Text style={[{color:color.white,fontSize:scale(11),fontFamily:'Nunito-Bold',marginLeft:4}]}>Claim & Find Worker</Text>
            </TouchableOpacity>
          )}
          {/* Targeted request — skip claim step, go straight to accept & upload */}
          {req.status===REQUEST_STATUS.PENDING && req.agency_id===brokerId && (
            <TouchableOpacity style={[styles.claimBtn,{backgroundColor:'#16A34A',marginTop:4}]}
              onPress={()=>navigation.navigate('request-detail', {request: req})}>
              <MaterialCommunityIcons name="file-upload-outline" size={14} color={color.white}/>
              <Text style={[{color:color.white,fontSize:scale(11),fontFamily:'Nunito-Bold',marginLeft:4}]}>View & Accept Request</Text>
            </TouchableOpacity>
          )}
          {isMine && req.status===REQUEST_STATUS.ASSIGNED && (
            <TouchableOpacity style={[styles.claimBtn,{backgroundColor:'#16A34A'}]}
              onPress={()=>navigation.navigate('request-detail', {request: req})}>
              <MaterialCommunityIcons name="file-upload-outline" size={14} color={color.white}/>
              <Text style={[{color:color.white,fontSize:scale(11),fontFamily:'Nunito-Bold',marginLeft:4}]}>Accept & Upload Contract</Text>
            </TouchableOpacity>
          )}
          {isMine && [REQUEST_STATUS.PROPOSAL_SENT, REQUEST_STATUS.MATCH_ACCEPTED].includes(req.status) && (
            <View style={{flexDirection:'column', width:'100%', gap:6}}>
              {req.status === REQUEST_STATUS.MATCH_ACCEPTED && (
                <View style={{backgroundColor:'#E8F5E9', padding:10, borderRadius:8, marginBottom:6, borderWidth:1, borderColor:'#A5D6A7'}}>
                  <Text style={{fontSize:scale(12), color:'#2E7D32', fontFamily:'Nunito-Bold'}}>
                    🎉 Accepted by Household
                  </Text>
                  {req.household_response_note ? (
                    <Text style={{fontSize:scale(11), color:'#1B5E20', fontFamily:'Kanit-Regular', marginTop:4, fontStyle:'italic'}}>
                      {`"${req.household_response_note}"`}
                    </Text>
                  ) : (
                    <Text style={{fontSize:scale(11), color:'#1B5E20', fontFamily:'Kanit-Regular', marginTop:4}}>
                      Household accepted candidate & requested interview scheduling.
                    </Text>
                  )}
                  {(() => {
                    const allP = Array.isArray(req.proposals) ? req.proposals : (req.proposal ? [req.proposal] : []);
                    if (allP.length === 0) return (
                      <Text style={{fontSize:scale(11), color:'#2E7D32', fontFamily:'Kanit-Regular', marginTop:4}}>
                        Check your worker roster for assigned candidate.
                      </Text>
                    );
                    return allP.map((p, pi) => (
                      <View key={pi} style={{flexDirection:'row', alignItems:'flex-start', gap:6, marginTop:6, backgroundColor:'#FFFFFF', borderRadius:8, padding:8, borderWidth:1, borderColor:'#C8E6C9'}}>
                        <MaterialCommunityIcons name="account-check" size={16} color="#2E7D32"/>
                        <View style={{flex:1}}>
                          <Text style={{fontSize:scale(12), color:'#1B5E20', fontFamily:'Nunito-Bold'}}>{p.worker_name || p.reference_code || `Worker ${pi+1}`}{p.worker_age ? `  ·  Age ${p.worker_age}` : ''}</Text>
                          {p.experience_summary ? <Text style={{fontSize:scale(10), color:'#2E7D32', fontFamily:'Kanit-Regular', marginTop:2}}>{p.experience_summary}</Text> : null}
                          {Array.isArray(p.work_history) && p.work_history.length > 0 && (
                            <View style={{marginTop:4}}>
                              {p.work_history.map((wh, wi) => (
                                <Text key={wi} style={{fontSize:scale(9), color:'#1B5E20', fontFamily:'Kanit-Regular'}}>
                                  🏠 {wh.employer}{wh.position ? ` · ${wh.position}` : ''}{wh.years ? ` (${wh.years}yr)` : ''}
                                </Text>
                              ))}
                            </View>
                          )}
                          {p.proposed_salary ? <Text style={{fontSize:scale(10), color:'#16A34A', fontFamily:'Nunito-Bold', marginTop:2}}>Agreed Salary: {p.proposed_salary}</Text> : null}
                          <View style={{flexDirection:'row', gap:8, marginTop:4}}>
                            <Text style={{fontSize:scale(9), color: p.id_verified ? '#2E7D32' : '#9CA3AF', fontFamily:'Kanit-Regular'}}>{p.id_verified ? '✓ ID Verified' : '✗ ID'}</Text>
                            <Text style={{fontSize:scale(9), color: p.health_verified ? '#2E7D32' : '#9CA3AF', fontFamily:'Kanit-Regular'}}>{p.health_verified ? '✓ Health Cleared' : '✗ Health'}</Text>
                            <Text style={{fontSize:scale(9), color:'#15803D', fontFamily:'Kanit-Regular'}}>Trust Score: {p.trust_score ?? 0}</Text>
                          </View>
                        </View>
                      </View>
                    ));
                  })()}
                </View>
              )}
              {req.status === REQUEST_STATUS.PROPOSAL_SENT && (
                <View style={{backgroundColor:'#E3F2FD', padding:8, borderRadius:6, marginBottom:4, borderWidth:1, borderColor:'#90CAF9'}}>
                  <Text style={{fontSize:scale(11), color:'#1565C0', fontFamily:'Nunito-Bold'}}>⌛ Awaiting Household Review</Text>
                  <Text style={{fontSize:scale(10), color:'#1E88E5', fontFamily:'Kanit-Regular', marginTop:2}}>
                    Proposal is under review by household. Once accepted, it moves to the Accepted tab.
                  </Text>
                </View>
              )}
              {req.household_rejection_reason ? (
                <View style={{backgroundColor:'#FFEBEE', padding:8, borderRadius:6, marginBottom:4, borderWidth:1, borderColor:'#FFCDD2'}}>
                  <Text style={{fontSize:scale(11), color:'#C62828', fontFamily:'Nunito-Bold'}}>⚠️ Household Feedback / Declined</Text>
                  <Text style={{fontSize:scale(10), color:'#D32F2F', fontFamily:'Kanit-Regular', marginTop:2}}>
                    {`"${req.household_rejection_reason}"`}
                  </Text>
                </View>
              ) : null}
              {(() => {
                const allProposals = Array.isArray(req.proposals) && req.proposals.length > 0
                  ? req.proposals
                  : (req.proposal ? [req.proposal] : []);
                if (allProposals.length === 0) return null;
                return (
                  <View style={{marginBottom: 6}}>
                    <View style={{flexDirection:'row', alignItems:'center', gap:5, marginBottom:6}}>
                      <MaterialCommunityIcons name="send-check-outline" size={13} color="#3730A3"/>
                      <Text style={{fontFamily:'Nunito-Bold', fontSize:scale(11), color:'#3730A3'}}>{allProposals.length} worker{allProposals.length > 1 ? 's' : ''} proposed to household</Text>
                    </View>
                    {allProposals.map((p, pidx) => (
                      <View key={pidx} style={{backgroundColor:'#F8F7FF', borderRadius:10, padding:10, marginBottom:6, borderWidth:1, borderColor:'#C7D2FE'}}>
                        <View style={{flexDirection:'row', alignItems:'center', gap:8, marginBottom:8}}>
                          <View style={{width:32, height:32, borderRadius:16, backgroundColor:'#EEF2FF', alignItems:'center', justifyContent:'center'}}>
                            <MaterialCommunityIcons name="account" size={18} color="#3730A3"/>
                          </View>
                          <View style={{flex:1}}>
                            <Text style={{fontFamily:'Nunito-Bold', fontSize:scale(12), color:'#111827'}}>{p.worker_name || `Candidate ${pidx + 1}`}{p.worker_age ? `  ·  Age ${p.worker_age}` : ''}</Text>
                            <Text style={{fontFamily:'Kanit-Regular', fontSize:scale(10), color:'#6B7280'}}>{p.experience_summary || '—'}</Text>
                            {Array.isArray(p.work_history) && p.work_history.length > 0 && p.work_history.map((wh, wi) => (
                              <Text key={wi} style={{fontFamily:'Kanit-Regular', fontSize:scale(10), color:'#374151'}}>
                                🏠 {wh.employer}{wh.position ? ` · ${wh.position}` : ''}{wh.years ? ` (${wh.years}yr)` : ''}
                              </Text>
                            ))}
                          </View>
                          <View style={{backgroundColor: p.trust_score >= 70 ? '#E8F5E9' : p.trust_score >= 55 ? '#FFEDD5' : '#FEE2E2', borderRadius:8, paddingHorizontal:8, paddingVertical:4, alignItems:'center'}}>
                            <Text style={{fontFamily:'Nunito-Bold', fontSize:scale(13), color: p.trust_score >= 70 ? '#2E7D32' : p.trust_score >= 55 ? '#B45309' : '#DC2626'}}>{p.trust_score ?? 0}</Text>
                            <Text style={{fontFamily:'Kanit-Regular', fontSize:scale(8), color: p.trust_score >= 70 ? '#2E7D32' : p.trust_score >= 55 ? '#B45309' : '#DC2626', textTransform:'capitalize'}}>{p.trust_tier || 'probation'}</Text>
                          </View>
                        </View>
                        {[
                          ['Languages',       Array.isArray(p.languages) ? p.languages.join(', ') : p.languages],
                          ['Location',        p.worker_location],
                          ['Proposed salary', p.proposed_salary],
                          ['ID verified',     p.id_verified != null ? (p.id_verified ? '✓ Yes' : '✗ No') : null],
                          ['Health verified', p.health_verified != null ? (p.health_verified ? '✓ Yes' : '✗ No') : null],
                          ['Start date',      p.proposed_start_date],
                          ['Note',            p.agent_note],
                        ].filter(([,v]) => v != null && v !== '').map(([l,v], idx) => (
                          <View key={idx} style={{flexDirection:'row', justifyContent:'space-between', paddingVertical:3, borderBottomWidth:1, borderColor:'#E0E7FF'}}>
                            <Text style={{fontFamily:'Kanit-Regular', fontSize:scale(10), color:'#6B7280', flex:1}}>{l}</Text>
                            <Text style={{fontFamily:'Nunito-Bold', fontSize:scale(10), color:'#111827', flex:2, textAlign:'right'}}>{String(v)}</Text>
                          </View>
                        ))}
                        {p.sent_at && (
                          <Text style={{fontFamily:'Kanit-Regular', fontSize:scale(9), color:color.textGray, marginTop:5}}>Sent: {new Date(p.sent_at).toLocaleString()}</Text>
                        )}
                      </View>
                    ))}
                    <View style={{flexDirection:'row', alignItems:'center', gap:4, backgroundColor:'#F3E5F5', borderRadius:6, padding:6}}>
                      <MaterialCommunityIcons name="shield-lock-outline" size={11} color="#9C27B0"/>
                      <Text style={{fontFamily:'Kanit-Regular', fontSize:scale(9), color:'#9C27B0', flex:1}}>Worker contact details hidden until household accepts and contract is signed</Text>
                    </View>
                  </View>
                );
              })()}
              <View style={{flexDirection:'row', justifyContent:'space-between', alignItems:'center'}}>
                <View style={[styles.claimBtn,{backgroundColor:color.light_green,paddingHorizontal:10}]}> 
                  <MaterialCommunityIcons name="check-circle-outline" size={14} color={color.green}/>
                  <Text style={[{color:color.green,fontSize:scale(10),fontFamily:'Nunito-Bold',marginLeft:4}]}>{req.status === REQUEST_STATUS.MATCH_ACCEPTED ? 'Match Accepted' : 'Proposal Sent'}</Text>
                </View>
                {req.status === REQUEST_STATUS.MATCH_ACCEPTED && (
                  <TouchableOpacity style={[styles.claimBtn,{backgroundColor:'#673AB7'}]} onPress={() => {
                    const firstProp = (Array.isArray(req.proposals) && req.proposals[0]) ? req.proposals[0] : (req.proposal || {});
                    // worker_id = candidate_party_id = reference_code = worker_party_id (all same value — worker's party_id)
                    const workerId = firstProp.worker_id ||
                                     firstProp.worker_party_id ||
                                     firstProp.candidate_party_id ||
                                     firstProp.reference_code ||
                                     req.worker_party_id ||
                                     req.candidate_party_id || '';
                    const workerName = firstProp.worker_name ||
                                       firstProp.name ||
                                       firstProp.full_name ||
                                       req.worker_name ||
                                       req.candidate_name || '';
                    navigation.navigate('create-contract', {
                      workerId,
                      workerName,
                      householdId: req.household_id || '',
                      householdName: req.household_name || 'Household Head',
                      jobType: req.job_type || 'Full-Time Live-In',
                      salary: firstProp.proposed_salary_amount || firstProp.proposed_salary || req.salary_budget || '',
                      requestId: req.id,
                    });
                  }}>
                    <MaterialCommunityIcons name="file-document-edit-outline" size={14} color="#fff"/>
                    <Text style={[{color:'#fff',fontSize:scale(10),fontFamily:'Nunito-Bold',marginLeft:4}]}>Create Contract</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}
          {isMine && req.status===REQUEST_STATUS.ACTIVE && (
            <View style={[styles.claimBtn,{backgroundColor:color.light_green,paddingHorizontal:10}]}> 
              <MaterialCommunityIcons name="check-decagram-outline" size={14} color={color.green}/>
              <Text style={[{color:color.green,fontSize:scale(10),fontFamily:'Nunito-Bold',marginLeft:4}]}>Placement active</Text>
            </View>
          )}
        </View>
      </View>
    );
  }, [activeTab, brokerId, isMineReq, navigation, STATUS_META, handleClaim]);

  // ── Request list ────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <TransparentNav back title="Household Requests"/>
      <FlatList
        data={currentData}
        extraData={activeTab}
        keyExtractor={(req, idx) => String(req.id || req._id || req.request_id || idx)}
        renderItem={renderRequestItem}
        ListHeaderComponent={renderTabBar}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={<View style={{height:30}} />}
        contentContainerStyle={[styles.scroll, currentData.length === 0 && {flex:1}]}
        initialNumToRender={8}
        maxToRenderPerBatch={10}
        windowSize={5}
        removeClippedSubviews={false}
      />
      <SuccessFailModal
        modalVisibility={modal.visible} setModalVisibility={v=>setModal(p=>({...p,visible:v}))}
        fail={modal.fail} title={modal.title} message={modal.message}
        handleClose={()=>setModal(p=>({...p,visible:false}))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container:  {flex:1,backgroundColor:color.white},
  scroll:     {padding:16,paddingBottom:40,backgroundColor:'#F4F6FB'},
  tabBar:     {flexDirection:'row',backgroundColor:'#EEF2FF',borderRadius:14,padding:4,marginBottom:16,
    borderWidth:1,borderColor:'#D7E1FF',elevation:1},
  tab:        {flex:1,alignItems:'center',justifyContent:'center',paddingVertical:10,borderRadius:10,
    minHeight:40},
  tabActive:  {backgroundColor:'#DCE7FF',borderWidth:1,borderColor:'#B6C8FF'},
  card:       {backgroundColor:color.white,borderRadius:14,padding:14,marginBottom:12,elevation:2},
  detailRow:  {flexDirection:'row',justifyContent:'space-between',paddingVertical:5,
    borderBottomWidth:1,borderColor:'#F8F9FA'},
  privacyNote:{flexDirection:'row',alignItems:'flex-start',backgroundColor:'#FFF3E0',
    borderRadius:10,padding:10,marginBottom:14},
  reqCard:    {backgroundColor:color.white,borderRadius:14,padding:14,marginBottom:12,elevation:2,
    borderWidth:1,borderColor:'#E6ECF5'},
  targetedBadge: {
    position:'absolute', top:-8, right:12, zIndex:2,
    flexDirection:'row', alignItems:'center',
    backgroundColor:'#1D4ED8', borderRadius:999,
    paddingHorizontal:8, paddingVertical:3,
    shadowColor:'#1D4ED8', shadowOpacity:0.25, shadowRadius:4, shadowOffset:{width:0,height:2},
  },
  targetedCount: {
    position:'absolute', top:-6, right:-6,
    width:16, height:16, borderRadius:8,
    backgroundColor:color.primary,
    alignItems:'center', justifyContent:'center',
  },
  reqTop:     {flexDirection:'row',alignItems:'flex-start'},
  reqIcon:    {width:42,height:42,borderRadius:21,alignItems:'center',justifyContent:'center'},
  statusChip: {paddingHorizontal:9,paddingVertical:4,borderRadius:8,borderWidth:1,borderColor:'#D7E1FF'},
  reqFooter:  {flexDirection:'column',alignItems:'stretch',gap:10,
    marginTop:10,paddingTop:8,borderTopWidth:1,borderColor:color.light_primary},
  claimBtn:   {flexDirection:'row',alignItems:'center',justifyContent:'center',backgroundColor:color.primary,
    borderRadius:10,paddingHorizontal:12,paddingVertical:8},
  candCard:   {backgroundColor:color.white,borderRadius:14,padding:14,marginBottom:10,
    elevation:2,borderWidth:1.5,borderColor:color.outline},
  candTop:    {flexDirection:'row',alignItems:'center',marginBottom:10},
  matchBreakdown: {
    backgroundColor: '#F8FAFF',
    borderColor: '#D7E9FF',
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    marginTop: 10,
  },
  matchBreakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  matchBreakdownLabel: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(10),
    color: '#6B7280',
    flex: 1,
  },
  matchBreakdownValue: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(10),
    color: '#111827',
    flex: 1.3,
    textAlign: 'right',
  },
  candAvatar: {width:48,height:48,borderRadius:24,alignItems:'center',justifyContent:'center'},
  verBadges:  {flexDirection:'row',gap:6,flexWrap:'wrap'},
  vChip:      {flexDirection:'row',alignItems:'center',paddingHorizontal:7,paddingVertical:3,borderRadius:8},
  selectedRow:{flexDirection:'row',alignItems:'center',backgroundColor:color.white_primary,
    borderRadius:8,padding:6,marginTop:8},
  addBtn:     {flexDirection:'row',alignItems:'center',borderWidth:1,borderColor:color.primary,
    borderRadius:10,paddingHorizontal:14,paddingVertical:8,marginTop:12},
  inputBox:   {borderWidth:1.5,borderColor:color.outline,borderRadius:10,
    paddingHorizontal:10,paddingVertical:8,marginBottom:4},
});
