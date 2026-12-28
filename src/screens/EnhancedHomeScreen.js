/**
 * EnhancedHomeScreen — Broker Dashboard
 * All data is live from:
 *   party.besewonline.com  → /party-profiles/agency/stats, /household-requests/available
 *   commission.besewonline.com → /broker/commissions
 */
import React, {useState, useRef, useEffect, useContext, useCallback} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  StatusBar, Animated, RefreshControl, Dimensions, Platform,
  ActivityIndicator, Image,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {scale} from 'react-native-size-matters';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {AuthContext} from '../Hooks/useContext/AuthContext';
import {PartyContext, resolvePartyPhotoUrl} from '../Hooks/useContext/PartyContext';
import {useLocalization} from '../Hooks/useContext/Preference';
import {PARTY_URL, COMMISSION_URL} from '../config/api';

const {width} = Dimensions.get('window');
const STATUS_H = Platform.OS === 'android' ? (StatusBar.currentHeight || 24) : 44;

// ─── colour tokens ────────────────────────────────────────────────────────────
const C = {
  primary: '#4F46E5', primary2: '#7C3AED', teal: '#0EA5E9',
  green: '#10B981', amber: '#F59E0B', rose: '#EF4444', purple: '#8B5CF6',
  bg: '#F1F5FB', card: '#FFFFFF', text: '#0F172A', muted: '#64748B', border: '#E2E8F0',
};

const URGENCY = {
  urgent: {bg:'#FEF2F2', text:'#EF4444', label:'Urgent'},
  high:   {bg:'#FFFBEB', text:'#F59E0B', label:'High'},
  medium: {bg:'#EFF6FF', text:'#3B82F6', label:'Medium'},
  low:    {bg:'#F0FDF4', text:'#10B981', label:'Low'},
};

const TYPE_ICON = {
  housekeeping:'home-outline', childcare:'baby-face-outline', eldercare:'human-cane',
  cooking:'pot-steam-outline', cleaning:'broom', gardening:'flower-outline',
  security:'shield-outline', driver:'car-outline', general:'briefcase-outline',
};

function timeAgo(ts) {
  const m = Math.floor((Date.now() - new Date(ts).getTime()) / 60000);
  if (m < 1)    return 'Just now';
  if (m < 60)   return `${m}m ago`;
  if (m < 1440) return `${Math.floor(m / 60)}h ago`;
  return `${Math.floor(m / 1440)}d ago`;
}

// ─── helpers ──────────────────────────────────────────────────────────────────
async function authHeaders() {
  const token = await AsyncStorage.getItem('userToken');
  return {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    ...(token ? {Authorization: `Bearer ${token}`} : {}),
  };
}

