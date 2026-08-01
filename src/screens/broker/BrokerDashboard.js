/**
 * Broker Dashboard — Licensed Domestic Worker Placement Broker
 * Dedicated interface for local household-to-worker matching
 */
import React, {useContext, useEffect, useState} from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity, RefreshControl} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import TopNavigationBar from '../../components/TopNavigation/TopNavigationBar';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {JobRequestContext, REQUEST_STATUS} from '../../Hooks/useContext/JobRequestContext';
import {PartyContext} from '../../Hooks/useContext/PartyContext';
import {getCommissionStats, checkServiceHealth} from '../../services/BrokerApiService';
import {COMMISSION_URL, JOB_URL} from '../../config/api';
const QUICK_ACTIONS = [
  {label:'My Workers',     icon:'account-group-outline',    color:'#3680E1', bg:'#E3F2FD', route:'my-domestic-workers', note:'Roster & verification'},
  {label:'Salary Tracker', icon:'cash-multiple',            color:'#00897B', bg:'#E0F2F1', route:'salary-tracker',      note:'Track payments'},
  {label:'Commissions',    icon:'cash-check',               color:'#4CAF50', bg:'#E8F5E9', route:'broker-commissions',  note:'Your earnings'},
];

export default function BrokerDashboard({navigation}) {
  const {userInfo} = useContext(AuthContext);
  const {availableRequests, fetchBrokerRequests} = useContext(JobRequestContext);
  const {getMyPartyProfile, getMyCompany, partyProfile} = useContext(PartyContext);
  const [refreshing, setRefreshing] = useState(false);
  const [commissionMonth, setCommissionMonth] = useState(0);
  const [servicesUp, setServicesUp] = useState({job: null, commission: null});

  const brokerId = userInfo?.party_id || userInfo?.sub || userInfo?.uid || userInfo?._id || userInfo?.agency_id || 'broker_demo';
  const brokerName = partyProfile?.name || partyProfile?.agencyName ||
                     userInfo?.agency_name || userInfo?.agencyName || userInfo?.name || 'Broker';
  const isMine = (r) => String(r.agency_id ?? '') === String(brokerId) && brokerId !== '';
  const openReqs         = availableRequests.filter(r => r.status === REQUEST_STATUS.PENDING).length;
  const myOpenReqs       = availableRequests.filter(r =>
    r.status === REQUEST_STATUS.PENDING && (!r.agency_id || r.agency_id === brokerId)
  ).length;
  const claimedReqs      = availableRequests.filter(r => isMine(r) && r.status === REQUEST_STATUS.ASSIGNED).length;
  const pendingProposals = availableRequests.filter(r => isMine(r) && r.status === REQUEST_STATUS.PROPOSAL_SENT).length;
  const acceptedProposals= availableRequests.filter(r => isMine(r) && r.status === REQUEST_STATUS.MATCH_ACCEPTED).length;
  const activePlacements = availableRequests.filter(r => isMine(r) && [REQUEST_STATUS.CONTRACT_PENDING, REQUEST_STATUS.ACTIVE].includes(r.status)).length;

  const loadData = async () => {
    // 1. Real requests from job-service
    fetchBrokerRequests().catch(() => {});
    // 2. Real commission total from commission-service
    try {
      const stats = await getCommissionStats();
      const amount = stats?.total_earned ?? stats?.month_total ?? stats?.commission_month ?? 0;
      setCommissionMonth(amount);
    } catch (_) {}
    // 3. Party + company profiles
    try { await getMyPartyProfile(); } catch(_) {}
    try { await getMyCompany(); }     catch(_) {}
    // 4. Service health status (non-blocking)
    Promise.all([
      checkServiceHealth(JOB_URL).catch(() => false),
      checkServiceHealth(COMMISSION_URL).catch(() => false),
    ]).then(([job, commission]) => setServicesUp({job, commission}));
  };

  useEffect(() => {
    let mounted = true;
    if (mounted) loadData();
    return () => { mounted = false; };
  }, [brokerId]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  return (
    <View style={styles.container}>
      <TopNavigationBar />
      <ScrollView contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh}/>}>

        {/* Welcome */}
        <View style={styles.banner}>
          <View style={{flex:1}}>
            <Text style={[textStyles.text_regular,{fontSize:scale(12),color:color.textGray}]}>Welcome,</Text>
            <Text style={[textStyles.text_Bold,{fontSize:scale(20),color:color.textBlack}]}>{brokerName}</Text>
            <View style={styles.licBadge}>
              <MaterialCommunityIcons name="shield-check-outline" size={13} color={color.green}/>
              <Text style={[textStyles.text_regular,{fontSize:scale(11),marginLeft:4,color:color.textGray}]}> 
                Licensed Domestic Worker Broker
              </Text>
            </View>
          </View>
          <View style={[styles.bannerIcon, {backgroundColor: '#112244'}]}>
            <MaterialCommunityIcons name="briefcase-account" size={38} color={'#FFFFFF'}/>
          </View>
        </View>

        {/* Proposal accepted alert — highest priority notification */}
        {acceptedProposals > 0 && (
          <TouchableOpacity style={[styles.alertBanner, {backgroundColor:'#7C3AED'}]}
            onPress={() => navigation.navigate('broker-requests', {initialTab: 'accepted'})}>
            <MaterialCommunityIcons name="handshake" size={22} color={color.white}/>
            <Text style={[textStyles.text_Bold,{color:color.white,fontSize:scale(14),flex:1,marginLeft:10}]}>
              🎉 {acceptedProposals} proposal{acceptedProposals>1?'s':''} accepted — create contract now!
            </Text>
            <AntDesign name="arrowright" size={18} color={color.white}/>
          </TouchableOpacity>
        )}

        {/* New request alert */}
        {myOpenReqs > 0 && (
          <TouchableOpacity style={styles.alertBanner}
            onPress={() => navigation.navigate('broker-requests')}>
            <MaterialCommunityIcons name="bell-ring" size={22} color={color.white}/>
            <Text style={[textStyles.text_Bold,{color:color.white,fontSize:scale(14),flex:1,marginLeft:10}]}>
              {myOpenReqs} open household request{myOpenReqs>1?'s':''} — tap to claim
            </Text>
            <AntDesign name="arrowright" size={18} color={color.white}/>
          </TouchableOpacity>
        )}

        {/* Pipeline summary — replace 4 cards with a flow view */}
        <View style={styles.pipelineCard}>
          <View style={styles.pipelineHeader}>
            <Text style={[textStyles.text_Bold,{fontSize:scale(14),color:'#111827'}]}>Active Pipeline</Text>
            <TouchableOpacity onPress={()=>navigation.navigate('broker-requests')}>
              <Text style={{fontSize:scale(11),color:color.primary,fontFamily:'Nunito-Bold'}}>View All →</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.pipelineFlow}>
            {[
              {label:'Open',     val:myOpenReqs,        color:'#9E9E9E', bg:'#F5F5F5',     icon:'clock-outline'},
              {label:'Claimed',  val:claimedReqs,       color:'#FF9800', bg:'#FFF3E0',     icon:'briefcase-check-outline'},
              {label:'Proposal', val:pendingProposals,  color:'#3680E1', bg:'#E3F2FD',     icon:'send-check-outline'},
              {label:'Accepted', val:acceptedProposals, color:'#7C3AED', bg:'#F3E5F5',     icon:'handshake-outline'},
              {label:'Active',   val:activePlacements,  color:color.green, bg:color.light_green, icon:'check-circle-outline'},
            ].map((stage, i, arr) => (
              <React.Fragment key={stage.label}>
                <TouchableOpacity
                  style={[styles.pipelineStage, {backgroundColor: stage.bg}]}
                  onPress={() => navigation.navigate('broker-requests')}>
                  <MaterialCommunityIcons name={stage.icon} size={18} color={stage.color}/>
                  <Text style={[textStyles.text_Bold,{fontSize:scale(16),color:stage.color}]}>{stage.val}</Text>
                  <Text style={{fontSize:scale(9),color:stage.color+'CC',fontFamily:'Kanit-Regular',textAlign:'center'}}>{stage.label}</Text>
                </TouchableOpacity>
                {i < arr.length - 1 && (
                  <MaterialCommunityIcons name="chevron-right" size={16} color="#D1D5DB" style={{alignSelf:'center'}}/>
                )}
              </React.Fragment>
            ))}
          </View>
        </View>

        {/* Service status — only show job-service warnings (commission health is internal) */}
        {servicesUp.job === false && (
          <View style={styles.serviceWarn}>
            <MaterialCommunityIcons name="server-off" size={14} color="#FF9800"/>
            <Text style={[textStyles.text_regular_gray,{fontSize:scale(10),marginLeft:6,flex:1}]}>
              Job service (port 1203) not reachable — showing cached data
            </Text>
          </View>
        )}

        {/* Commission card */}
        <View style={styles.commCard}>
          <MaterialCommunityIcons name="cash-multiple" size={22} color={color.green}/>
          <View style={{flex:1,marginLeft:12}}>
            {Number(commissionMonth) > 0 ? (
              <>
                <Text style={[textStyles.text_Bold,{fontSize:scale(15),color:color.green}]}>
                  {commissionMonth.toLocaleString()} ETB
                </Text>
                <Text style={[textStyles.text_regular_gray,{fontSize:scale(11)}]}>
                  Total commissions earned · 10% per first-month placement
                </Text>
              </>
            ) : (
              <>
                <Text style={[textStyles.text_Bold,{fontSize:scale(15),color:color.green}]}>—</Text>
                <Text style={[textStyles.text_regular_gray,{fontSize:scale(11)}]}>No commissions yet</Text>
              </>
            )}
          </View>
          <TouchableOpacity onPress={()=>navigation.navigate('broker-commissions')}>
            <AntDesign name="arrowright" size={18} color={color.primary}/>
          </TouchableOpacity>
        </View>

        {/* Quick actions */}
        <Text style={[textStyles.text_Bold,{fontSize:scale(14),marginBottom:10}]}>Quick Actions</Text>
        <View style={styles.actionsGrid}>
          {QUICK_ACTIONS.map((a,i)=>(
            <TouchableOpacity key={i}
              style={[styles.actionTile,{backgroundColor:a.bg}]}
              onPress={()=>navigation.navigate(a.route)}
              activeOpacity={0.8}>
              <MaterialCommunityIcons name={a.icon} size={26} color={a.color}/>
              <Text style={[{fontSize:scale(10),color:a.color,
                fontFamily:'Nunito-Bold',marginTop:5,textAlign:'center'}]}>
                {a.label}
              </Text>
              <Text style={[{fontSize:scale(9),color:a.color+'99',
                fontFamily:'Kanit-Regular',textAlign:'center'}]}>
                {a.note}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.hintBox}>
          <MaterialCommunityIcons name="information-outline" size={14} color={color.textGray}/>
          <Text style={[textStyles.text_regular_gray,{fontSize:scale(10),marginLeft:6,flex:1}]}>
            Contract, training, dispute and feedback are accessed from each worker's profile.
          </Text>
        </View>

        {/* How it works — clear broker workflow */}
        <View style={styles.workflowCard}>
          <Text style={[textStyles.text_Bold,{fontSize:scale(14),marginBottom:12}]}>Your Workflow</Text>
          {[
            {step:'1', icon:'account-plus-outline',   color:'#3680E1', title:'Register Workers',   desc:'Add domestic workers to your roster with ID & health verification',  route:'my-domestic-workers'},
            {step:'2', icon:'home-search-outline',    color:'#9C27B0', title:'Claim Requests',     desc:'Browse open household requests and claim ones that match your workers', route:'broker-requests'},
            {step:'3', icon:'send-check-outline',     color:'#FF9800', title:'Send Proposal',      desc:'Match a verified worker and send anonymized proposal to household',     route:'broker-requests'},
            {step:'4', icon:'file-sign',              color:'#4CAF50', title:'Create Contract',    desc:'After household accepts, create a digital employment contract',         route:'broker-requests'},
          ].map((w,i)=>(
            <TouchableOpacity key={i} style={styles.workflowRow} onPress={()=>navigation.navigate(w.route)}>
              <View style={[styles.workflowStep,{backgroundColor:w.color}]}>
                <Text style={{color:'#fff',fontFamily:'Nunito-Bold',fontSize:scale(12)}}>{w.step}</Text>
              </View>
              <View style={[styles.workflowIcon,{backgroundColor:w.color+'15'}]}>
                <MaterialCommunityIcons name={w.icon} size={20} color={w.color}/>
              </View>
              <View style={{flex:1,marginLeft:10}}>
                <Text style={[textStyles.text_Bold,{fontSize:scale(12),color:'#111827'}]}>{w.title}</Text>
                <Text style={[textStyles.text_regular_gray,{fontSize:scale(10),lineHeight:14}]}>{w.desc}</Text>
              </View>
              <AntDesign name="arrowright" size={14} color={color.textGray}/>
            </TouchableOpacity>
          ))}
        </View>

        

        {/* Value proposition */}
        <View style={styles.valueCard}>
          <Text style={[textStyles.text_Bold,{fontSize:scale(14),marginBottom:10}]}>Your Advantage</Text>
          {[
            {icon:'trending-up',    color:'#4CAF50', text:'3x more placements with digital tools'},
            {icon:'clock-fast',     color:'#3680E1', text:'3–7 day placement vs 15–30 days manual'},
            {icon:'cash-check',     color:'#FF9800', text:'10% commission (first month) — stable income'},
            {icon:'shield-check-outline', color:'#9C27B0', text:'Platform handles contracts & disputes'},
            {icon:'account-check-outline',color:'#E91E63',text:'Pre-verified candidates save your time'},
          ].map((b,i)=>(
            <View key={i} style={styles.valueRow}>
              <View style={[styles.valueIcon,{backgroundColor:b.color+'18'}]}>
                <MaterialCommunityIcons name={b.icon} size={18} color={b.color}/>
              </View>
              <Text style={[textStyles.text_regular,{fontSize:scale(12),flex:1,marginLeft:10}]}>{b.text}</Text>
            </View>
          ))}
        </View>

        <View style={{height:30}}/>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container:  {flex:1,backgroundColor:color.white},
  scroll:     {padding:16,paddingBottom:40,backgroundColor:'#F4F6FB'},
  banner: {flexDirection:'row',alignItems:'center',backgroundColor:color.white,
    borderRadius:16,padding:16,marginBottom:12,elevation:2},
  licBadge: {flexDirection:'row',alignItems:'center',marginTop:4},
  bannerIcon: {width:66,height:66,borderRadius:33,backgroundColor:color.white_primary,
    alignItems:'center',justifyContent:'center'},
  serviceWarn: {flexDirection:'row',alignItems:'center',backgroundColor:'#FFF3E0',
    borderRadius:10,padding:10,marginBottom:10},
  alertBanner: {flexDirection:'row',alignItems:'center',backgroundColor:color.primary,
    borderRadius:14,padding:14,marginBottom:12,elevation:3},
  pipelineCard: {backgroundColor:color.white,borderRadius:14,padding:14,elevation:2,marginBottom:14},
  pipelineHeader: {flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:12},
  pipelineFlow: {flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  pipelineStage: {flex:1,alignItems:'center',paddingVertical:12,borderRadius:12,gap:4},
  commCard: {flexDirection:'row',alignItems:'center',backgroundColor:color.white,
    borderRadius:14,padding:14,marginBottom:14,elevation:2,
    borderLeftWidth:4,borderLeftColor:color.green},
  actionsGrid: {flexDirection:'row',flexWrap:'wrap',gap:8,marginBottom:8},
  actionTile: {width:'30%',alignItems:'center',paddingVertical:14,
    borderRadius:12,borderWidth:1,borderColor:'rgba(0,0,0,0.06)'},
  hintBox: {flexDirection:'row',alignItems:'flex-start',
    backgroundColor:'#F8F9FA',borderRadius:10,padding:10,marginBottom:16},
  valueCard: {backgroundColor:color.white,borderRadius:14,padding:14,elevation:2},
  valueRow:  {flexDirection:'row',alignItems:'center',marginBottom:10},
  valueIcon: {width:36,height:36,borderRadius:18,alignItems:'center',justifyContent:'center'},
  workflowCard: {backgroundColor:color.white,borderRadius:14,padding:14,elevation:2,marginBottom:14},
  workflowRow: {flexDirection:'row',alignItems:'center',marginBottom:12,paddingBottom:12,
    borderBottomWidth:1,borderColor:'#F3F4F6'},
  workflowStep: {width:24,height:24,borderRadius:12,alignItems:'center',justifyContent:'center',marginRight:8},
  workflowIcon: {width:38,height:38,borderRadius:10,alignItems:'center',justifyContent:'center'},
});
