/**
 * Household Dashboard — Besew Platform
 * Based on: Ethiopian Household Worker & Gig Worker Platform Proposal (May 4, 2026)
 * Business Model: Agency-Brokerage · NO direct candidate browsing
 */
import React, {useContext, useEffect, useState} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, RefreshControl, Alert,
} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import TopNavigationBar from '../../components/TopNavigation/TopNavigationBar';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {JobRequestContext, REQUEST_STATUS} from '../../Hooks/useContext/JobRequestContext';
import {ContractContext} from '../../Hooks/useContext/ContractContext';
import {PartyContext} from '../../Hooks/useContext/PartyContext';

// ── Per-proposal cost comparison ──────────────────────────────────────────
const COST_OLD    = 75800;   // ETB/year traditional system
const COST_NEW    = 45800;   // ETB/year Besew platform
const SAVINGS_PCT = 40;

const QUICK_ACTIONS = [
  {label:'Post Request',  icon:'clipboard-plus-outline',  color:'#3680E1', bg:'#E3F2FD', route:'post-request'},
  {label:'My Requests',   icon:'clipboard-list-outline',  color:'#9C27B0', bg:'#F3E5F5', route:'request-tracker'},
  {label:'Contracts',     icon:'file-document-outline',   color:'#4CAF50', bg:'#E8F5E9', route:'household-contracts'},
  {label:'Payments',      icon:'cash-multiple',           color:'#FF9800', bg:'#FFF3E0', route:'household-payments'},
  {label:'Rate Worker',   icon:'star-circle-outline',     color:'#E91E63', bg:'#FCE4EC', route:'household-rating'},
  {label:'Report Issue',  icon:'alert-circle-outline',    color:'#F44336', bg:'#FFEBEE', route:'dispute'},
];

