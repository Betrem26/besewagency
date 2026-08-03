/**
 * Broker Request Feed — See household requests, claim, match candidates, send proposal
 * Business Rule: Proposals sent to household are anonymized (no direct contact)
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
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {getBrokerWorkers, calculateCommission, createCommissionOrder, rankWorkersForRequest} from '../../services/BrokerApiService';
import {rankCandidates} from '../../services/MatchingService';
import {getUnifiedTrustScore} from '../../utils/trustScoreCalculator';

const TIER_COLORS = {Gold:'#FFD700',Silver:'#A8A9AD',Bronze:'#CD7F32'};

export default function BrokerRequestFeed({navigation, route}) {
  const {userInfo} = useContext(AuthContext);
  const {availableRequests, claimRequest, sendProposal, loadRequests, STATUS_META,
    fetchBrokerRequests} = useContext(JobRequestContext);

  const brokerId   = userInfo?.party_id || userInfo?.sub || userInfo?.uid || userInfo?._id || userInfo?.agency_id || '';
  const brokerName = userInfo?.agency_name || userInfo?.agencyName || userInfo?.name || '';

  const [view, setView]             = useState('list');
  const [selected, setSelected]     = useState(null);
  const [candidate, setCandidate]   = useState(null);
  const [proposedSalary, setSalary] = useState('');
  const [note, setNote]             = useState('');
  const [isLoading, setLoading]     = useState(false);
  const [modal, setModal]           = useState({visible:false,fail:false,title:'',message:''});
  const [activeTab, setActiveTab]   = useState(route?.params?.initialTab || 'open');  const [myWorkers, setMyWorkers]   = useState([]);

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

  const openReqs    = dataSource.filter(r => r.status === REQUEST_STATUS.PENDING);
  // Targeted requests = household specifically chose this broker
  const targetedReqs = openReqs.filter(r => r.agency_id === brokerId);
  const generalReqs  = openReqs.filter(r => !r.agency_id || r.agency_id !== brokerId);
  const orderedOpen  = [...targetedReqs, ...generalReqs];

  // Claimed = assigned to this broker. agency_id may be string or object — normalise.
  const isMineReq = (r) => String(r.agency_id ?? '') === String(brokerId) && brokerId !== '';
  const claimedReqs = dataSource.filter(r =>
    isMineReq(r) &&
    [REQUEST_STATUS.ASSIGNED, 'claimed', 'assigned_to_agency'].includes(r.status),
  );
  const proposalsSentReqs = dataSource.filter(r =>
    isMineReq(r) && r.status === REQUEST_STATUS.PROPOSAL_SENT,
  );
  const acceptedReqs = dataSource.filter(r =>
    isMineReq(r) && r.status === REQUEST_STATUS.MATCH_ACCEPTED,
  );
  const activeReqs = dataSource.filter(r =>
    isMineReq(r) && [REQUEST_STATUS.ACTIVE, REQUEST_STATUS.CONTRACT_PENDING, REQUEST_STATUS.COMPLETED].includes(r.status),
  );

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
         setSelected({...req,status:REQUEST_STATUS.ASSIGNED,agency_id:brokerId,agency_name:brokerName});
         setView('match');
       }}]);
  };

  const handleSendProposal = async () => {
    if (!candidate || !proposedSalary) {
      setModal({visible:true,fail:true,title:'Missing Info',message:'Please select a domestic worker and enter proposed salary.'});
      return;
    }
    setLoading(true);
    try {
      const workerPartyId   = candidate.party_id || candidate._id || candidate.id || '';
      const brokerCompanyId = userInfo?.company_id || userInfo?.companyId || userInfo?.party_id || brokerId;
      const householdId     = selected.household_id || selected.household_party_id || '';
      const householdCompId = selected.household_company_id || householdId;
      const salary          = Number(proposedSalary) || 0;
      const commission      = Math.round(salary * 0.10);

      // Build full assignment DTO — all required fields
      const assignmentDto = {
        worker_party_id:          workerPartyId,
        household_party_id:       householdId,
        // company IDs: use party_id as fallback (valid non-empty string)
        household_company_id:     householdCompId || householdId,
        broker_party_id:          brokerId,
        broker_company_id:        brokerCompanyId,
        services:                 candidate.offered_services || selected.required_services || [],
        employment_type:          selected.employment_type || candidate.employment_type || 'full-time',
        salary,
        salary_currency:          'ETB',
        schedule:                 selected.schedule || '',
        start_date:               new Date().toISOString(),
        broker_commission_amount: commission,
        accommodation_provided:   selected.accommodation_provided || false,
        meals_provided:           selected.meals_provided || false,
        worker_request_id:        selected.id,
      };

      // Party Service owns the anonymized household proposal workflow.
      // Use actual worker verification data from their profile.
      const proposalResult = await sendProposal(selected.id, {
        ...assignmentDto,
        // Anonymized fields — household sees these only
        reference_code:         workerPartyId,
        experience_summary:     `${candidate.experience_years || 0} years experience · ${(candidate.offered_services || []).join(', ')}`,
        trust_score:            candidate.trust_score  || 0,
        trust_tier:             candidate.trust_tier   || 'probation',
        id_verified:            candidate.id_verified  || false,
        health_verified:        candidate.health_verified || false,
        tb_tested:              candidate.health_verified || false,
        background_checked:     candidate.background_checked || false,
        languages:              Array.isArray(candidate.languages)
                                  ? candidate.languages
                                  : typeof candidate.languages === 'string'
                                    ? candidate.languages.split(/[,|/]/).map(s => s.trim()).filter(Boolean)
                                    : ['Amharic'],
        proposed_salary:        `${salary.toLocaleString()} ETB/month`,
        proposed_salary_amount: salary,
        proposed_start_date:    'Within 7 days',
        agent_note:             note,
        candidate_party_id:     workerPartyId,
        // Pass IDs so sendProposal's best-effort server call works
        worker_party_id:        workerPartyId,
        household_party_id:     householdId,
        broker_party_id:        brokerId,
        broker_company_id:      brokerCompanyId,
        household_company_id:   householdCompId || householdId,
      });
      if (!proposalResult?.success) {
        throw new Error(proposalResult?.message || 'The proposal was not sent.');
      }

      // Auto-create commission order so it appears in Commissions screen.
      // This is a best-effort call — failure should NOT block the proposal success.
      try {
        // First calculate the commission amount from the commission-service
        const calcResult = await calculateCommission({
          salary_amount:   salary,
          currency:        'ETB',
          commission_rate: 0.10,
          placement_type:  'domestic_worker',
        }).catch(() => null);

        const commissionAmount = calcResult?.commission_amount
          ?? calcResult?.amount
          ?? commission; // fallback to local calculation

        await createCommissionOrder({
          amount:          commissionAmount,
          currency:        'ETB',
          description:     `Broker commission — ${candidate.party_id || 'Worker'} → ${selected.household_name || 'Household'}`,
          order_type:      'commission',
          worker_party_id: workerPartyId,
          broker_party_id: brokerId,
          request_id:      selected.id,
          status:          'pending', // pending until household pays
          customer_info: {
            name:  selected.household_name || 'Household',
            phone: selected.household_phone || '',
          },
          payment_details: {payment_method: 'telebirr'},
        });
      } catch (_) {
        // Commission order creation failed — not critical, broker can still collect later
      }

      setModal({visible:true,fail:false,
        title:'Proposal Sent!',
        message:`Worker matched to household. Your commission: ${commission.toLocaleString()} ETB (10% first month).`});
    } catch (e) {
      setModal({visible:true,fail:true,title:'Error',message:e?.message || 'Could not send proposal. Check your connection.'});
    } finally { setLoading(false); }
  };

  if (view==='match' && selected) {
    // Normalize job_type → service key mapping
    const JOB_TO_SERVICE = {
      'driver': 'driving', 'driving': 'driving',
      'cook': 'cooking', 'cooking': 'cooking',
      'housemaid': 'cleaning', 'cleaner': 'cleaning', 'cleaning': 'cleaning',
      'nanny': 'childcare', 'childcare': 'childcare',
      'elderly care': 'eldercare', 'eldercare': 'eldercare',
      'gardener': 'gardening', 'gardening': 'gardening',
      'security guard': 'security', 'security': 'security',
      'laundry': 'laundry',
    };

    const reqJobNorm = (selected.job_type || '').toLowerCase().trim();
    const mappedReqJob = JOB_TO_SERVICE[reqJobNorm] || reqJobNorm;
    const reqServicesNorm = (selected.required_services || [reqJobNorm])
      .map(s => JOB_TO_SERVICE[s.toLowerCase()] || s.toLowerCase());

    const workerMatchScore = (w) => {
      const wServNorm = (w.offered_services || []).map(s => s.toLowerCase());
      // Direct service match
      const hits = reqServicesNorm.filter(sv => wServNorm.includes(sv)).length;
      // job_type → service key match
      const jobHit = wServNorm.includes(mappedReqJob) ? 1 : 0;
      return Math.max(hits, jobHit);
    };

    // Sort: service match is MANDATORY gate — workers with 0 service match go to bottom
    // Within matched group: employment type → location → schedule → trust score
    // Rank candidates using algorithmic Matching Service (0-100% score)
    const displayWorkers = rankCandidates(myWorkers, selected);

    return (
      <View style={{flex:1,backgroundColor:color.white}}>
        <TransparentNav back backLabel="requests" title="Select Domestic Worker" onBack={()=>setView('list')}/>
        <ScrollView contentContainerStyle={styles.scroll}>
          {/* Request summary — full detail from household */}
          <View style={[styles.card,{borderLeftWidth:4,borderLeftColor:color.primary}]}>
            <Text style={[textStyles.text_Bold,{fontSize:scale(14),marginBottom:8}]}>Household Request Details</Text>
            {[
              ['Job Type',         selected.job_type],
              ['Arrangement',      selected.arrangement || selected.employment_type],
              ['Salary Budget',    selected.salary_range || (selected.salary_budget ? `${selected.salary_budget} ${selected.salary_currency||'ETB'}/mo` : null)],
              ['Region',           selected.region],
              ['Woreda / Area',    selected.woreda || selected.location_summary],
              ['Working Days',     selected.schedule],
              ['Experience',       selected.experience_level],
              ['Language',         selected.preferred_language],
              ['Accommodation',    selected.accommodation_provided ? 'Provided' : null],
              ['Meals',            selected.meals_provided ? 'Provided' : null],
            ].filter(([,v]) => v).map(([l,v],i)=>(
              <View key={i} style={styles.detailRow}>
                <Text style={[textStyles.text_regular_gray,{fontSize:scale(11),flex:1}]}>{l}</Text>
                <Text style={[textStyles.text_Bold,{fontSize:scale(11),flex:2,textAlign:'right'}]}>{v}</Text>
              </View>
            ))}
            {/* Special instructions from household */}
            {selected.notes && (
              <View style={{marginTop:8,backgroundColor:color.light_primary,borderRadius:8,padding:8}}>
                <Text style={[textStyles.text_regular_gray,{fontSize:scale(10),marginBottom:2}]}>Special instructions:</Text>
                <Text style={[textStyles.text_regular,{fontSize:scale(11),color:color.textBlack}]}>{selected.notes}</Text>
              </View>
            )}
          </View>

          <View style={styles.privacyNote}>
            <MaterialCommunityIcons name="shield-lock-outline" size={14} color="#FF9800"/>
            <Text style={[textStyles.text_regular,{fontSize:scale(11),flex:1,marginLeft:6,color:color.textGray}]}>
              Only Trust Score, verification status, and experience are sent. Worker name and contact remain hidden.
            </Text>
          </View>

          <Text style={[textStyles.text_Bold,{fontSize:scale(14),marginBottom:10}]}>
            Ranked Candidate Matches ({displayWorkers.length})
          </Text>
          {myWorkers.length===0 && (
            <View style={[styles.card,{alignItems:'center',padding:30}]}>
              <MaterialCommunityIcons name="account-search-outline" size={40} color={color.outline}/>
              <Text style={[textStyles.text_regular_gray,{textAlign:'center',marginTop:8}]}>
                No verified workers found in your roster.
              </Text>
              <TouchableOpacity style={styles.addBtn} onPress={()=>navigation.navigate('register-domestic-worker')}>
                <AntDesign name="pluscircleo" size={16} color={color.primary}/>
                <Text style={[textStyles.text_regular,{color:color.primary,marginLeft:6,fontSize:scale(13)}]}>
                  Register a Domestic Worker
                </Text>
              </TouchableOpacity>
            </View>
          )}
          {displayWorkers.map((w,i)=>{
            const matchScore = w.matchScore || 0;
            const details = w.matchDetails || {};
            const isTopMatch = details.isTopMatch;
            const computedScore = getUnifiedTrustScore(w);
            const tier = (w.trust_tier||'probation');
            const tierLabel = tier.charAt(0).toUpperCase()+tier.slice(1);
            const tc = TIER_COLORS[tierLabel]||color.outline;
            const wId = w.party_id || w._id || w.id || `worker_${i}`;
            const candId = candidate ? (candidate.party_id || candidate._id || candidate.id) : null;
            const isSelected = !!candId && candId === wId;
            const badgeBg = isTopMatch ? '#E8F5E9' : matchScore >= 60 ? '#FFF3E0' : '#F5F5F5';
            const badgeColor = isTopMatch ? '#2E7D32' : matchScore >= 60 ? '#E65100' : color.textGray;

            return (
              <TouchableOpacity key={wId}
                style={[styles.candCard, isSelected&&{borderColor:color.primary,borderWidth:2}]}
                onPress={()=>{
                  setCandidate(w);
                  const sal = w.salary_expectation || w.expected_salary || w.salary || selected?.offered_salary || selected?.salary_budget || '';
                  if (sal) setSalary(String(sal));
                }}>
                {/* Match Score Badge */}
                <View style={{flexDirection:'row', alignItems:'center', justifyContent:'space-between', marginBottom:6}}>
                  <View style={{flexDirection:'row', alignItems:'center', backgroundColor:badgeBg, paddingHorizontal:8, paddingVertical:4, borderRadius:6}}>
                    <AntDesign name={isTopMatch ? "star" : "checkcircleo"} size={12} color={badgeColor} />
                    <Text style={{fontSize:scale(11), color:badgeColor, fontFamily:'Nunito-Bold', marginLeft:4}}>
                      {matchScore}% Match {isTopMatch ? '★ Recommended Match' : ''}
                    </Text>
                  </View>
                </View>

                <View style={styles.candTop}>
                  <View style={[styles.candAvatar,{backgroundColor:tc+'20'}]}>
                    <MaterialCommunityIcons name="account-outline" size={26} color={tc}/>
                  </View>
                  <View style={{flex:1,marginLeft:10}}>
                    <Text style={[textStyles.text_Bold,{fontSize:scale(14)}]}>
                      {w.full_name || w.name || w.party_id || 'Worker'}
                    </Text>
                    <Text style={[textStyles.text_regular_gray,{fontSize:scale(11)}]}>
                      {w.experience_years || 0} yrs · {(w.offered_services||[]).join(', ')||'—'}
                    </Text>
                    <Text style={[textStyles.text_regular_gray,{fontSize:scale(10)}]}>
                      {Array.isArray(w.languages) ? w.languages.join(', ') : (w.languages||'Amharic')}
                    </Text>
                  </View>
                  <TrustScoreBadge score={computedScore} size="sm"/>
                </View>

                {/* Match Reasons Pills */}
                {details.badges && details.badges.length > 0 && (
                  <View style={{flexDirection:'row', flexWrap:'wrap', gap:4, marginTop:6, marginBottom:4}}>
                    {details.badges.map((b, idx) => (
                      <View key={idx} style={{backgroundColor:color.light_primary, paddingHorizontal:6, paddingVertical:2, borderRadius:4}}>
                        <Text style={{fontSize:scale(9), color:color.primary, fontFamily:'Kanit-Regular'}}>
                          ✓ {b}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}

                <View style={styles.verBadges}>
                  {[{icon:'card-account-details-outline',label:'ID',done:w.id_verified || w.national_id_verified},
                    {icon:'heart-pulse',label:'Health',done:w.health_verified || w.medical_cert_valid},
                    {icon:'shield-check-outline',label:'Background',done:w.background_checked || w.criminal_record_clean}].map((b,j)=>(
                    <View key={j} style={[styles.vChip,{backgroundColor:b.done?color.light_green:'#F5F5F5'}]}>
                      <MaterialCommunityIcons name={b.icon} size={11} color={b.done?color.green:color.outline}/>
                      <Text style={[{fontSize:scale(9),marginLeft:2,fontFamily:'Kanit-Regular',
                        color:b.done?color.green:color.textGray}]}>{b.label}</Text>
                    </View>
                  ))}
                </View>
                {isSelected&&(
                  <View style={styles.selectedRow}>
                    <AntDesign name="checkcircle" size={14} color={color.primary}/>
                    <Text style={[textStyles.text_regular,{color:color.primary,marginLeft:6,fontSize:scale(12)}]}>
                      Selected for proposal
                    </Text>
                  </View>
                )}

                {/* Inline Proposal Details for Selected Candidate */}
                {isSelected && (
                  <View style={[styles.card, {marginTop: 12, borderColor: color.primary, borderWidth: 1.5, backgroundColor: '#FAFAFA'}]}>
                    <Text style={[textStyles.text_Bold,{fontSize:scale(14),marginBottom:10,color:color.primary}]}>
                      Proposal Details
                    </Text>

                    {/* Salary benchmarks */}
                    <View style={{backgroundColor:'#F0FDF4',borderRadius:8,padding:8,marginBottom:10}}>
                      <Text style={{fontSize:scale(10),color:color.green,fontFamily:'Nunito-Bold',marginBottom:3}}>
                        Average salaries in Addis Ababa:
                      </Text>
                      <Text style={{fontSize:scale(10),color:color.textGray,fontFamily:'Kanit-Regular',lineHeight:15}}>
                        Housemaid 2,500–4,000 · Nanny 3,000–4,500 · Cook 3,000–5,000{'\n'}
                        Driver 4,000–7,000 · Elderly Care 3,500–5,000 ETB/mo
                      </Text>
                      <Text style={{fontSize:scale(10),color:'#D97706',fontFamily:'Kanit-Regular',marginTop:3}}>
                        Min. 2,000 ETB per Labour Law
                      </Text>
                    </View>

                    <Text style={[textStyles.text_regular_gray,{fontSize:scale(12),marginBottom:4,textTransform:'capitalize'}]}>
                      Proposed salary (ETB/month) *
                    </Text>
                    <View style={styles.inputBox}>
                      <TextInput style={[textStyles.text_regular,{flex:1,fontSize:scale(13)}]}
                        placeholder="e.g. 3500" placeholderTextColor={color.outline}
                        value={proposedSalary} onChangeText={setSalary} keyboardType="numeric"/>
                    </View>

                    {/* Fee breakdown when salary is entered */}
                    {proposedSalary && !isNaN(Number(proposedSalary)) && Number(proposedSalary) > 0 && (() => {
                      const sal = Number(proposedSalary);
                      const brokerComm = Math.round(sal * 0.10);
                      const platformFee = Math.round(sal * 0.05);
                      return (
                        <View style={{backgroundColor:'#EEF2FF',borderRadius:8,padding:10,marginBottom:8,marginTop:8}}>
                          <Text style={{fontSize:scale(11),fontFamily:'Nunito-Bold',color:color.primary,marginBottom:6}}>
                            Cost breakdown for household:
                          </Text>
                          {[
                            ['Worker salary',       `${sal.toLocaleString()} ETB/mo`,     color.textBlack],
                            ['Platform fee (5%)',   `${platformFee.toLocaleString()} ETB/mo`, '#DC2626'],
                            ['Your commission (10%)', `${brokerComm.toLocaleString()} ETB`, '#16A34A'],
                          ].map(([l,v,c],i) => (
                            <View key={i} style={{flexDirection:'row',justifyContent:'space-between',marginBottom:3}}>
                              <Text style={{fontSize:scale(11),color:color.textGray,fontFamily:'Kanit-Regular'}}>{l}</Text>
                              <Text style={{fontSize:scale(11),color:c,fontFamily:'Nunito-Bold'}}>{v}</Text>
                            </View>
                          ))}
                          <View style={{borderTopWidth:1,borderColor:'#C7D2FE',marginTop:4,paddingTop:4}}>
                            <View style={{flexDirection:'row',justifyContent:'space-between'}}>
                              <Text style={{fontSize:scale(11),color:color.textBlack,fontFamily:'Nunito-Bold'}}>Household pays/mo</Text>
                              <Text style={{fontSize:scale(11),color:color.primary,fontFamily:'Nunito-Bold'}}>
                                {(sal + platformFee).toLocaleString()} ETB
                              </Text>
                            </View>
                            <Text style={{fontSize:scale(9),color:color.textGray,fontFamily:'Kanit-Regular',marginTop:2}}>
                              Your commission is paid once (first month only), not monthly
                            </Text>
                          </View>
                        </View>
                      );
                    })()}

                    <Text style={[textStyles.text_regular_gray,{fontSize:scale(12),marginBottom:4,marginTop:4,textTransform:'capitalize'}]}>
                      Note to household (optional)
                    </Text>
                    <View style={[styles.inputBox,{minHeight:70}]}>
                      <TextInput style={[textStyles.text_regular,{flex:1,fontSize:scale(13),textAlignVertical:'top'}]}
                        placeholder="Brief note about suitability..." placeholderTextColor={color.outline}
                        value={note} onChangeText={v=>v.length<=300&&setNote(v)} multiline/>
                    </View>
                    <View style={{marginTop:10}}>
                      <Button theme="primary"
                        label={isLoading?'Sending...':'Send Worker Proposal to Household'}
                        onPress={handleSendProposal} disabled={isLoading}/>
                    </View>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
          <View style={{height:30}}/>
        </ScrollView>
        <SuccessFailModal
          modalVisibility={modal.visible} setModalVisibility={v=>setModal(p=>({...p,visible:v}))}
          fail={modal.fail} title={modal.title} message={modal.message}
          handleClose={()=>{setModal(p=>({...p,visible:false})); if(!modal.fail){setView('list');setSelected(null);setCandidate(null);}}}
        />
      </View>
    );
  }

  // ── Request list ────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <TransparentNav back title="Household Requests"/>
      <ScrollView contentContainerStyle={styles.scroll}>

        {/* Tabs */}
        <View style={styles.tabBar}>
          {TABS.map(t=>(
            <TouchableOpacity key={t.key} style={[styles.tab,activeTab===t.key&&styles.tabActive]}
              onPress={()=>setActiveTab(t.key)}>
              <Text style={[textStyles.text_regular,{fontSize:scale(12),
                color:activeTab===t.key?color.primary:color.textGray}]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {currentData.length===0 ? (
          <View style={[styles.card,{alignItems:'center',padding:40}]}>
            <MaterialCommunityIcons name="inbox-outline" size={48} color={color.outline}/>
            <Text style={[textStyles.text_regular_gray,{marginTop:12,textAlign:'center',fontSize:scale(13)}]}>
              {activeTab==='open'
                ? 'No open household requests in your area yet.\n\nHouseholds post requests from the web. You will see them here and can claim them to match a worker.'
                : activeTab==='claimed'
                  ? 'No requests claimed yet. Go to Open Requests and tap "Claim & Find Worker" to start matching.'
                  : activeTab==='accepted'
                    ? 'No accepted proposals yet.\n\nWhen a household accepts your proposal, it appears here. You can then create the contract.'
                    : 'No active placements yet.'}
            </Text>
          </View>
        ) : (
          currentData.map((req,i)=>{
            const meta = STATUS_META[req.status] || {
              label: req.status || 'Unknown',
              color: color.textGray,
              bg: '#F5F5F5',
            };
            const isMine = isMineReq(req);
            return (
              <View key={i} style={styles.reqCard}>
                {/* Targeted badge — household chose this broker specifically */}
                {req.agency_id === brokerId && req.status === REQUEST_STATUS.PENDING && (
                  <View style={styles.targetedBadge}>
                    <MaterialCommunityIcons name="target" size={11} color="#fff"/>
                    <Text style={{color:'#fff',fontSize:scale(9),fontFamily:'Nunito-Bold',marginLeft:3}}>
                      Sent to you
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
                      {String(req.arrangement || '—')} · {String(req.salary_range || '—')}
                    </Text>
                    <Text style={[textStyles.text_regular_gray,{fontSize:scale(10)}]}>
                      📍 {String(req.region || '—')}{req.woreda ? ` · ${req.woreda}` : ''} · {String(req.experience_level || '—')}
                    </Text>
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
                      <Text style={[{color:color.white,fontSize:scale(11),fontFamily:'Nunito-Bold',marginLeft:4}]}>
                        Claim & Find Worker
                      </Text>
                    </TouchableOpacity>
                  )}
                  {isMine && req.status===REQUEST_STATUS.ASSIGNED && (
                    <TouchableOpacity style={[styles.claimBtn,{backgroundColor:'#9C27B0'}]}
                      onPress={()=>{setSelected(req);setView('match');}}>
                      <MaterialCommunityIcons name="account-search-outline" size={14} color={color.white}/>
                      <Text style={[{color:color.white,fontSize:scale(11),fontFamily:'Nunito-Bold',marginLeft:4}]}>
                        Select Worker
                      </Text>
                    </TouchableOpacity>
                  )}
                  {isMine && [REQUEST_STATUS.PROPOSAL_SENT, REQUEST_STATUS.MATCH_ACCEPTED].includes(req.status) && (
                    <View style={{flexDirection:'column', width:'100%', gap:6}}>
                      {req.status === REQUEST_STATUS.MATCH_ACCEPTED && (
                        <View style={{backgroundColor:'#F3E5F5', padding:8, borderRadius:6, marginBottom:4}}>
                          <Text style={{fontSize:scale(11), color:'#7B1FA2', fontFamily:'Nunito-Bold'}}>
                            ✓ Household accepted: {req.worker_name || req.candidate_name || 'Selected Domestic Worker'}
                          </Text>
                        </View>
                      )}
                      <View style={{flexDirection:'row', justifyContent:'space-between', alignItems:'center'}}>
                        <View style={[styles.claimBtn,{backgroundColor:color.light_green,paddingHorizontal:10}]}>
                          <MaterialCommunityIcons name="message-check-outline" size={14} color={color.green}/>
                          <Text style={[{color:color.green,fontSize:scale(10),fontFamily:'Nunito-Bold',marginLeft:4}]}>
                            {req.status === REQUEST_STATUS.MATCH_ACCEPTED ? 'Match Accepted' : 'Proposal Sent'}
                          </Text>
                        </View>
                        {req.status === REQUEST_STATUS.MATCH_ACCEPTED && (
                          <TouchableOpacity
                            style={[styles.claimBtn,{backgroundColor:'#673AB7'}]}
                            onPress={()=>navigation.navigate('create-contract',{
                              workerId: req.worker_party_id || req.candidate_party_id || '',
                              workerName: req.worker_name || req.candidate_name || 'Worker',
                              householdId: req.household_id || '',
                              householdName: req.household_name || 'Household',
                              requestId: req.id,
                            })}>
                            <MaterialCommunityIcons name="file-document-plus-outline" size={14} color="#fff"/>
                            <Text style={[{color:'#fff',fontSize:scale(10),fontFamily:'Nunito-Bold',marginLeft:4}]}>
                              Create Contract
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  )}
                  {isMine && req.status===REQUEST_STATUS.ACTIVE && (
                    <View style={[styles.claimBtn,{backgroundColor:color.light_green,paddingHorizontal:10}]}>
                      <MaterialCommunityIcons name="check-decagram-outline" size={14} color={color.green}/>
                      <Text style={[{color:color.green,fontSize:scale(10),fontFamily:'Nunito-Bold',marginLeft:4}]}>
                        Placement active
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            );
          })
        )}
        <View style={{height:30}}/>
      </ScrollView>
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
  tabBar:     {flexDirection:'row',backgroundColor:color.white,borderRadius:12,padding:4,marginBottom:14,elevation:1},
  tab:        {flex:1,alignItems:'center',paddingVertical:8,borderRadius:10},
  tabActive:  {backgroundColor:color.light_primary},
  card:       {backgroundColor:color.white,borderRadius:14,padding:14,marginBottom:12,elevation:2},
  detailRow:  {flexDirection:'row',justifyContent:'space-between',paddingVertical:5,
    borderBottomWidth:1,borderColor:'#F8F9FA'},
  privacyNote:{flexDirection:'row',alignItems:'flex-start',backgroundColor:'#FFF3E0',
    borderRadius:10,padding:10,marginBottom:14},
  reqCard:    {backgroundColor:color.white,borderRadius:14,padding:14,marginBottom:12,elevation:2},
  targetedBadge: {
    position:'absolute', top:-8, right:12, zIndex:2,
    flexDirection:'row', alignItems:'center',
    backgroundColor:color.primary, borderRadius:999,
    paddingHorizontal:8, paddingVertical:3,
  },
  targetedCount: {
    position:'absolute', top:-6, right:-6,
    width:16, height:16, borderRadius:8,
    backgroundColor:color.primary,
    alignItems:'center', justifyContent:'center',
  },
  reqTop:     {flexDirection:'row',alignItems:'flex-start'},
  reqIcon:    {width:42,height:42,borderRadius:21,alignItems:'center',justifyContent:'center'},
  statusChip: {paddingHorizontal:8,paddingVertical:3,borderRadius:8},
  reqFooter:  {flexDirection:'row',justifyContent:'space-between',alignItems:'center',
    marginTop:10,paddingTop:8,borderTopWidth:1,borderColor:color.light_primary},
  claimBtn:   {flexDirection:'row',alignItems:'center',backgroundColor:color.primary,
    borderRadius:10,paddingHorizontal:12,paddingVertical:6},
  candCard:   {backgroundColor:color.white,borderRadius:14,padding:14,marginBottom:10,
    elevation:2,borderWidth:1.5,borderColor:color.outline},
  candTop:    {flexDirection:'row',alignItems:'center',marginBottom:10},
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
