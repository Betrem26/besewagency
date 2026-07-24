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
import {DEMO_WORKER_REQUESTS} from '../../services/demoData';

// Demo broker candidate pool — verified domestic workers
const BROKER_CANDIDATES = [
  {id:'bc1',ref:'CAND-TK001',name:'Tigist Bekele',  trust_score:88,tier:'Gold',
   experience:'3 yrs housekeeping',languages:'Amharic, English',
   id_verified:true, health_verified:true, tb_tested:true,
   job_types:['Housemaid / General Help','Cleaner','Elderly Care'],min_salary:3000},
  {id:'bc2',ref:'CAND-AH002',name:'Almaz Hailu',    trust_score:74,tier:'Silver',
   experience:'2 yrs nanny/childcare',languages:'Amharic',
   id_verified:true, health_verified:true, tb_tested:true,
   job_types:['Nanny / Childcare','Housemaid / General Help'],min_salary:3500},
  {id:'bc3',ref:'CAND-BT003',name:'Birke Tadesse',  trust_score:91,tier:'Gold',
   experience:'5 yrs elderly care',languages:'Amharic, Oromiffa',
   id_verified:true, health_verified:true, tb_tested:true,
   job_types:['Elderly Care','Housemaid / General Help'],min_salary:4500},
  {id:'bc4',ref:'CAND-HG004',name:'Hana Girma',     trust_score:62,tier:'Bronze',
   experience:'1 yr cook',languages:'Amharic',
   id_verified:true, health_verified:false, tb_tested:true,
   job_types:['Cook / Chef'],min_salary:2800},
  {id:'bc5',ref:'CAND-MT005',name:'Meron Tesfaye',  trust_score:79,tier:'Silver',
   experience:'2 yrs cleaning',languages:'Amharic, English',
   id_verified:true, health_verified:true, tb_tested:true,
   job_types:['Cleaner','Housemaid / General Help'],min_salary:3000},
];

const TIER_COLORS = {Gold:'#FFD700',Silver:'#A8A9AD',Bronze:'#CD7F32'};