export default function HouseholdDashboard({navigation}) {
  const {userInfo, logout} = useContext(AuthContext);
  const {getHouseholdRequests, loadRequests, STATUS_META} = useContext(JobRequestContext);
  const {loadContracts} = useContext(ContractContext);
  const {getMyPartyProfile, partyProfile} = useContext(PartyContext);
  const [refreshing, setRefreshing] = useState(false);

  const hhId   = partyProfile?._id || partyProfile?.partyId || userInfo?._id || 'demo_hh';
  const hhName = partyProfile?.name || partyProfile?.householdName ||
                 userInfo?.agency_name || userInfo?.name || 'Household';

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (mounted) {
        loadRequests(hhId);
        loadContracts();
        try { await getMyPartyProfile(); } catch(_) {}
      }
    };
    load();
    return () => { mounted = false; };
  }, []); // run once on mount

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadRequests(hhId), loadContracts()]);
    setRefreshing(false);
  };

  const requests  = getHouseholdRequests(hhId);
  const pending   = requests.filter(r => r.status === REQUEST_STATUS.PENDING).length;
  const proposals = requests.filter(r => r.status === REQUEST_STATUS.PROPOSAL_SENT).length;
  const active    = requests.filter(r => r.status === REQUEST_STATUS.ACTIVE).length;

  const handleLogout = () => Alert.alert('Log Out', 'Are you sure?', [
    {text:'Cancel', style:'cancel'},
    {text:'Log Out', style:'destructive', onPress: () => logout()},
  ]);

  return (
    <View style={styles.container}>
      <TopNavigationBar employee />
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>

        {/* ── Welcome banner ── */}
        <View style={styles.banner}>
          <View style={{flex:1}}>
            <Text style={[textStyles.text_regular_gray, {fontSize:scale(12)}]}>Welcome back,</Text>
            <Text style={[textStyles.text_Bold, {fontSize:scale(20), color:color.primary}]}>
              {hhName}
            </Text>
            <View style={styles.verifiedRow}>
              <MaterialCommunityIcons name="shield-check-outline" size={14} color={color.green} />
              <Text style={[textStyles.text_regular_gray, {fontSize:scale(11), marginLeft:4}]}>
                Besew-verified household
              </Text>
            </View>
          </View>
          <View style={styles.bannerIcon}>
            <MaterialCommunityIcons name="home-heart" size={38} color={color.primary} />
          </View>
        </View>

        {/* ── Proposal alert ── */}
        {proposals > 0 && (
          <TouchableOpacity
            style={styles.alertBanner}
            onPress={() => navigation.navigate('request-tracker', {householdId:hhId})}>
            <MaterialCommunityIcons name="bell-ring" size={22} color={color.white} />
            <Text style={[textStyles.text_Bold, {
              color:color.white, fontSize:scale(14), flex:1, marginLeft:10}]}>
              {proposals} worker proposal{proposals>1?'s':''} waiting for review!
            </Text>
            <AntDesign name="arrowright" size={18} color={color.white} />
          </TouchableOpacity>
        )}

        {/* ── Stats row ── */}
        <View style={styles.statsRow}>
          {[
            {label:'Requests',   val:requests.length, color:color.primary,  icon:'clipboard-text-outline'},
            {label:'Pending',    val:pending,          color:'#9E9E9E',      icon:'clock-outline'},
            {label:'Proposals',  val:proposals,        color:'#3680E1',      icon:'account-check-outline'},
            {label:'Active',     val:active,           color:color.green,    icon:'check-circle-outline'},
          ].map((s,i) => (
            <TouchableOpacity
              key={i}
              style={[styles.statBox, {borderTopColor:s.color}]}
              onPress={() => navigation.navigate('request-tracker', {householdId:hhId})}>
              <MaterialCommunityIcons name={s.icon} size={18} color={s.color} />
              <Text style={[textStyles.text_Bold, {fontSize:scale(18), color:s.color, marginTop:3}]}>
                {s.val}
              </Text>
              <Text style={[textStyles.text_regular_gray, {fontSize:scale(9), textAlign:'center'}]}>
                {s.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Savings card (from proposal) ── */}
        <View style={styles.savingsCard}>
          <View style={styles.savingsHeader}>
            <MaterialCommunityIcons name="trending-down" size={20} color={color.green} />
            <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginLeft:8, color:color.green}]}>
              Save 40% vs Traditional Brokers
            </Text>
          </View>
          <View style={styles.savingsCompare}>
            <View style={styles.savingsCol}>
              <Text style={[textStyles.text_regular_gray, {fontSize:scale(10)}]}>Traditional System</Text>
              <Text style={[textStyles.text_Bold, {fontSize:scale(16), color:color.red}]}>
                {COST_OLD.toLocaleString()} ETB
              </Text>
              <Text style={[textStyles.text_regular_gray, {fontSize:scale(9)}]}>per year</Text>
            </View>
            <View style={styles.savingsArrow}>
              <AntDesign name="arrowright" size={18} color={color.textGray} />
            </View>
            <View style={styles.savingsCol}>
              <Text style={[textStyles.text_regular_gray, {fontSize:scale(10)}]}>With Besew</Text>
              <Text style={[textStyles.text_Bold, {fontSize:scale(16), color:color.green}]}>
                {COST_NEW.toLocaleString()} ETB
              </Text>
              <Text style={[textStyles.text_regular_gray, {fontSize:scale(9)}]}>per year</Text>
            </View>
          </View>
          <View style={styles.savingsBadge}>
            <Text style={[textStyles.text_Bold, {color:color.white, fontSize:scale(13)}]}>
              Annual Savings: {(COST_OLD-COST_NEW).toLocaleString()} ETB ({SAVINGS_PCT}%)
            </Text>
          </View>
          <View style={styles.feeRow}>
            {[
              {label:'Platform Fee', val:'5% of salary'},
              {label:'Broker Commission', val:'10% (1st month only)'},
              {label:'Total Cost', val:'15% vs 30-40%'},
            ].map((f,i) => (
              <View key={i} style={styles.feeItem}>
                <Text style={[textStyles.text_regular_gray, {fontSize:scale(9)}]}>{f.label}</Text>
                <Text style={[textStyles.text_Bold, {fontSize:scale(11), color:color.primary}]}>{f.val}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* ── Quick actions ── */}
        <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginBottom:10}]}>
          Quick Actions
        </Text>
        <View style={styles.actionsGrid}>
          {QUICK_ACTIONS.map((a,i) => (
            <TouchableOpacity
              key={i}
              style={[styles.actionTile, {backgroundColor:a.bg}]}
              onPress={() => navigation.navigate(a.route, {householdId:hhId, householdName:hhName})}
              activeOpacity={0.8}>
              <MaterialCommunityIcons name={a.icon} size={26} color={a.color} />
              <Text style={[{fontSize:scale(10), color:a.color,
                fontFamily:'Kanit-Regular', marginTop:5, textAlign:'center'}]}>
                {a.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Recent requests ── */}
        {requests.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={[textStyles.text_Bold, {fontSize:scale(14)}]}>Recent Requests</Text>
              <TouchableOpacity onPress={() => navigation.navigate('request-tracker', {householdId:hhId})}>
                <Text style={[textStyles.text_regular, {color:color.primary, fontSize:scale(12)}]}>See all</Text>
              </TouchableOpacity>
            </View>
            {requests.slice(0,3).map((req,i) => {
              const meta = STATUS_META[req.status];
              return (
                <TouchableOpacity
                  key={i}
                  style={styles.requestRow}
                  onPress={() => navigation.navigate('request-tracker', {householdId:hhId})}>
                  <View style={[styles.reqIcon, {backgroundColor:meta.bg}]}>
                    <MaterialCommunityIcons name={meta.icon} size={18} color={meta.color} />
                  </View>
                  <View style={{flex:1, marginLeft:10}}>
                    <Text style={[textStyles.text_Bold, {fontSize:scale(13)}]}>{req.job_type}</Text>
                    <Text style={[textStyles.text_regular_gray, {fontSize:scale(11)}]}>
                      {req.arrangement} · {req.region}
                    </Text>
                  </View>
                  <View style={[styles.statusChip, {backgroundColor:meta.bg}]}>
                    <Text style={[{color:meta.color, fontSize:scale(9), fontFamily:'Kanit-Regular'}]}>
                      {meta.label}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </>
        )}

        {/* ── Post request CTA ── */}
        <TouchableOpacity
          style={styles.postCTA}
          onPress={() => navigation.navigate('post-request', {householdId:hhId, householdName:hhName})}>
          <MaterialCommunityIcons name="clipboard-plus-outline" size={26} color={color.primary} />
          <View style={{flex:1, marginLeft:14}}>
            <Text style={[textStyles.text_Bold, {fontSize:scale(15)}]}>
              {requests.length === 0 ? 'Post Your First Job Request' : 'Post Another Request'}
            </Text>
            <Text style={[textStyles.text_regular_gray, {fontSize:scale(11), marginTop:3}]}>
              Placement in 3–7 days via licensed agency (80% faster)
            </Text>
          </View>
          <AntDesign name="arrowright" size={20} color={color.primary} />
        </TouchableOpacity>

        {/* ── Platform benefits (from proposal) ── */}
        <View style={styles.benefitsCard}>
          <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginBottom:12}]}>
            Why Besew?
          </Text>
          {[
            {icon:'shield-check-outline',      color:'#4CAF50', text:'100% verified workers — ID, health, references'},
            {icon:'cash-check',                color:'#FF9800', text:'70% lower broker fees (10-15% vs 30-40%)'},
            {icon:'clock-fast',                color:'#3680E1', text:'3–7 day placement (vs 15–30 days)'},
            {icon:'file-document-check-outline',color:'#9C27B0',text:'Ethiopian Labor Law compliant contracts'},
            {icon:'star-circle-outline',       color:'#E91E63', text:'0–100 Trust Score on every worker'},
            {icon:'handshake-outline',         color:'#00897B', text:'300% better retention (12–18 months vs 3–6)'},
          ].map((b,i) => (
            <View key={i} style={styles.benefitRow}>
              <View style={[styles.benefitIcon, {backgroundColor:b.color+'18'}]}>
                <MaterialCommunityIcons name={b.icon} size={18} color={b.color} />
              </View>
              <Text style={[textStyles.text_regular, {fontSize:scale(12), flex:1, marginLeft:10}]}>
                {b.text}
              </Text>
            </View>
          ))}
        </View>

        {/* ── How it works ── */}
        <View style={styles.howCard}>
          <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginBottom:12}]}>How It Works</Text>
          {[
            {step:'1', icon:'clipboard-plus-outline',   color:'#3680E1', text:'Post your requirements'},
            {step:'2', icon:'briefcase-outline',        color:'#9C27B0', text:'Licensed agency searches verified database'},
            {step:'3', icon:'account-check-outline',   color:'#FF9800', text:'Agency sends anonymized, verified worker proposal'},
            {step:'4', icon:'handshake-outline',        color:'#4CAF50', text:'Approve → sign contract → worker placed in 3–7 days'},
          ].map((item,i) => (
            <View key={i} style={styles.howRow}>
              <View style={[styles.howDot, {backgroundColor:item.color+'20', borderColor:item.color}]}>
                <Text style={[{color:item.color, fontFamily:'Nunito-Bold', fontSize:scale(12)}]}>
                  {item.step}
                </Text>
              </View>
              <MaterialCommunityIcons name={item.icon} size={18} color={item.color} style={{marginLeft:10}} />
              <Text style={[textStyles.text_regular, {fontSize:scale(12), flex:1, marginLeft:8}]}>
                {item.text}
              </Text>
            </View>
          ))}
        </View>

        {/* ── Privacy notice ── */}
        <View style={styles.privacyNote}>
          <MaterialCommunityIcons name="shield-lock-outline" size={16} color={color.primary} />
          <Text style={[textStyles.text_regular, {fontSize:scale(11), flex:1, marginLeft:8, color:color.textGray}]}>
            Worker privacy protected. Name, phone & address shared only after agency facilitates match and contract is signed.
          </Text>
        </View>

        {/* ── Logout ── */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <MaterialCommunityIcons name="logout" size={20} color={color.red} />
          <Text style={[textStyles.text_Bold, {fontSize:scale(14), color:color.red, marginLeft:10}]}>
            Log Out
          </Text>
        </TouchableOpacity>

        <View style={{height:30}} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container:  {flex:1, backgroundColor:color.white},
  scroll:     {padding:16, paddingBottom:40, backgroundColor:'#F4F6FB'},
  banner: {
    flexDirection:'row', alignItems:'center',
    backgroundColor:color.white, borderRadius:16, padding:16,
    marginBottom:12, elevation:2,
  },
  bannerIcon: {
    width:66, height:66, borderRadius:33,
    backgroundColor:color.white_primary, alignItems:'center', justifyContent:'center',
  },
  verifiedRow: {flexDirection:'row', alignItems:'center', marginTop:4},
  alertBanner: {
    flexDirection:'row', alignItems:'center',
    backgroundColor:color.primary, borderRadius:14, padding:14,
    marginBottom:12, elevation:3,
  },
  statsRow:    {flexDirection:'row', gap:8, marginBottom:14},
  statBox: {
    flex:1, backgroundColor:color.white, borderRadius:12, padding:8,
    alignItems:'center', elevation:2, borderTopWidth:3,
  },
  // Savings card
  savingsCard: {
    backgroundColor:color.white, borderRadius:14, padding:14,
    marginBottom:14, elevation:2, borderLeftWidth:4, borderLeftColor:color.green,
  },
  savingsHeader: {flexDirection:'row', alignItems:'center', marginBottom:12},
  savingsCompare: {
    flexDirection:'row', alignItems:'center', justifyContent:'space-around',
    backgroundColor:'#F8F9FA', borderRadius:10, padding:12, marginBottom:10,
  },
  savingsCol:  {alignItems:'center'},
  savingsArrow:{alignItems:'center'},
  savingsBadge:{
    backgroundColor:color.green, borderRadius:10, padding:8,
    alignItems:'center', marginBottom:10,
  },
  feeRow:      {flexDirection:'row', justifyContent:'space-between'},
  feeItem:     {alignItems:'center', flex:1},
  actionsGrid: {flexDirection:'row', flexWrap:'wrap', gap:8, marginBottom:16},
  actionTile: {
    width:'30%', alignItems:'center', paddingVertical:14,
    borderRadius:12, borderWidth:1, borderColor:'rgba(0,0,0,0.06)',
  },
  sectionHeader: {
    flexDirection:'row', justifyContent:'space-between',
    alignItems:'center', marginBottom:10,
  },
  requestRow: {
    flexDirection:'row', alignItems:'center',
    backgroundColor:color.white, borderRadius:12, padding:12,
    marginBottom:8, elevation:2,
  },
  reqIcon: {width:38, height:38, borderRadius:19, alignItems:'center', justifyContent:'center'},
  statusChip: {paddingHorizontal:8, paddingVertical:3, borderRadius:8},
  postCTA: {
    flexDirection:'row', alignItems:'center',
    backgroundColor:color.white_primary, borderRadius:14,
    padding:16, borderWidth:1.5,
    borderColor:color.primary, borderStyle:'dashed',
    marginBottom:14,
  },
  benefitsCard: {
    backgroundColor:color.white, borderRadius:14, padding:14, marginBottom:14, elevation:2,
  },
  benefitRow: {flexDirection:'row', alignItems:'center', marginBottom:10},
  benefitIcon:{width:36, height:36, borderRadius:18, alignItems:'center', justifyContent:'center'},
  howCard: {backgroundColor:color.white, borderRadius:14, padding:14, marginBottom:14, elevation:2},
  howRow:  {flexDirection:'row', alignItems:'center', marginBottom:10},
  howDot: {
    width:32, height:32, borderRadius:16, borderWidth:1.5,
    alignItems:'center', justifyContent:'center',
  },
  privacyNote: {
    flexDirection:'row', alignItems:'flex-start',
    backgroundColor:'#E8F5E9', borderRadius:12, padding:12, marginBottom:14,
  },
  logoutBtn: {
    flexDirection:'row', alignItems:'center', justifyContent:'center',
    backgroundColor:color.white, borderRadius:14, padding:16,
    elevation:2, borderWidth:1.5, borderColor:color.red,
  },
});
