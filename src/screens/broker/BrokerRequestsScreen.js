/**
 * Broker: Request Feed & Worker Matching
 * See incoming household requests, claim them, match a registered worker, create assignment.
 * Uses real job-service endpoints — no demo data.
 */
import React, {useContext, useEffect, useState} from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput, Alert, ActivityIndicator} from 'react-native';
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
import {
  getBrokerWorkers,
  assignWorkerToRequest,
  createHouseholdAssignment,
  updateWorkerAvailability,
} from '../../services/BrokerApiService';

const TIER_COLORS = {Gold:'#FFD700', gold:'#FFD700', Silver:'#A8A9AD', silver:'#A8A9AD', Bronze:'#CD7F32', bronze:'#CD7F32'};

export default function BrokerRequestsScreen({navigation}) {
  const {userInfo} = useContext(AuthContext);
  const {
    availableRequests, fetchBrokerRequests,
    claimRequest, claimRequestServer,
    STATUS_META,
  } = useContext(JobRequestContext);

  const brokerId   = userInfo?.party_id || userInfo?.sub || userInfo?._id || 'broker';
  const brokerName = userInfo?.profile_name || userInfo?.agency_name || 'Broker';

  const [activeTab,     setActiveTab]     = useState('open');
  const [matchingReq,   setMatchingReq]   = useState(null);
  const [workers,       setWorkers]       = useState([]);
  const [loadingWorkers,setLoadingWorkers]= useState(false);
  const [selectedWorker,setSelectedWorker]= useState(null);
  const [proposedSalary,setSalary]        = useState('');
  const [note,          setNote]          = useState('');
  const [isAssigning,   setIsAssigning]   = useState(false);
  const [modal,         setModal]         = useState({visible:false,fail:false,title:'',message:''});

  useEffect(() => {
    fetchBrokerRequests().catch(() => {});
  }, []);

  // Load broker's registered workers when entering match view
  useEffect(() => {
    if (!matchingReq) return;
    setLoadingWorkers(true);
    getBrokerWorkers()
      .then(data => {
        const list = Array.isArray(data) ? data : data?.employees || data?.data || [];
        setWorkers(list.filter(w => !w.availability_status || w.availability_status === 'available'));
      })
      .catch(() => setWorkers([]))
      .finally(() => setLoadingWorkers(false));
  }, [matchingReq]);

  const openReqs = availableRequests.filter(r => r.status === REQUEST_STATUS.PENDING);
  const myReqs   = availableRequests.filter(r => r.agency_id === brokerId);
  const displayList = activeTab === 'open' ? openReqs : myReqs;

  const handleClaim = (req) => {
    Alert.alert('Claim Request',
      `Claim this household request for ${(req.required_services||[req.job_type||'worker']).join(', ')}?`,
      [{text:'Cancel', style:'cancel'},
       {text:'Claim & Match', onPress: async () => {
         const r = await claimRequestServer(req.id || req._id, brokerId, brokerName);
         if (r?.success) await claimRequest(req.id || req._id, brokerId, brokerName);
         else await claimRequest(req.id || req._id, brokerId, brokerName); // local fallback
         setMatchingReq({...req, status:REQUEST_STATUS.ASSIGNED, agency_id:brokerId});
       }}]);
  };

  const handleAssign = async () => {
    if (!selectedWorker) {
      setModal({visible:true,fail:true,title:'Select Worker',message:'Please select a worker first.'});
      return;
    }
    if (!proposedSalary || isNaN(Number(proposedSalary))) {
      setModal({visible:true,fail:true,title:'Missing Info',message:'Enter proposed salary.'});
      return;
    }
    setIsAssigning(true);
    try {
      const workerPartyId = selectedWorker.party_id || selectedWorker._id;
      const reqId = matchingReq._id || matchingReq.id;

      // Step 1: mark request as assigned
      await assignWorkerToRequest(reqId, workerPartyId, brokerId);

      // Step 2: create formal assignment
      await createHouseholdAssignment({
        household_party_id:   matchingReq.household_party_id || matchingReq.household_id,
        household_company_id: matchingReq.household_company_id || matchingReq.household_party_id || matchingReq.household_id,
        worker_party_id:      workerPartyId,
        broker_party_id:      brokerId,
        broker_company_id:    userInfo?.company_id || brokerId,
        services:             matchingReq.required_services || [],
        employment_type:      matchingReq.employment_type || 'full-time',
        salary:               Number(proposedSalary),
        salary_currency:      'ETB',
        start_date:           new Date().toISOString(),
        broker_commission_amount: Math.round(Number(proposedSalary) * 0.10),
        accommodation_provided: matchingReq.accommodation_provided || false,
        meals_provided:         matchingReq.meals_provided || false,
      });

      // Step 3: mark worker assigned (best effort)
      if (selectedWorker._id) {
        updateWorkerAvailability(selectedWorker._id, 'assigned').catch(()=>{});
      }

      const commission = Math.round(Number(proposedSalary) * 0.10);
      setModal({visible:true,fail:false,
        title:'Worker Assigned!',
        message:`${selectedWorker.full_name || 'Worker'} assigned to household.\nYour commission: ${commission.toLocaleString()} ETB`});
    } catch(e) {
      setModal({visible:true,fail:true,title:'Assignment Failed',message:e.message||'Please try again.'});
    } finally {
      setIsAssigning(false);
    }
  };

  // ── Match view ─────────────────────────────────────────────────────────────
  if (matchingReq) {
    return (
      <View style={styles.container}>
        <TransparentNav back backLabel="requests"
          title={`Match: ${(matchingReq.required_services||[matchingReq.job_type||'Worker']).join(', ')}`}/>
        <ScrollView contentContainerStyle={styles.scroll}>

          {/* Request summary */}
          <View style={styles.summaryCard}>
            <Text style={[textStyles.text_Bold,{fontSize:scale(14),marginBottom:8}]}>Household Request</Text>
            {[
              ['Services', (matchingReq.required_services||[]).join(', ') || matchingReq.job_type||'—'],
              ['Employment', matchingReq.employment_type || matchingReq.arrangement||'—'],
              ['Budget', matchingReq.salary_budget ? `${matchingReq.salary_budget} ETB` : matchingReq.salary_range||'—'],
              ['Location', matchingReq.location || matchingReq.region||'—'],
            ].map(([l,v],i)=>(
              <View key={i} style={styles.detailRow}>
                <Text style={[textStyles.text_regular_gray,{fontSize:scale(12),flex:1}]}>{l}</Text>
                <Text style={[textStyles.text_Bold,{fontSize:scale(12),flex:2,textAlign:'right'}]}>{v}</Text>
              </View>
            ))}
          </View>

          <View style={styles.privacyNote}>
            <MaterialCommunityIcons name="shield-lock-outline" size={14} color="#FF9800"/>
            <Text style={[textStyles.text_regular,{fontSize:scale(11),flex:1,marginLeft:6,color:color.textGray}]}>
              Worker identity stays private until the household accepts the assignment.
            </Text>
          </View>

          <Text style={[textStyles.text_Bold,{fontSize:scale(14),marginBottom:8}]}>
            Select a Registered Worker
          </Text>

          {loadingWorkers ? (
            <ActivityIndicator color={color.primary} style={{margin:20}}/>
          ) : workers.length === 0 ? (
            <View style={styles.emptyCard}>
              <MaterialCommunityIcons name="account-off-outline" size={40} color={color.outline}/>
              <Text style={[textStyles.text_regular_gray,{textAlign:'center',marginTop:8}]}>
                No available workers. Register workers first.
              </Text>
              <TouchableOpacity style={styles.addWorkerBtn}
                onPress={()=>navigation.navigate('register-domestic-worker')}>
                <AntDesign name="pluscircleo" size={16} color={color.primary}/>
                <Text style={[textStyles.text_regular,{color:color.primary,marginLeft:6}]}>Register Worker</Text>
              </TouchableOpacity>
            </View>
          ) : (
            workers.map((w,i)=>{
              const isSelected = selectedWorker?.(_id||id) === (w._id||w.id);
              const tc = TIER_COLORS[w.trust_tier] || color.outline;
              return (
                <TouchableOpacity key={w._id||w.id||i}
                  style={[styles.workerCard, isSelected && {borderColor:color.primary,borderWidth:2}]}
                  onPress={()=>setSelectedWorker(w)}>
                  <View style={{flexDirection:'row',alignItems:'center'}}>
                    <View style={[styles.workerAvatar,{backgroundColor:tc+'20'}]}>
                      <MaterialCommunityIcons name="account-outline" size={24} color={tc}/>
                    </View>
                    <View style={{flex:1,marginLeft:10}}>
                      <Text style={[textStyles.text_Bold,{fontSize:scale(13)}]}>
                        {w.full_name || `${w.first_name||''} ${w.last_name||''}`.trim() || 'Worker'}
                      </Text>
                      <Text style={[textStyles.text_regular_gray,{fontSize:scale(11)}]}>
                        Trust: {w.trust_score??0}/100 · {w.trust_tier||'—'}
                      </Text>
                      <Text style={[textStyles.text_regular_gray,{fontSize:scale(10)}]}>
                        {(w.offered_services||[]).join(', ')||'Services not listed'}
                      </Text>
                    </View>
                    {w.trust_score != null && (
                      <TrustScoreBadge score={w.trust_score} size="sm"/>
                    )}
                  </View>
                  {isSelected && (
                    <View style={styles.selectedRow}>
                      <AntDesign name="checkcircle" size={14} color={color.primary}/>
                      <Text style={[{color:color.primary,fontSize:scale(11),marginLeft:4,fontFamily:'Kanit-Regular'}]}>
                        Selected
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })
          )}

          {selectedWorker && (
            <View style={styles.card}>
              <Text style={[textStyles.text_Bold,{fontSize:scale(14),marginBottom:12}]}>Assignment Details</Text>
              <Text style={[textStyles.text_regular_gray,{fontSize:scale(12),marginBottom:4}]}>
                Proposed salary (ETB/month) *
              </Text>
              <View style={styles.inputBox}>
                <TextInput
                  style={[textStyles.text_regular,{flex:1,fontSize:scale(13)}]}
                  value={proposedSalary} onChangeText={setSalary}
                  keyboardType="numeric" placeholder="e.g. 4000"
                  placeholderTextColor={color.outline}/>
              </View>
              {proposedSalary && !isNaN(Number(proposedSalary)) && (
                <Text style={[textStyles.text_Bold,{color:color.green,fontSize:scale(12),marginBottom:8}]}>
                  Your commission: {Math.round(Number(proposedSalary)*0.10).toLocaleString()} ETB
                </Text>
              )}
              <Text style={[textStyles.text_regular_gray,{fontSize:scale(12),marginBottom:4,marginTop:4}]}>
                Note (optional)
              </Text>
              <View style={[styles.inputBox,{minHeight:60}]}>
                <TextInput
                  style={[textStyles.text_regular,{flex:1,fontSize:scale(13),textAlignVertical:'top'}]}
                  value={note} onChangeText={v=>v.length<=300&&setNote(v)}
                  placeholder="Brief note about suitability..."
                  placeholderTextColor={color.outline} multiline/>
              </View>
              <View style={{marginTop:12}}>
                <Button theme="primary"
                  label={isAssigning ? 'Assigning...' : 'Assign Worker to Household'}
                  onPress={handleAssign} disabled={isAssigning}/>
              </View>
            </View>
          )}

          <View style={{marginTop:8}}>
            <Button theme="secondary" label="Back to Requests" onPress={()=>setMatchingReq(null)}/>
          </View>
          <View style={{height:30}}/>
        </ScrollView>

        <SuccessFailModal
          modalVisibility={modal.visible}
          setModalVisibility={v=>setModal(p=>({...p,visible:v}))}
          fail={modal.fail} title={modal.title} message={modal.message}
          handleClose={()=>{
            setModal(p=>({...p,visible:false}));
            if(!modal.fail) setMatchingReq(null);
          }}/>
      </View>
    );
  }

  // ── Request list ───────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <TransparentNav back={false} title="Household Requests"/>
      <View style={styles.tabBar}>
        {[{key:'open',label:`Open (${openReqs.length})`},{key:'my',label:`My Requests (${myReqs.length})`}]
          .map(t=>(
          <TouchableOpacity key={t.key}
            style={[styles.tab, activeTab===t.key&&styles.tabActive]}
            onPress={()=>setActiveTab(t.key)}>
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
              {activeTab==='open' ? 'No open requests' : 'No claimed requests yet'}
            </Text>
            <Text style={[textStyles.text_regular_gray,{textAlign:'center',fontSize:scale(12),marginTop:6}]}>
              {activeTab==='open' ? 'New household requests appear here.' : 'Claim an open request to start matching.'}
            </Text>
          </View>
        ) : displayList.map((req,i)=>{
          const meta = STATUS_META?.[req.status] || {label:req.status,color:color.textGray,bg:'#F5F5F5'};
          const isMine = req.agency_id === brokerId;
          const services = (req.required_services||[req.job_type]).filter(Boolean).join(', ');
          return (
            <View key={req.id||req._id||i} style={styles.reqCard}>
              <View style={styles.reqHeader}>
                <View style={[styles.reqIcon,{backgroundColor:meta.bg||'#F5F5F5'}]}>
                  <MaterialCommunityIcons name="home-outline" size={20} color={meta.color||color.textGray}/>
                </View>
                <View style={{flex:1,marginLeft:10}}>
                  <Text style={[textStyles.text_Bold,{fontSize:scale(14),textTransform:'capitalize'}]}>
                    {services || 'Worker Request'}
                  </Text>
                  <Text style={[textStyles.text_regular_gray,{fontSize:scale(11)}]}>
                    {req.employment_type||req.arrangement||'—'} · {req.salary_budget ? `${req.salary_budget} ETB` : req.salary_range||'—'}
                  </Text>
                  <Text style={[textStyles.text_regular_gray,{fontSize:scale(10)}]}>
                    📍 {req.location||req.region||'—'}
                  </Text>
                </View>
                <View style={[styles.statusChip,{backgroundColor:meta.bg||'#F5F5F5'}]}>
                  <Text style={[{color:meta.color||color.textGray,fontSize:scale(9),fontFamily:'Kanit-Regular'}]}>
                    {meta.label}
                  </Text>
                </View>
              </View>
              <View style={styles.reqFooter}>
                <Text style={[textStyles.text_regular_gray,{fontSize:scale(10)}]}>
                  {new Date(req.created_at||Date.now()).toLocaleDateString()}
                </Text>
                {req.status === REQUEST_STATUS.PENDING && (
                  <TouchableOpacity style={styles.claimBtn} onPress={()=>handleClaim(req)}>
                    <MaterialCommunityIcons name="briefcase-plus-outline" size={14} color={color.white}/>
                    <Text style={[{color:color.white,fontSize:scale(11),fontFamily:'Nunito-Bold',marginLeft:4}]}>
                      Claim & Match
                    </Text>
                  </TouchableOpacity>
                )}
                {isMine && req.status === REQUEST_STATUS.ASSIGNED && (
                  <TouchableOpacity
                    style={[styles.claimBtn,{backgroundColor:'#9C27B0'}]}
                    onPress={()=>setMatchingReq(req)}>
                    <MaterialCommunityIcons name="account-search-outline" size={14} color={color.white}/>
                    <Text style={[{color:color.white,fontSize:scale(11),fontFamily:'Nunito-Bold',marginLeft:4}]}>
                      Select Worker
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        })}
        <View style={{height:30}}/>
      </ScrollView>

      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v=>setModal(p=>({...p,visible:v}))}
        fail={modal.fail} title={modal.title} message={modal.message}
        handleClose={()=>setModal(p=>({...p,visible:false}))}/>
    </View>
  );
}

const styles = StyleSheet.create({
  container:   {flex:1,backgroundColor:color.white},
  scroll:      {padding:16,paddingBottom:40,backgroundColor:'#F4F6FB'},
  tabBar:      {flexDirection:'row',backgroundColor:color.white,borderBottomWidth:1,borderColor:color.light_primary},
  tab:         {flex:1,alignItems:'center',paddingVertical:12},
  tabActive:   {borderBottomWidth:3,borderBottomColor:color.primary},
  summaryCard: {backgroundColor:color.white,borderRadius:12,padding:14,marginBottom:12,elevation:2},
  detailRow:   {flexDirection:'row',justifyContent:'space-between',paddingVertical:5,borderBottomWidth:1,borderColor:'#F8F9FA'},
  privacyNote: {flexDirection:'row',alignItems:'flex-start',backgroundColor:'#FFF3E0',borderRadius:10,padding:10,marginBottom:12},
  emptyCard:   {backgroundColor:color.white,borderRadius:14,padding:40,alignItems:'center',elevation:2},
  workerCard:  {backgroundColor:color.white,borderRadius:14,padding:14,marginBottom:10,elevation:2,borderWidth:1.5,borderColor:color.outline},
  workerAvatar:{width:46,height:46,borderRadius:23,alignItems:'center',justifyContent:'center'},
  selectedRow: {flexDirection:'row',alignItems:'center',marginTop:8,backgroundColor:color.white_primary,borderRadius:8,padding:6},
  card:        {backgroundColor:color.white,borderRadius:14,padding:14,marginBottom:12,elevation:2},
  inputBox:    {borderWidth:1.5,borderColor:color.outline,borderRadius:10,paddingHorizontal:10,paddingVertical:8,marginBottom:4},
  reqCard:     {backgroundColor:color.white,borderRadius:14,padding:14,marginBottom:12,elevation:2},
  reqHeader:   {flexDirection:'row',alignItems:'flex-start'},
  reqIcon:     {width:42,height:42,borderRadius:21,alignItems:'center',justifyContent:'center'},
  statusChip:  {paddingHorizontal:8,paddingVertical:3,borderRadius:8},
  reqFooter:   {flexDirection:'row',justifyContent:'space-between',alignItems:'center',
    marginTop:10,paddingTop:8,borderTopWidth:1,borderColor:color.light_primary},
  claimBtn:    {flexDirection:'row',alignItems:'center',backgroundColor:color.primary,
    borderRadius:10,paddingHorizontal:12,paddingVertical:6},
  addWorkerBtn:{flexDirection:'row',alignItems:'center',borderWidth:1,borderColor:color.primary,
    borderRadius:10,paddingHorizontal:14,paddingVertical:8,marginTop:12},
});
