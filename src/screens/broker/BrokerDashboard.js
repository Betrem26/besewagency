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
import {getCommissionStats, checkServiceHealth, getBrokerTrustStats} from '../../services/BrokerApiService';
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
  const [trustStats, setTrustStats] = useState(null);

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
    // 4. Broker trust score stats
    try {
      const trust = await getBrokerTrustStats(brokerId);
      setTrustStats(trust);
    } catch (_) {}
    // 5. Service health status (non-blocking)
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
                Verified Broker
              </Text>
            </View>
          </View>
          <View style={[styles.bannerIcon, {backgroundColor: '#112244'}]}>
            <MaterialCommunityIcons name="briefcase-account" size={38} color={'#FFFFFF'}/>
          </View>
        </View>

        {/* Trust Score Card */}
        {trustStats && (
          <TouchableOpacity 
            style={[styles.trustScoreCard, {backgroundColor: getTrustTierBg(trustStats.trust_tier)}]}
            onPress={() => navigation.navigate('broker-reports')}
            activeOpacity={0.85}>
            <View style={styles.trustScoreLeft}>
              <View style={[styles.trustScoreBadge, {
                backgroundColor: getTrustTierColor(trustStats.trust_tier)+'20',
                borderColor: getTrustTierColor(trustStats.trust_tier)+'40',
              }]}>
                <Text style={[textStyles.text_Bold, {
                  fontSize: scale(24),
                  color: getTrustTierColor(trustStats.trust_tier)
                }]}>
                  {trustStats.trust_score}
                </Text>
                <Text style={[textStyles.text_regular, {
                  fontSize: scale(9),
                  color: getTrustTierColor(trustStats.trust_tier),
                  textTransform: 'capitalize'
                }]}>
                  {trustStats.trust_tier}
                </Text>
              </View>
              <View style={{marginLeft: 12, flex: 1}}>
                <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 2}}>
                  <Text style={[textStyles.text_Bold, {fontSize: scale(13), color: '#111827'}]}>
                    Trust Score
                  </Text>
                  <Text style={[textStyles.text_regular, {
                    fontSize: scale(10),
                    marginLeft: 6,
                    color: getTrustTierColor(trustStats.trust_tier),
                    fontFamily: 'Nunito-Bold'
                  }]}>
                    {getTrustTierIcon(trustStats.trust_tier)} {getTrustTierLabel(trustStats.trust_tier)}
                  </Text>
                </View>
                <Text style={[textStyles.text_regular, {fontSize: scale(10), color: color.textGray, marginTop: 1}]}>
                  {trustStats.successful_placements} successful placements
                </Text>
                <Text style={[textStyles.text_regular, {fontSize: scale(10), color: color.textGray}]}>
                  {trustStats.total_reports} reports ({trustStats.reports_at_fault} resolved as fault)
                </Text>
                {trustStats.average_rating > 0 && (
                  <Text style={[textStyles.text_regular, {fontSize: scale(10), color: color.textGray}]}>
                    ⭐ {trustStats.average_rating.toFixed(1)} avg rating
                  </Text>
                )}
              </View>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={20} color={color.textGray} />
          </TouchableOpacity>
        )}

        {/* At Risk / Suspended Warning */}
        {trustStats && (trustStats.trust_tier === 'at_risk' || trustStats.is_suspended) && (
          <View style={[styles.alertBanner, {
            backgroundColor: trustStats.is_suspended ? '#EF4444' : '#F59E0B',
            marginBottom: 12
          }]}>
            <MaterialCommunityIcons 
              name={trustStats.is_suspended ? 'alert-octagon' : 'alert'} 
              size={22} 
              color={color.white}
            />
            <Text style={[textStyles.text_Bold, {
              color: color.white,
              fontSize: scale(13),
              flex: 1,
              marginLeft: 10
            }]}>
              {trustStats.is_suspended 
                ? '🚫 Account Suspended — Contact admin to review'
                : '⚠️ Trust Score At Risk — Improve performance to avoid suspension'}
            </Text>
          </View>
        )}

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



        {/* Service status */}
        {servicesUp.job === false && (
          <View style={styles.serviceWarn}>
            <MaterialCommunityIcons name="server-off" size={14} color="#FF9800"/>
            <Text style={[textStyles.text_regular_gray,{fontSize:scale(10),marginLeft:6,flex:1}]}>
              Offline Mode — Showing saved request data
            </Text>
          </View>
        )}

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
            Contracts, credentials, disputes, and reviews are managed directly from worker profiles.
          </Text>
        </View>

        {/* Value proposition */}
        <View style={styles.valueCard}>
          <Text style={[textStyles.text_Bold,{fontSize:scale(14),marginBottom:10}]}>Broker Platform Benefits</Text>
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

// Trust tier helper functions
const getTrustTierColor = (tier) => {
  const colors = {
    gold: '#F59E0B',
    silver: '#94A3B8',
    bronze: '#D97706',
    at_risk: '#F59E0B',
    suspended: '#EF4444',
  };
  return colors[tier] || '#6B7280';
};

const getTrustTierBg = (tier) => {
  const bgs = {
    gold: '#FFFBEB',
    silver: '#F8FAFC',
    bronze: '#FFFBEB',
    at_risk: '#FEF3C7',
    suspended: '#FEF2F2',
  };
  return bgs[tier] || '#F9FAFB';
};

const getTrustTierIcon = (tier) => {
  const icons = {
    gold: '⭐',
    silver: '🥈',
    bronze: '🥉',
    at_risk: '⚠️',
    suspended: '🚫',
  };
  return icons[tier] || '•';
};

const getTrustTierLabel = (tier) => {
  const labels = {
    gold: 'Gold Trust',
    silver: 'Silver Trust',
    bronze: 'Bronze',
    at_risk: 'At Risk',
    suspended: 'Suspended',
  };
  return labels[tier] || tier;
};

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
  trustScoreCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: color.white,
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    elevation: 3,
    borderWidth: 2,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  trustScoreLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  trustScoreBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 2,
    minWidth: 70,
  },
});