// ─── sub-components ───────────────────────────────────────────────────────────
function MetricCard({icon, label, value, accent, onPress, loading}) {
  return (
    <TouchableOpacity style={[s.metricCard, {borderTopColor: accent}]} onPress={onPress} activeOpacity={0.75}>
      <View style={[s.metricIconBox, {backgroundColor: accent + '18'}]}>
        <MaterialCommunityIcons name={icon} size={20} color={accent}/>
      </View>
      {loading
        ? <ActivityIndicator size="small" color={accent} style={{marginVertical: 4}}/>
        : <Text style={s.metricValue}>{value}</Text>
      }
      <Text style={s.metricLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

function RequestCard({item, onPress}) {
  const urg  = URGENCY[item.urgency || item.priority] || URGENCY.low;
  const type = item.job_type || item.service_type || 'general';
  const title = item.title || item.job_type || 'Household Request';
  const location = [item.subcity, item.region].filter(Boolean).join(', ') || item.location || '—';
  const budget = item.salary_budget
    ? `${Number(item.salary_budget).toLocaleString()} ETB/mo`
    : item.budget || '—';
  const ts = item.created_at || item.createdAt || item.timestamp || Date.now();

  return (
    <TouchableOpacity style={s.reqCard} onPress={() => onPress(item)} activeOpacity={0.8}>
      <View style={s.reqCardTop}>
        <View style={[s.reqTypeBox, {backgroundColor: C.primary + '12'}]}>
          <MaterialCommunityIcons name={TYPE_ICON[type] || 'briefcase-outline'} size={20} color={C.primary}/>
        </View>
        <View style={[s.urgencyPill, {backgroundColor: urg.bg}]}>
          <Text style={[s.urgencyText, {color: urg.text}]}>{urg.label}</Text>
        </View>
      </View>
      <Text style={s.reqTitle} numberOfLines={2}>{title}</Text>
      <View style={s.reqMeta}>
        <MaterialCommunityIcons name="map-marker-outline" size={12} color={C.muted}/>
        <Text style={s.reqMetaText} numberOfLines={1}>{location}</Text>
      </View>
      <View style={s.reqFooter}>
        <Text style={s.reqBudget}>{budget}</Text>
        <Text style={s.reqTime}>{timeAgo(ts)}</Text>
      </View>
    </TouchableOpacity>
  );
}

function ActionRow({icon, iconBg, iconColor, title, subtitle, onPress}) {
  return (
    <TouchableOpacity style={s.actionRow} onPress={onPress} activeOpacity={0.75}>
      <View style={[s.actionIconBox, {backgroundColor: iconBg}]}>
        <MaterialCommunityIcons name={icon} size={20} color={iconColor}/>
      </View>
      <View style={s.actionText}>
        <Text style={s.actionTitle}>{title}</Text>
        {subtitle ? <Text style={s.actionSub}>{subtitle}</Text> : null}
      </View>
      <MaterialCommunityIcons name="chevron-right" size={18} color={C.border}/>
    </TouchableOpacity>
  );
}

// ─── main screen ──────────────────────────────────────────────────────────────
export default function EnhancedHomeScreen({navigation}) {
  const {userInfo}     = useContext(AuthContext);
  const {partyProfile, companyProfile, getMyPartyProfile} = useContext(PartyContext);
  const {translate}    = useLocalization();

  const [refreshing,   setRefreshing]   = useState(false);
  const [requests,     setRequests]     = useState([]);
  const [statsLoading, setStatsLoading] = useState(true);
  const [reqLoading,   setReqLoading]   = useState(true);
  const [stats, setStats] = useState({
    candidates: '—', placements: '—', requests: '—', earnings: '—',
  });

  const heroAnim  = useRef(new Animated.Value(0)).current;
  const cardsAnim = useRef(new Animated.Value(30)).current;

  // ── data fetchers ──────────────────────────────────────────────────────────

  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const h = await authHeaders();

      // 1. Candidate count — use /domestic-workers/search filtered by broker_party_id
      //    (same source as "My Workers" tab which already shows data correctly)
      let candidateCount = '—';
      let placementCount = '—';
      let requestCount   = '—';
      let earningsStr    = '—';

      try {
        const partyId = await AsyncStorage.getItem('partyId');
        const dwRes = await fetch(`${PARTY_URL}/domestic-workers/search`, {headers: h});
        if (dwRes.ok) {
          const dwData = await dwRes.json();
          const allWorkers = Array.isArray(dwData) ? dwData
            : dwData?.data ?? dwData?.workers ?? [];
          // Filter to only this broker's workers — same logic as getBrokerWorkers()
          const myWorkers = partyId
            ? allWorkers.filter(w => w.broker_party_id === partyId)
            : allWorkers;
          candidateCount = String(myWorkers.length);

          // Placements = workers currently assigned/placed with a household
          const placed = myWorkers.filter(
            w => ['assigned', 'active', 'placed'].includes((w.availability_status || '').toLowerCase()),
          ).length;
          placementCount = String(placed);
        }
      } catch (_) {}

      // 2. Open household requests count
      try {
        const reqRes = await fetch(`${PARTY_URL}/household-requests/available`, {headers: h});
        if (reqRes.ok) {
          const reqData = await reqRes.json();
          const reqList = Array.isArray(reqData) ? reqData
            : reqData?.data ?? reqData?.requests ?? reqData?.items ?? [];
          requestCount = String(reqList.length);
        }
      } catch (_) {}

      // 3. ETB Earned — broker escrow summary from commission-service
      try {
        const partyId = await AsyncStorage.getItem('partyId');
        if (partyId) {
          const escrowRes = await fetch(
            `${COMMISSION_URL}/escrow/broker/${encodeURIComponent(partyId)}/summary`,
            {headers: h},
          );
          if (escrowRes.ok) {
            const escrowData = await escrowRes.json();
            const total = Number(escrowData?.totalEarned ?? escrowData?.total_earned ?? 0);
            earningsStr = total > 0
              ? total >= 1000 ? `${(total / 1000).toFixed(1)}K` : String(total)
              : '0';
          } else {
            // Fallback: list broker escrows and sum RELEASED amounts
            const listRes = await fetch(
              `${COMMISSION_URL}/escrow/broker/${encodeURIComponent(partyId)}`,
              {headers: h},
            );
            if (listRes.ok) {
              const listData = await listRes.json();
              const escrows = Array.isArray(listData?.escrows) ? listData.escrows
                : Array.isArray(listData) ? listData : [];
              const released = escrows.filter(
                e => (e.status || '').includes('RELEASED'),
              );
              const total = released.reduce(
                (sum, e) => sum + Number(e.brokerCommission ?? e.broker_commission ?? e.amount ?? 0), 0,
              );
              earningsStr = total > 0
                ? total >= 1000 ? `${(total / 1000).toFixed(1)}K` : String(total)
                : '0';
            }
          }
        }
      } catch (_) {}

      setStats({
        candidates: candidateCount,
        placements:  placementCount,
        requests:    requestCount,
        earnings:    earningsStr,
      });
    } catch (_) {}
    setStatsLoading(false);
  }, []);

  const fetchRequests = useCallback(async () => {
    setReqLoading(true);
    try {
      const h = await authHeaders();
      const res = await fetch(`${PARTY_URL}/household-requests/available`, {headers: h});
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data
          : data?.data ?? data?.requests ?? data?.items ?? [];
        setRequests(list.slice(0, 10)); // show up to 10
      }
    } catch (_) {}
    setReqLoading(false);
  }, []);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(heroAnim,  {toValue: 1, duration: 600, useNativeDriver: true}),
      Animated.timing(cardsAnim, {toValue: 0, duration: 700, delay: 150, useNativeDriver: true}),
    ]).start();
    fetchStats();
    fetchRequests();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([fetchStats(), fetchRequests(), getMyPartyProfile()]);
    setRefreshing(false);
  }, [fetchStats, fetchRequests, getMyPartyProfile]);

  // ── derived ────────────────────────────────────────────────────────────────
  const name     = partyProfile?.name || userInfo?.profile_name || userInfo?.agency_name || 'Broker';
  const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  // Try every possible photo field across partyProfile, companyProfile and userInfo
  const rawPhoto =
    partyProfile?.photo || partyProfile?.profilePicture || partyProfile?.profile_picture ||
    partyProfile?.avatar || partyProfile?.image ||
    userInfo?.profilePicture || userInfo?.profile_picture ||
    userInfo?.photo || userInfo?.avatar ||
    companyProfile?.logo || companyProfile?.photo || null;
  const photoUri = resolvePartyPhotoUrl(rawPhoto) || (typeof rawPhoto === 'string' && rawPhoto.startsWith('http') ? rawPhoto : null);
  const [imgError, setImgError] = useState(false);

  const hour = new Date().getHours();
  const greetingKey = hour < 12 ? 'good_morning' : hour < 17 ? 'good_afternoon' : 'good_evening';
  const greeting = translate(`home_page.${greetingKey}`);

  const onRequestPress = (req) => {
    navigation.navigate('broker-req-home');
  };

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor="#3730A3" translucent/>

      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing} onRefresh={onRefresh}
            colors={[C.primary]} tintColor={C.primary}/>
        }>

        {/* ── Hero ─────────────────────────────────────────────────────── */}
        <LinearGradient
          colors={['#3730A3', '#4F46E5', '#6D5FFA']}
          start={{x: 0, y: 0}} end={{x: 1, y: 1}}
          style={s.hero}>

          <View style={s.circle1}/>
          <View style={s.circle2}/>

          {/* top bar */}
          <Animated.View style={[s.heroBar, {opacity: heroAnim, paddingTop: STATUS_H + 8}]}>
            {/* Avatar */}
            <TouchableOpacity
              style={s.avatarBtn}
              onPress={() => navigation.getParent()?.navigate('broker-acc-tab')}
              activeOpacity={0.85}>
              {photoUri && !imgError ? (
                <Image
                  source={{uri: photoUri}}
                  style={s.avatarImg}
                  onError={() => setImgError(true)}/>
              ) : (
                <View style={s.avatarFallback}>
                  <Text style={s.avatarInitials}>{initials}</Text>
                </View>
              )}
              {/* online dot */}
              <View style={s.avatarDot}/>
            </TouchableOpacity>

            {/* Greeting + name */}
            <View style={s.heroTextBlock}>
              <Text style={s.heroGreeting}>{greeting} 👋</Text>
              <Text style={s.heroName} numberOfLines={1}>{name}</Text>
            </View>

            {/* Bell */}
            <TouchableOpacity
              style={s.notifBtn}
              onPress={() => navigation.navigate('broker-req-home')}>
              <MaterialCommunityIcons name="bell-outline" size={22} color="#fff"/>
              {requests.length > 0 && (
                <View style={s.notifBadge}>
                  <Text style={s.notifBadgeText}>{requests.length > 9 ? '9+' : requests.length}</Text>
                </View>
              )}
            </TouchableOpacity>
          </Animated.View>

          {/* date + location chips */}
          <Animated.View style={[s.heroChips, {opacity: heroAnim}]}>
            <View style={s.heroChip}>
              <MaterialCommunityIcons name="calendar-today" size={13} color="rgba(255,255,255,0.8)"/>
              <Text style={s.heroChipText}>
                {new Date().toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'})}
              </Text>
            </View>
            {(partyProfile?.region || partyProfile?.city || userInfo?.region) && (
              <View style={s.heroChip}>
                <MaterialCommunityIcons name="map-marker-outline" size={13} color="rgba(255,255,255,0.8)"/>
                <Text style={s.heroChipText}>
                  {partyProfile?.city || partyProfile?.region || userInfo?.region}
                </Text>
              </View>
            )}
          </Animated.View>

          {/* metrics strip */}
          <Animated.View style={[s.metricsStrip, {transform:[{translateY: cardsAnim}], opacity: heroAnim}]}>
            <MetricCard
              icon="account-group-outline" label={translate('home_page.candidates')}
              value={stats.candidates} accent={C.teal}
              loading={statsLoading}
              onPress={() => navigation.navigate('my-domestic-workers')}/>
            <View style={s.metricDivider}/>
            <MetricCard
              icon="briefcase-check-outline" label={translate('home_page.placements')}
              value={stats.placements} accent={C.green}
              loading={statsLoading}
              onPress={() => navigation.navigate('broker-req-home')}/>
            <View style={s.metricDivider}/>
            <MetricCard
              icon="clipboard-list-outline" label={translate('home_page.requests')}
              value={stats.requests} accent={C.amber}
              loading={statsLoading}
              onPress={() => navigation.navigate('broker-req-home')}/>
            <View style={s.metricDivider}/>
            <MetricCard
              icon="cash-multiple" label={translate('home_page.etb_earned')}
              value={stats.earnings} accent={C.purple}
              loading={statsLoading}
              onPress={() => navigation.navigate('broker-commissions')}/>
          </Animated.View>
        </LinearGradient>

        {/* ── Live HH Requests ─────────────────────────────────────────── */}
        <Animated.View style={[s.section, {transform:[{translateY: cardsAnim}], opacity: heroAnim}]}>
          <View style={s.sectionHeader}>
            <View style={s.sectionTitleRow}>
              <View style={[s.sectionDot, {backgroundColor: C.rose}]}/>
              <Text style={s.sectionTitle}>{translate('home_page.live_hh_requests')}</Text>
            </View>
            <TouchableOpacity
              onPress={() => navigation.navigate('broker-req-home')}>
              <Text style={s.seeAllText}>{translate('home_page.see_all')}</Text>
              <MaterialCommunityIcons name="arrow-right" size={14} color={C.primary}/>
            </TouchableOpacity>
          </View>

          {reqLoading ? (
            <View style={s.loadingBox}>
              <ActivityIndicator color={C.primary}/>
              <Text style={s.loadingText}>{translate('home_page.loading_requests')}</Text>
            </View>
          ) : requests.length === 0 ? (
            <View style={s.emptyBox}>
              <MaterialCommunityIcons name="home-search-outline" size={36} color={C.border}/>
              <Text style={s.emptyText}>{translate('home_page.no_open_requests')}</Text>
              <Text style={s.emptySubText}>Pull down to refresh</Text>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={s.reqRow}>
              {requests.map((item, i) => (
                <RequestCard key={item._id || item.id || i} item={item} onPress={onRequestPress}/>
              ))}
            </ScrollView>
          )}
        </Animated.View>

        {/* ── Quick Actions ─────────────────────────────────────────────── */}
        <Animated.View style={[s.section, {transform:[{translateY: cardsAnim}], opacity: heroAnim}]}>
          <View style={s.sectionHeader}>
            <View style={s.sectionTitleRow}>
              <View style={[s.sectionDot, {backgroundColor: C.primary}]}/>
              <Text style={s.sectionTitle}>{translate('home_page.quick_actions')}</Text>
            </View>
          </View>
          <View style={s.actionsCard}>
            <ActionRow
              icon="account-plus-outline" iconBg="#EFF6FF" iconColor="#3B82F6"
              title={translate('home_page.register_candidate')} subtitle={translate('home_page.add_domestic_worker')}
              onPress={() => navigation.navigate('register-domestic-worker')}/>
            <View style={s.rowDivider}/>
            <ActionRow
              icon="home-search-outline" iconBg="#FFF7ED" iconColor={C.amber}
              title={translate('home_page.browse_hh_requests')} subtitle={translate('home_page.see_open_requests')}
              onPress={() => navigation.navigate('broker-req-home')}/>
            <View style={s.rowDivider}/>
            <ActionRow
              icon="account-group-outline" iconBg="#F0FDF4" iconColor={C.green}
              title={translate('home_page.my_workers')} subtitle={translate('home_page.view_manage_workers')}
              onPress={() => navigation.navigate('my-domestic-workers')}/>
            <View style={s.rowDivider}/>
            <ActionRow
              icon="chart-bar-stacked" iconBg="#F5F3FF" iconColor={C.purple}
              title={translate('home_page.reports_analytics')} subtitle={translate('home_page.performance_earnings')}
              onPress={() => navigation.navigate('reports-analytics')}/>
          </View>
        </Animated.View>

        <View style={{height: 100}}/>
      </ScrollView>
    </View>
  );
}
// ─── styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root:   {flex: 1, backgroundColor: C.bg},
  scroll: {paddingBottom: 20},

  // Hero
  hero:    {paddingBottom: 36, overflow: 'hidden'},
  circle1: {
    position:'absolute', width:200, height:200, borderRadius:100,
    backgroundColor:'rgba(255,255,255,0.06)', top:-60, right:-60,
  },
  circle2: {
    position:'absolute', width:140, height:140, borderRadius:70,
    backgroundColor:'rgba(255,255,255,0.05)', bottom:20, left:-40,
  },
  heroBar: {
    flexDirection:'row', justifyContent:'space-between', alignItems:'center',
    paddingHorizontal:20, marginBottom:12,
  },
  heroGreeting: {
    fontSize:scale(13), color:'rgba(255,255,255,0.8)',
    fontFamily:'Kanit-Regular', marginBottom:2,
  },
  heroName: {
    fontSize:scale(20), color:'#fff',
    fontFamily:'Nunito-Bold', letterSpacing:-0.3,
  },
  heroTextBlock: {flex:1, marginHorizontal:12},

  // Avatar
  avatarBtn: {position:'relative'},
  avatarImg: {
    width:52, height:52, borderRadius:26,
    borderWidth:2.5, borderColor:'rgba(255,255,255,0.7)',
  },
  avatarFallback: {
    width:52, height:52, borderRadius:26,
    backgroundColor:'rgba(255,255,255,0.25)',
    borderWidth:2.5, borderColor:'rgba(255,255,255,0.6)',
    alignItems:'center', justifyContent:'center',
  },
  avatarInitials: {
    fontSize:scale(17), fontFamily:'Nunito-Bold', color:'#fff',
    letterSpacing:0.5,
  },
  avatarDot: {
    position:'absolute', bottom:1, right:1,
    width:13, height:13, borderRadius:7,
    backgroundColor:'#34D399',
    borderWidth:2, borderColor:'#4F46E5',
  },
  notifBtn: {
    width:42, height:42, borderRadius:21,
    backgroundColor:'rgba(255,255,255,0.15)',
    alignItems:'center', justifyContent:'center',
  },
  notifBadge: {
    position:'absolute', top:-2, right:-2,
    backgroundColor:C.rose, borderRadius:9, minWidth:18, height:18,
    alignItems:'center', justifyContent:'center',
    borderWidth:2, borderColor:'#4F46E5',
  },
  notifBadgeText: {color:'#fff', fontSize:9, fontFamily:'Nunito-Bold'},

  heroChips: {flexDirection:'row', paddingHorizontal:20, gap:10, marginBottom:20},
  heroChip:  {
    flexDirection:'row', alignItems:'center', gap:5,
    backgroundColor:'rgba(255,255,255,0.12)',
    paddingHorizontal:10, paddingVertical:4, borderRadius:20,
  },
  heroChipText: {
    fontSize:scale(11), color:'rgba(255,255,255,0.85)', fontFamily:'Kanit-Regular',
  },

  // Metrics strip
  metricsStrip: {
    flexDirection:'row', alignItems:'center',
    marginHorizontal:16, backgroundColor:'#fff',
    borderRadius:18, paddingVertical:6,
    elevation:8, shadowColor:'#1E1B4B',
    shadowOpacity:0.15, shadowOffset:{width:0, height:4}, shadowRadius:12,
  },
  metricCard: {
    flex:1, alignItems:'center', paddingVertical:12,
    borderTopWidth:3, borderTopLeftRadius:4, borderTopRightRadius:4,
  },
  metricIconBox: {
    width:36, height:36, borderRadius:10,
    alignItems:'center', justifyContent:'center', marginBottom:6,
  },
  metricValue: {
    fontSize:scale(16), fontFamily:'Nunito-Bold', color:C.text, marginBottom:2,
  },
  metricLabel: {
    fontSize:scale(9), fontFamily:'Kanit-Regular', color:C.muted, textAlign:'center',
  },
  metricDivider: {width:1, height:40, backgroundColor:C.border},

  // Sections
  section:        {marginTop:20, paddingHorizontal:16},
  sectionHeader:  {flexDirection:'row', justifyContent:'space-between', alignItems:'center', marginBottom:14},
  sectionTitleRow:{flexDirection:'row', alignItems:'center', gap:7},
  sectionDot:     {width:8, height:8, borderRadius:4},
  sectionTitle:   {fontSize:scale(14), fontFamily:'Nunito-Bold', color:C.text, letterSpacing:0.2},
  seeAllBtn:      {flexDirection:'row', alignItems:'center', gap:3},
  seeAllText:     {fontSize:scale(12), fontFamily:'Nunito-Bold', color:C.primary},

  // Loading / empty states
  loadingBox: {
    height:140, alignItems:'center', justifyContent:'center', gap:8,
    backgroundColor:C.card, borderRadius:16,
  },
  loadingText: {fontSize:scale(12), color:C.muted, fontFamily:'Kanit-Regular'},
  emptyBox: {
    height:140, alignItems:'center', justifyContent:'center', gap:4,
    backgroundColor:C.card, borderRadius:16,
  },
  emptyText:    {fontSize:scale(13), color:C.muted, fontFamily:'Nunito-Bold', marginTop:4},
  emptySubText: {fontSize:scale(11), color:C.border, fontFamily:'Kanit-Regular'},

  // Request cards
  reqRow:  {paddingRight:4, gap:12},
  reqCard: {
    width:width * 0.58, backgroundColor:C.card, borderRadius:16,
    padding:14, elevation:3, shadowColor:'#000',
    shadowOpacity:0.07, shadowOffset:{width:0, height:2}, shadowRadius:6,
  },
  reqCardTop: {
    flexDirection:'row', justifyContent:'space-between',
    alignItems:'center', marginBottom:10,
  },
  reqTypeBox:   {width:38, height:38, borderRadius:11, alignItems:'center', justifyContent:'center'},
  urgencyPill:  {paddingHorizontal:8, paddingVertical:3, borderRadius:10},
  urgencyText:  {fontSize:scale(9), fontFamily:'Nunito-Bold', textTransform:'uppercase'},
  reqTitle:     {fontSize:scale(13), fontFamily:'Nunito-Bold', color:C.text, marginBottom:7, lineHeight:18},
  reqMeta:      {flexDirection:'row', alignItems:'center', gap:4, marginBottom:10},
  reqMetaText:  {fontSize:scale(11), color:C.muted, fontFamily:'Kanit-Regular', flex:1},
  reqFooter:    {flexDirection:'row', justifyContent:'space-between', alignItems:'center'},
  reqBudget:    {fontSize:scale(12), fontFamily:'Nunito-Bold', color:C.green},
  reqTime:      {fontSize:scale(10), color:C.muted, fontFamily:'Kanit-Regular'},

  // Actions card
  actionsCard: {
    backgroundColor:C.card, borderRadius:16, overflow:'hidden',
    elevation:2, shadowColor:'#000', shadowOpacity:0.05,
    shadowOffset:{width:0, height:2}, shadowRadius:5,
  },
  actionRow:    {flexDirection:'row', alignItems:'center', paddingHorizontal:16, paddingVertical:13},
  actionIconBox:{width:40, height:40, borderRadius:12, alignItems:'center', justifyContent:'center', marginRight:14},
  actionText:   {flex:1},
  actionTitle:  {fontSize:scale(13), fontFamily:'Nunito-Bold', color:C.text, marginBottom:2},
  actionSub:    {fontSize:scale(11), fontFamily:'Kanit-Regular', color:C.muted},
  rowDivider:   {height:1, backgroundColor:'#F8FAFC', marginHorizontal:16},
});