export default function BrokerRequestFeed({navigation}) {
  const {userInfo} = useContext(AuthContext);
  const {availableRequests, claimRequest, sendProposal, loadRequests, STATUS_META,
    claimRequestServer, sendProposalServer, fetchBrokerRequests} = useContext(JobRequestContext);

  const brokerId   = userInfo?.party_id || userInfo?.sub || userInfo?.uid || userInfo?._id || userInfo?.agency_id || 'broker_demo';
  const brokerName = userInfo?.agency_name || userInfo?.agencyName || userInfo?.name || 'Demo Broker';

  const [view, setView]             = useState('list');   // 'list' | 'match' | 'confirm'
  const [selected, setSelected]     = useState(null);     // selected request
  const [candidate, setCandidate]   = useState(null);     // selected candidate
  const [proposedSalary, setSalary] = useState('');
  const [note, setNote]             = useState('');
  const [isLoading, setLoading]     = useState(false);
  const [modal, setModal]           = useState({visible:false,fail:false,title:'',message:''});
  const [activeTab, setActiveTab]   = useState('open');   // 'open' | 'claimed' | 'done'

  useEffect(() => {
    if (userInfo?.isDemo) { return; }
    // Load from server (job-service) first, fall back to local storage on error
    fetchBrokerRequests().catch(() => loadRequests(brokerId));
  }, [brokerId]);

  // When in demo mode, use curated demo requests and map them to the expected shape
  const mapDemoReq = (d) => {
    const statusMap = {
      open: REQUEST_STATUS.PENDING,
      assigned: REQUEST_STATUS.ASSIGNED,
      closed: REQUEST_STATUS.COMPLETED,
    };
    return {
      id: d.id,
      status: statusMap[d.status] || REQUEST_STATUS.PENDING,
      job_type: (d.required_services && d.required_services[0]) || 'Domestic Worker',
      arrangement: d.employment_type || '—',
      salary_range: d.salary_budget ? `${d.salary_budget} ${d.salary_currency||'ETB'}` : '—',
      region: d.location || 'Addis Ababa',
      experience_level: d.experience_level || '—',
      created_at: d.created_at || new Date().toISOString(),
      household_name: d.household_name || d.requester_name || null,
      agency_id: d.agency_id || null,
    };
  };

  const dataSource = userInfo?.isDemo ? DEMO_WORKER_REQUESTS.map(mapDemoReq) : availableRequests;

  const openReqs = dataSource.filter(r => r.status===REQUEST_STATUS.PENDING);
  const claimedReqs = dataSource.filter(r => r.agency_id===brokerId && r.status===REQUEST_STATUS.ASSIGNED);
  const doneReqs = dataSource.filter(r => r.agency_id===brokerId &&
    [REQUEST_STATUS.PROPOSAL_SENT,REQUEST_STATUS.MATCH_ACCEPTED,REQUEST_STATUS.ACTIVE, REQUEST_STATUS.COMPLETED].includes(r.status));
  const awaitingReply = dataSource.filter(r => r.agency_id===brokerId && [REQUEST_STATUS.PROPOSAL_SENT, REQUEST_STATUS.MATCH_ACCEPTED].includes(r.status));

  const TABS = [
    {key:'open',    label:`Open Requests (${openReqs.length})`,   data:openReqs},
    {key:'claimed', label:`My Claimed (${claimedReqs.length})`,   data:claimedReqs},
    {key:'done',    label:`Completed (${doneReqs.length})`,       data:doneReqs},
  ];
  const currentData = TABS.find(t=>t.key===activeTab)?.data || [];

  const handleClaim = (req) => {
    Alert.alert('Claim Request',
      `Claim request from "${req.household_name||'Household'}" for ${req.job_type}?`,
      [{text:'Cancel',style:'cancel'},
       {text:'Claim',onPress:async()=>{
         // Prefer server-backed claim when available and not demo
         if (!userInfo?.isDemo && typeof claimRequestServer === 'function') {
           const r = await claimRequestServer(req.id, brokerId, brokerName);
           if (r?.success) {
             // optimistic local update
             await claimRequest(req.id, brokerId, brokerName);
           }
         } else {
           await claimRequest(req.id, brokerId, brokerName);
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
      // Prefer server-backed proposal when available
      if (!userInfo?.isDemo && typeof sendProposalServer === 'function') {
        await sendProposalServer(selected.id, {
          reference_code:     candidate.ref,
          experience_summary: candidate.experience,
          trust_score:        candidate.trust_score,
          trust_tier:         candidate.tier,
          id_verified:        candidate.id_verified,
          health_verified:    candidate.health_verified,
          tb_tested:          candidate.tb_tested,
          languages:          candidate.languages,
          proposed_salary:    `${proposedSalary} ETB/month`,
          proposed_start_date:'Within 7 days',
          agent_note:         note,
        });
        // also update local state so UI reflects change
        await sendProposal(selected.id, {
          reference_code:     candidate.ref,
          experience_summary: candidate.experience,
          trust_score:        candidate.trust_score,
          trust_tier:         candidate.tier,
          id_verified:        candidate.id_verified,
          health_verified:    candidate.health_verified,
          tb_tested:          candidate.tb_tested,
          languages:          candidate.languages,
          proposed_salary:    `${proposedSalary} ETB/month`,
          proposed_start_date:'Within 7 days',
          agent_note:         note,
        });
      } else {
        await sendProposal(selected.id, {
          reference_code:     candidate.ref,
          experience_summary: candidate.experience,
          trust_score:        candidate.trust_score,
          trust_tier:         candidate.tier,
          id_verified:        candidate.id_verified,
          health_verified:    candidate.health_verified,
          tb_tested:          candidate.tb_tested,
          languages:          candidate.languages,
          proposed_salary:    `${proposedSalary} ETB/month`,
          proposed_start_date:'Within 7 days',
          agent_note:         note,
        });
      }
      setModal({visible:true,fail:false,
        title:'Proposal Sent!',
        message:`Anonymized proposal for ${candidate.ref} sent to household. Commission: ${Math.round(Number(proposedSalary)*0.10).toLocaleString()} ETB (10% first month).`});
    } catch {
      setModal({visible:true,fail:true,title:'Error',message:'Could not send proposal.'});
    } finally { setLoading(false); }
  };

  // ── Match view ─────────────────────────────────────────────────────────
  if (view==='match' && selected) {
    const matched = BROKER_CANDIDATES.filter(c=>c.job_types.includes(selected.job_type));
    return (
      <View style={{flex:1,backgroundColor:color.white}}>
        <TransparentNav back backLabel="requests" title="Select Domestic Worker"/>
        <ScrollView contentContainerStyle={styles.scroll}>
          {/* Request summary */}
          <View style={[styles.card,{borderLeftWidth:4,borderLeftColor:color.primary}]}>
            <Text style={[textStyles.text_Bold,{fontSize:scale(14),marginBottom:8}]}>Household Request</Text>
            {[['Job Type',selected.job_type],['Arrangement',selected.arrangement],
              ['Salary Range',selected.salary_range],['Region',selected.region],
              ['Experience Needed',selected.experience_level]
            ].map(([l,v],i)=>(
              <View key={i} style={styles.detailRow}>
                <Text style={[textStyles.text_regular_gray,{fontSize:scale(12),flex:1}]}>{l}</Text>
                <Text style={[textStyles.text_Bold,{fontSize:scale(12)}]}>{v||'—'}</Text>
              </View>
            ))}
          </View>

          <View style={styles.privacyNote}>
            <MaterialCommunityIcons name="shield-lock-outline" size={14} color="#FF9800"/>
            <Text style={[textStyles.text_regular,{fontSize:scale(11),flex:1,marginLeft:6,color:color.textGray}]}>
              Only Trust Score, verification status, and experience are sent. Worker name and contact remain hidden.
            </Text>
          </View>

          <Text style={[textStyles.text_Bold,{fontSize:scale(14),marginBottom:10}]}>Your Verified Domestic Workers</Text>
          {matched.length===0 && (
            <View style={[styles.card,{alignItems:'center',padding:30}]}>
              <Text style={[textStyles.text_regular_gray,{textAlign:'center'}]}>
                No verified candidates match "{selected.job_type}" in your roster.
              </Text>
              <TouchableOpacity style={styles.addBtn} onPress={()=>navigation.navigate('broker-add-candidate')}>
                <AntDesign name="pluscircleo" size={16} color={color.primary}/>
                <Text style={[textStyles.text_regular,{color:color.primary,marginLeft:6,fontSize:scale(13)}]}>
                  Register a Domestic Worker
                </Text>
              </TouchableOpacity>
            </View>
          )}
          {matched.map((c,i)=>{
            const tc=TIER_COLORS[c.tier]||color.outline;
            const isSelected=candidate?.id===c.id;
            return (
              <TouchableOpacity key={i}
                style={[styles.candCard, isSelected&&{borderColor:color.primary,borderWidth:2}]}
                onPress={()=>setCandidate(c)}>
                <View style={styles.candTop}>
                  <View style={[styles.candAvatar,{backgroundColor:tc+'20'}]}>
                    <MaterialCommunityIcons name="account-outline" size={26} color={tc}/>
                  </View>
                  <View style={{flex:1,marginLeft:10}}>
                    <Text style={[textStyles.text_Bold,{fontSize:scale(14)}]}>{c.ref}</Text>
                    <Text style={[textStyles.text_regular_gray,{fontSize:scale(11)}]}>{c.experience}</Text>
                    <Text style={[textStyles.text_regular_gray,{fontSize:scale(10)}]}>{c.languages}</Text>
                  </View>
                  <TrustScoreBadge score={c.trust_score} size="sm"/>
                </View>
                <View style={styles.verBadges}>
                  {[{icon:'card-account-details-outline',label:'ID',done:c.id_verified},
                    {icon:'heart-pulse',label:'Health',done:c.health_verified},
                    {icon:'lungs',label:'TB',done:c.tb_tested}].map((b,j)=>(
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
              </TouchableOpacity>
            );
          })}

          {candidate && (
            <View style={styles.card}>
              <Text style={[textStyles.text_Bold,{fontSize:scale(14),marginBottom:10}]}>Proposal Details</Text>
              <Text style={[textStyles.text_regular_gray,{fontSize:scale(12),marginBottom:4,textTransform:'capitalize'}]}>
                Proposed salary (ETB/month) *
              </Text>
              <View style={styles.inputBox}>
                <TextInput style={[textStyles.text_regular,{flex:1,fontSize:scale(13)}]}
                  placeholder="e.g. 3500" placeholderTextColor={color.outline}
                  value={proposedSalary} onChangeText={setSalary} keyboardType="numeric"/>
              </View>
              {proposedSalary && !isNaN(Number(proposedSalary)) && (
                <Text style={[textStyles.text_Bold,{color:color.green,fontSize:scale(12),marginBottom:8}]}>
                  Your commission: {Math.round(Number(proposedSalary)*0.10).toLocaleString()} ETB (10% first month)
                </Text>
              )}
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
      <TransparentNav back backLabel="home" title="Household Placement Requests"/>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.helperCard}>
          <View style={{flex:1}}>
            <Text style={[textStyles.text_Bold,{fontSize:scale(14)}]}>Broker proposal flow</Text>
            <Text style={[textStyles.text_regular_gray,{fontSize:scale(11),marginTop:3}]}>Claim, match, and send an anonymized proposal. Households will respond from their side.</Text>
          </View>
          <View style={styles.helperBadge}>
            <Text style={[textStyles.text_Bold,{fontSize:scale(12),color:color.primary}]}>{awaitingReply.length}</Text>
            <Text style={[textStyles.text_regular_gray,{fontSize:scale(9)}]}>Awaiting reply</Text>
          </View>
        </View>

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
              {activeTab==='open' ? 'No open household placement requests yet. Pull to refresh.' :
               activeTab==='claimed' ? 'No requests claimed yet.' : 'No completed placements yet.'}
            </Text>
          </View>
        ) : (
          currentData.map((req,i)=>{
            const meta=STATUS_META[req.status];
            const isMine=req.agency_id===brokerId;
            return (
              <View key={i} style={styles.reqCard}>
                <View style={styles.reqTop}>
                  <View style={[styles.reqIcon,{backgroundColor:meta.bg}]}>
                    <MaterialCommunityIcons name="home-outline" size={20} color={meta.color}/>
                  </View>
                  <View style={{flex:1,marginLeft:10}}>
                    <Text style={[textStyles.text_Bold,{fontSize:scale(14)}]}>{req.job_type}</Text>
                    <Text style={[textStyles.text_regular_gray,{fontSize:scale(11)}]}>
                      {req.arrangement} · {req.salary_range}
                    </Text>
                    <Text style={[textStyles.text_regular_gray,{fontSize:scale(10)}]}>
                      {req.region} · {req.experience_level}
                    </Text>
                  </View>
                  <View style={[styles.statusChip,{backgroundColor:meta.bg}]}>
                    <Text style={[{color:meta.color,fontSize:scale(9),fontFamily:'Kanit-Regular'}]}>{meta.label}</Text>
                  </View>
                </View>
                <View style={styles.reqFooter}>
                  <Text style={[textStyles.text_regular_gray,{fontSize:scale(10)}]}>
                    {new Date(req.created_at).toLocaleDateString()}
                    {req.household_name ? `  ·  ${req.household_name}` : ''}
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
                  )}                  {isMine && [REQUEST_STATUS.PROPOSAL_SENT, REQUEST_STATUS.MATCH_ACCEPTED].includes(req.status) && (
                    <View style={[styles.claimBtn,{backgroundColor:color.light_green,paddingHorizontal:10}]}> 
                      <MaterialCommunityIcons name="message-check-outline" size={14} color={color.green}/>
                      <Text style={[{color:color.green,fontSize:scale(10),fontFamily:'Nunito-Bold',marginLeft:4}]}> 
                        Proposal sent
                      </Text>
                    </View>
                  )}
                  {isMine && req.status===REQUEST_STATUS.ACTIVE && (
                    <View style={[styles.claimBtn,{backgroundColor:color.light_green,paddingHorizontal:10}]}> 
                      <MaterialCommunityIcons name="check-decagram-outline" size={14} color={color.green}/>
                      <Text style={[{color:color.green,fontSize:scale(10),fontFamily:'Nunito-Bold',marginLeft:4}]}> 
                        Placement active
                      </Text>
                    </View>
                  )}                </View>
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
