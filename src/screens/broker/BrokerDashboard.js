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

const QUICK_ACTIONS = [
  // ── Core broker workflow ─────────────────────────────────────────────
  {label:'Household Requests',    icon:'home-search-outline',       color:'#3680E1', bg:'#E3F2FD', route:'broker-requests'},
  {label:'My Workers',            icon:'account-group-outline',     color:'#9C27B0', bg:'#F3E5F5', route:'broker-candidates'},
  {label:'Register Worker',       icon:'account-plus-outline',      color:'#4CAF50', bg:'#E8F5E9', route:'broker-add-candidate'},
  {label:'Commissions',           icon:'cash-check',                color:'#E91E63', bg:'#FCE4EC', route:'broker-commissions'},
  // ── Worker verification & management ────────────────────────────────
  {label:'Trust Score',           icon:'shield-star-outline',       color:'#3680E1', bg:'#E3F2FD', route:'trust-score'},
  {label:'Verify National ID',    icon:'card-account-details-outline', color:'#9C27B0', bg:'#F3E5F5', route:'worker-verification'},
  {label:'Health Documents',      icon:'heart-pulse',               color:'#E91E63', bg:'#FCE4EC', route:'health-verification'},
  {label:'Worker References',     icon:'account-multiple-check',    color:'#FF9800', bg:'#FFF3E0', route:'references'},
  {label:'Feedback & Ratings',    icon:'star-circle-outline',       color:'#4CAF50', bg:'#E8F5E9', route:'feedback-history'},
  {label:'Employment Contract',   icon:'file-document-outline',     color:'#673AB7', bg:'#EDE7F6', route:'create-contract'},
  {label:'Salary Tracker',        icon:'cash-multiple',             color:'#00897B', bg:'#E0F2F1', route:'salary-tracker'},
  {label:'Dispute Resolution',    icon:'alert-circle-outline',      color:'#F44336', bg:'#FFEBEE', route:'dispute'},
  {label:'Worker Training',       icon:'school-outline',            color:'#FF7043', bg:'#FBE9E7', route:'training'},
];

const STATS = {
  my_candidates: 23,
  commission_month: 24000,
};

export default function BrokerDashboard({navigation}) {
  const {userInfo} = useContext(AuthContext);
  const {availableRequests, loadRequests} = useContext(JobRequestContext);
  const {getMyPartyProfile, getMyCompany, partyProfile} = useContext(PartyContext);
  const [refreshing, setRefreshing] = useState(false);

  const brokerId = userInfo?.party_id || userInfo?.sub || userInfo?.uid || userInfo?._id || userInfo?.agency_id || 'broker_demo';
  const brokerName = partyProfile?.name || partyProfile?.agencyName ||
                     userInfo?.agency_name || userInfo?.agencyName || userInfo?.name || 'Demo Broker';
  const openReqs = availableRequests.filter(r => r.status === REQUEST_STATUS.PENDING).length;
  const claimedReqs = availableRequests.filter(r => r.agency_id === brokerId && r.status === REQUEST_STATUS.ASSIGNED).length;
  const pendingProposals = availableRequests.filter(r => r.agency_id === brokerId && [REQUEST_STATUS.PROPOSAL_SENT, REQUEST_STATUS.MATCH_ACCEPTED].includes(r.status)).length;
  const activePlacements = availableRequests.filter(r => r.agency_id === brokerId && [REQUEST_STATUS.CONTRACT_PENDING, REQUEST_STATUS.ACTIVE].includes(r.status)).length;

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (mounted) {
        loadRequests(brokerId);
        try { await getMyPartyProfile(); } catch(_) {}
        try { await getMyCompany(); } catch(_) {}
      }
    };
    load();
    return () => { mounted = false; };
  }, [brokerId, getMyPartyProfile, getMyCompany, loadRequests]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRequests(brokerId);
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
              {openReqs} new household placement request{openReqs>1?'s':''} waiting!
            </Text>
            <AntDesign name="arrowright" size={18} color={color.white}/>
          </TouchableOpacity>
        )}

        {/* Stats */}
        <View style={styles.statsRow}>
          {[
            {label:'Open Requests',      val:openReqs,       color:'#3680E1', icon:'home-search-outline'},
            {label:'Claimed Requests',   val:claimedReqs,    color:'#9C27B0', icon:'briefcase-check-outline'},
            {label:'Active Placements',  val:activePlacements, color:color.green, icon:'check-circle-outline'},
            {label:'Pending Proposals',  val:pendingProposals, color:'#FF9800', icon:'clock-outline'},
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
              {STATS.commission_month.toLocaleString()} ETB
            </Text>
            <Text style={[textStyles.text_regular_gray,{fontSize:scale(11)}]}>
              Commission earned this month · 10% per first-month placement
            </Text>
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
                fontFamily:'Kanit-Regular',marginTop:5,textAlign:'center'}]}>
                {a.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.pipelineCard}>
          <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
            <Text style={[textStyles.text_Bold,{fontSize:scale(14)}]}>Proposal Pipeline</Text>
            <Text style={[textStyles.text_regular_gray,{fontSize:scale(11)}]}>Live status</Text>
          </View>
          <View style={styles.pipelineRow}>
            <View style={styles.pipelineItem}>
              <Text style={[textStyles.text_Bold,{fontSize:scale(16),color:color.primary}]}>{openReqs}</Text>
              <Text style={[textStyles.text_regular_gray,{fontSize:scale(10)}]}>New requests</Text>
            </View>
            <View style={styles.pipelineItem}>
              <Text style={[textStyles.text_Bold,{fontSize:scale(16),color:'#9C27B0'}]}>{claimedReqs}</Text>
              <Text style={[textStyles.text_regular_gray,{fontSize:scale(10)}]}>Claimed</Text>
            </View>
            <View style={styles.pipelineItem}>
              <Text style={[textStyles.text_Bold,{fontSize:scale(16),color:'#FF9800'}]}>{pendingProposals}</Text>
              <Text style={[textStyles.text_regular_gray,{fontSize:scale(10)}]}>Awaiting reply</Text>
            </View>
          </View>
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
  pipelineCard: {backgroundColor:color.white,borderRadius:14,padding:14,elevation:2,marginBottom:14},
  pipelineRow: {flexDirection:'row',marginTop:10,gap:8},
  pipelineItem: {flex:1,backgroundColor:'#F4F6FB',borderRadius:10,padding:10,alignItems:'center'},
  valueCard: {backgroundColor:color.white,borderRadius:14,padding:14,elevation:2},
  valueRow:  {flexDirection:'row',alignItems:'center',marginBottom:10},
  valueIcon: {width:36,height:36,borderRadius:18,alignItems:'center',justifyContent:'center'},
});
