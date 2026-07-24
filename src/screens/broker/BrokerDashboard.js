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
import {navigateBroker} from '../../navigation/brokerNavigate';

const QUICK_ACTIONS = [
  // ── Core broker workflow ─────────────────────────────────────────────
  {label:'Job Requests',    icon:'inbox-outline',             color:'#3680E1', bg:'#E3F2FD', route:'broker-requests'},
  {label:'My Candidates',   icon:'account-group-outline',     color:'#9C27B0', bg:'#F3E5F5', route:'broker-candidates'},
  {label:'Add Candidate',   icon:'account-plus-outline',      color:'#4CAF50', bg:'#E8F5E9', route:'broker-add-candidate'},
  {label:'Commissions',     icon:'cash-check',                color:'#E91E63', bg:'#FCE4EC', route:'broker-commissions'},
  // ── Candidate verification & management (moved from Agent) ───────────
  {label:'Trust Score',     icon:'shield-star-outline',       color:'#3680E1', bg:'#E3F2FD', route:'trust-score'},
  {label:'Verify ID',       icon:'card-account-details-outline', color:'#9C27B0', bg:'#F3E5F5', route:'worker-verification'},
  {label:'Health Docs',     icon:'heart-pulse',               color:'#E91E63', bg:'#FCE4EC', route:'health-verification'},
  {label:'References',      icon:'account-multiple-check',    color:'#FF9800', bg:'#FFF3E0', route:'references'},
  {label:'Ratings',         icon:'star-circle-outline',       color:'#4CAF50', bg:'#E8F5E9', route:'feedback-history'},
  {label:'Contract',        icon:'file-document-outline',     color:'#673AB7', bg:'#EDE7F6', route:'create-contract'},
  {label:'Salary',          icon:'cash-multiple',             color:'#00897B', bg:'#E0F2F1', route:'salary-tracker'},
  {label:'Dispute',         icon:'alert-circle-outline',      color:'#F44336', bg:'#FFEBEE', route:'dispute'},
  {label:'Training',        icon:'school-outline',            color:'#FF7043', bg:'#FBE9E7', route:'training'},
  {label:'Household Req.',  icon:'home-search-outline',       color:'#5C6BC0', bg:'#E8EAF6', route:'household-requests'},
];

export default function BrokerDashboard({navigation}) {
  const {userInfo} = useContext(AuthContext);
  const {
    availableRequests,
    claimedRequests,
    loadBrokerRequests,
  } = useContext(JobRequestContext);
  const {
    getMyPartyProfile,
    getMyCompany,
    getMyCandidates,
    partyProfile,
  } = useContext(PartyContext);
  const [refreshing, setRefreshing] = useState(false);
  const [candidateCount, setCandidateCount] = useState(0);

  const brokerName =
    partyProfile?.name ||
    partyProfile?.agencyName ||
    userInfo?.agency_name ||
    'Broker';
  const openReqs = availableRequests.filter(
    r => r.status === REQUEST_STATUS.PENDING,
  ).length;
  const pendingProposals = claimedRequests.filter(
    r => r.status === REQUEST_STATUS.PROPOSAL_SENT,
  ).length;
  const activePlacements = claimedRequests.filter(r =>
    [
      REQUEST_STATUS.ACTIVE,
      REQUEST_STATUS.CONTRACT_PENDING,
      REQUEST_STATUS.MATCH_ACCEPTED,
      REQUEST_STATUS.INTERVIEW_SCHEDULED,
    ].includes(r.status),
  ).length;

  const load = async () => {
    await loadBrokerRequests();
    try {
      await getMyPartyProfile();
    } catch (_) {}
    try {
      await getMyCompany();
    } catch (_) {}
    try {
      const res = await getMyCandidates();
      if (res?.success) {
        const list = Array.isArray(res.data)
          ? res.data
          : res.data?.data || res.data?.candidates || [];
        setCandidateCount(Array.isArray(list) ? list.length : 0);
      }
    } catch (_) {}
  };

  useEffect(() => {
    load();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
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
            <Text style={[textStyles.text_regular_gray,{fontSize:scale(12)}]}>Welcome,</Text>
            <Text style={[textStyles.text_Bold,{fontSize:scale(20),color:color.primary}]}>{brokerName}</Text>
            <View style={styles.licBadge}>
              <MaterialCommunityIcons name="shield-check-outline" size={13} color={color.green}/>
              <Text style={[textStyles.text_regular_gray,{fontSize:scale(11),marginLeft:4}]}>
                Licensed Domestic Worker Broker
              </Text>
            </View>
          </View>
          <View style={styles.bannerIcon}>
            <MaterialCommunityIcons name="briefcase-account" size={38} color={color.primary}/>
          </View>
        </View>

        {/* New request alert */}
        {openReqs > 0 && (
          <TouchableOpacity style={styles.alertBanner}
            onPress={()=>navigation.navigate('broker-requests')}>
            <MaterialCommunityIcons name="bell-ring" size={22} color={color.white}/>
            <Text style={[textStyles.text_Bold,{color:color.white,fontSize:scale(14),flex:1,marginLeft:10}]}>
              {openReqs} new household request{openReqs>1?'s':''} available!
            </Text>
            <AntDesign name="arrowright" size={18} color={color.white}/>
          </TouchableOpacity>
        )}

        {/* Stats */}
        <View style={styles.statsRow}>
          {[
            {label:'Open Requests',    val:openReqs,              color:'#3680E1', icon:'inbox-outline'},
            {label:'My Candidates',    val:candidateCount,        color:'#9C27B0', icon:'account-group-outline'},
            {label:'Active Placements',val:activePlacements,      color:color.green,icon:'check-circle-outline'},
            {label:'Pending Proposals',val:pendingProposals,      color:'#FF9800', icon:'clock-outline'},
          ].map((s,i)=>(
            <View key={i} style={[styles.statBox,{borderTopColor:s.color}]}>
              <MaterialCommunityIcons name={s.icon} size={18} color={s.color}/>
              <Text style={[textStyles.text_Bold,{fontSize:scale(18),color:s.color,marginTop:3}]}>{s.val}</Text>
              <Text style={[textStyles.text_regular_gray,{fontSize:scale(8),textAlign:'center'}]}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Commission this month */}
        <View style={styles.commCard}>
          <MaterialCommunityIcons name="cash-multiple" size={22} color={color.green}/>
          <View style={{flex:1,marginLeft:12}}>
            <Text style={[textStyles.text_Bold,{fontSize:scale(15),color:color.green}]}>
              Commissions
            </Text>
            <Text style={[textStyles.text_regular_gray,{fontSize:scale(11)}]}>
              10% first-month placement · open commissions tab for details
            </Text>
          </View>
          <TouchableOpacity onPress={()=>navigateBroker(navigation, 'broker-commissions')}>
            <AntDesign name="arrowright" size={18} color={color.primary}/>
          </TouchableOpacity>
        </View>

        {/* Quick actions */}
        <Text style={[textStyles.text_Bold,{fontSize:scale(14),marginBottom:10}]}>Quick Actions</Text>
        <View style={styles.actionsGrid}>
          {QUICK_ACTIONS.map((a,i)=>(
            <TouchableOpacity key={i}
              style={[styles.actionTile,{backgroundColor:a.bg}]}
              onPress={()=>navigateBroker(navigation, a.route)}
              activeOpacity={0.8}>
              <MaterialCommunityIcons name={a.icon} size={26} color={a.color}/>
              <Text style={[{fontSize:scale(10),color:a.color,
                fontFamily:'Kanit-Regular',marginTop:5,textAlign:'center'}]}>
                {a.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Value proposition */}
        <View style={styles.valueCard}>
          <Text style={[textStyles.text_Bold,{fontSize:scale(14),marginBottom:10}]}>Your Broker Advantage</Text>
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
  alertBanner: {flexDirection:'row',alignItems:'center',backgroundColor:color.primary,
    borderRadius:14,padding:14,marginBottom:12,elevation:3},
  statsRow:   {flexDirection:'row',gap:8,marginBottom:14},
  statBox: {flex:1,backgroundColor:color.white,borderRadius:12,padding:8,
    alignItems:'center',elevation:2,borderTopWidth:3},
  commCard: {flexDirection:'row',alignItems:'center',backgroundColor:color.white,
    borderRadius:14,padding:14,marginBottom:14,elevation:2,
    borderLeftWidth:4,borderLeftColor:color.green},
  actionsGrid: {flexDirection:'row',flexWrap:'wrap',gap:8,marginBottom:16},
  actionTile: {width:'30%',alignItems:'center',paddingVertical:14,
    borderRadius:12,borderWidth:1,borderColor:'rgba(0,0,0,0.06)'},
  valueCard: {backgroundColor:color.white,borderRadius:14,padding:14,elevation:2},
  valueRow:  {flexDirection:'row',alignItems:'center',marginBottom:10},
  valueIcon: {width:36,height:36,borderRadius:18,alignItems:'center',justifyContent:'center'},
});
