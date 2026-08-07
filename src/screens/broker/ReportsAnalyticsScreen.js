/**
 * ReportsAnalyticsScreen — Broker performance dashboard
 *
 * Data sources (mirrors the web CommissionDashboard + CommissionStats):
 *   GET /party-profiles/agency/stats           → placements, workers, requests
 *   GET /party-profiles/agency/stats-detailed  → extended pipeline breakdown
 *   GET /commission/stats?period=X             → earnings by period with breakdown
 *   GET /commission/orders/search              → recent commission events
 *   GET /party/brokers/:partyId/stats          → public rating + placements
 */
import React, {useCallback, useContext, useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator, Animated, Dimensions, RefreshControl,
  ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {scale} from 'react-native-size-matters';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {PartyContext} from '../../Hooks/useContext/PartyContext';
import {COMMISSION_URL, PARTY_URL} from '../../config/api';

const {width} = Dimensions.get('window');

const C = {
  primary:  '#4F46E5',
  navy:     '#1A1F5E',
  teal:     '#0EA5E9',
  green:    '#10B981',
  amber:    '#F59E0B',
  rose:     '#EF4444',
  purple:   '#8B5CF6',
  bg:       '#F1F5FB',
  card:     '#FFFFFF',
  text:     '#0F172A',
  muted:    '#64748B',
  border:   '#E2E8F0',
};

const PERIODS = [
  {key: 'daily',   label: 'Today'},
  {key: 'weekly',  label: 'Week'},
  {key: 'monthly', label: 'Month'},
];

// ── helpers ───────────────────────────────────────────────────────────────────
async function authHeaders() {
  const token = await AsyncStorage.getItem('userToken');
  return {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    ...(token ? {Authorization: `Bearer ${token}`} : {}),
  };
}

const fmt  = n => Number(n || 0).toLocaleString();
const fmtK = n => {
  const num = Number(n || 0);
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000)     return `${(num / 1_000).toFixed(1)}K`;
  return String(num);
};
const fmtDate = d => {
  try { return new Date(d).toLocaleDateString('en-ET', {day:'2-digit', month:'short'}); }
  catch { return '—'; }
};

// ── Sub-components ────────────────────────────────────────────────────────────

function StatCard({icon, iconColor, iconBg, label, value, sub, loading}) {
  return (
    <View style={[s.statCard, {borderTopColor: iconColor}]}>
      <View style={[s.statIconBox, {backgroundColor: iconBg}]}>
        <MaterialCommunityIcons name={icon} size={18} color={iconColor}/>
      </View>
      {loading
        ? <ActivityIndicator size="small" color={iconColor} style={{marginVertical: 6}}/>
        : <Text style={s.statValue}>{value ?? '—'}</Text>}
      <Text style={s.statLabel}>{label}</Text>
      {!!sub && <Text style={s.statSub}>{sub}</Text>}
    </View>
  );
}

function SectionHeader({icon, iconColor, title}) {
  return (
    <View style={s.sectionHeader}>
      <View style={[s.sectionDot, {backgroundColor: iconColor}]}/>
      <MaterialCommunityIcons name={icon} size={16} color={iconColor}/>
      <Text style={s.sectionTitle}>{title}</Text>
    </View>
  );
}

function BarRow({label, amount, total, currency, count}) {
  const pct = total > 0 ? Math.min(100, Math.round((amount / total) * 100)) : 0;
  const barW = Math.max(4, (width - 80) * pct / 100);
  return (
    <View style={s.barRow}>
      <View style={s.barMeta}>
        <Text style={s.barLabel}>{label}</Text>
        <Text style={s.barAmt}>{currency} {fmt(amount)}</Text>
      </View>
      <View style={s.barTrack}>
        <View style={[s.barFill, {width: barW}]}/>
      </View>
      <Text style={s.barPct}>{pct}% · {count} tx</Text>
    </View>
  );
}

function OrderRow({order}) {
  const statusColor =
    order.status === 'completed' ? C.green :
    order.status === 'pending'   ? C.amber : C.rose;
  const statusBg =
    order.status === 'completed' ? '#E6F7F0' :
    order.status === 'pending'   ? '#FFF7E6' : '#FEF2F2';
  return (
    <View style={s.orderRow}>
      <View style={[s.orderIcon, {backgroundColor: C.primary + '12'}]}>
        <MaterialCommunityIcons name="pound" size={14} color={C.primary}/>
      </View>
      <View style={s.orderInfo}>
        <Text style={s.orderId} numberOfLines={1}>{order.orderId || '—'}</Text>
        <Text style={s.orderDate}>{fmtDate(order.createdAt)}</Text>
      </View>
      <View style={{alignItems: 'flex-end', gap: 4}}>
        <Text style={s.orderAmt}>{order.currency || 'ETB'} {fmt(order.amount)}</Text>
        <View style={[s.statusChip, {backgroundColor: statusBg}]}>
          <Text style={[s.statusText, {color: statusColor}]}>{order.status}</Text>
        </View>
      </View>
    </View>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function ReportsAnalyticsScreen({navigation}) {
  const {userInfo}      = useContext(AuthContext);
  const {partyProfile}  = useContext(PartyContext);

  const [period,       setPeriod]       = useState('monthly');
  const [agencyStats,  setAgencyStats]  = useState(null);
  const [commStats,    setCommStats]    = useState(null);
  const [brokerStats,  setBrokerStats]  = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [refreshing,   setRefreshing]   = useState(false);
  const [periodLoading,setPeriodLoading]= useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  // ── Fetch agency stats + broker public stats (once) ───────────────────────
  const fetchAgencyData = useCallback(async () => {
    const h = await authHeaders();
    const partyId = partyProfile?.party_id || userInfo?.party_id || userInfo?._id || '';

    const [agRes, brkRes] = await Promise.allSettled([
      fetch(`${PARTY_URL}/party-profiles/agency/stats`, {headers: h}),
      partyId ? fetch(`${PARTY_URL}/party/brokers/${encodeURIComponent(partyId)}/stats`, {headers: h}) : Promise.resolve(null),
    ]);

    if (agRes.status === 'fulfilled' && agRes.value?.ok) {
      setAgencyStats(await agRes.value.json().catch(() => null));
    }
    if (brkRes.status === 'fulfilled' && brkRes.value?.ok) {
      setBrokerStats(await brkRes.value.json().catch(() => null));
    }
  }, [partyProfile, userInfo]);

  // ── Fetch commission stats by period ─────────────────────────────────────
  const fetchCommData = useCallback(async (p) => {
    setPeriodLoading(true);
    const h = await authHeaders();
    const [statsRes, ordersRes] = await Promise.allSettled([
      fetch(`${COMMISSION_URL}/commission/stats?period=${p}`, {headers: h}),
      fetch(`${COMMISSION_URL}/commission/orders/search`, {headers: h}),
    ]);

    if (statsRes.status === 'fulfilled' && statsRes.value?.ok) {
      setCommStats(await statsRes.value.json().catch(() => null));
    }
    if (ordersRes.status === 'fulfilled' && ordersRes.value?.ok) {
      const raw = await ordersRes.value.json().catch(() => null);
      const list = Array.isArray(raw) ? raw : raw?.orders || raw?.data || [];
      setRecentOrders(list.slice(0, 8));
    }
    setPeriodLoading(false);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    await Promise.allSettled([fetchAgencyData(), fetchCommData(period)]);
    setLoading(false);
    Animated.timing(fadeAnim, {toValue: 1, duration: 500, useNativeDriver: true}).start();
  }, [fetchAgencyData, fetchCommData, period]);

  useEffect(() => { loadAll(); }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.allSettled([fetchAgencyData(), fetchCommData(period)]);
    setRefreshing(false);
  }, [fetchAgencyData, fetchCommData, period]);

  const onPeriodChange = useCallback(async (p) => {
    setPeriod(p);
    await fetchCommData(p);
  }, [fetchCommData]);

  // ── Derived values ────────────────────────────────────────────────────────
  const totalWorkers     = agencyStats?.total_workers     ?? agencyStats?.employees_count  ?? 0;
  const activePlacements = agencyStats?.active_placements ?? agencyStats?.placements       ?? 0;
  const openRequests     = agencyStats?.open_requests     ?? agencyStats?.pending_requests ?? 0;
  const avgRating        = brokerStats?.average_rating    ?? agencyStats?.average_rating   ?? 0;
  const successfulPl     = brokerStats?.successful_placements ?? activePlacements;

  const totalAmount      = commStats?.totalAmount      ?? 0;
  const totalTx          = commStats?.totalCommissions ?? 0;
  const avgTx            = totalTx > 0 ? Math.round(totalAmount / totalTx) : 0;
  const currency         = commStats?.currency || 'ETB';
  const breakdown        = commStats?.breakdown || [];

  const paidOrders    = recentOrders.filter(o => o.status === 'completed').length;
  const pendingOrders = recentOrders.filter(o => o.status === 'pending').length;

  if (loading) {
    return (
      <View style={s.loadingRoot}>
        <ActivityIndicator size="large" color={C.primary}/>
        <Text style={s.loadingText}>Loading analytics…</Text>
      </View>
    );
  }

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor={C.navy} translucent={false}/>
      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[C.primary]}/>
        }>

        {/* ── Gradient header ── */}
        <LinearGradient colors={[C.navy, '#3D52D5', '#5B74F5']}
          start={{x:0,y:0}} end={{x:1,y:1}} style={s.hero}>
          <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()}>
            <MaterialCommunityIcons name="arrow-left" size={20} color="#fff"/>
          </TouchableOpacity>
          <View style={s.heroCenter}>
            <Text style={s.heroTitle}>Reports & Analytics</Text>
            <Text style={s.heroSub}>Your broker performance overview</Text>
          </View>
          <View style={{width: 40}}/>
        </LinearGradient>

        <Animated.View style={{opacity: fadeAnim, paddingHorizontal: 16}}>

          {/* ── Broker KPI strip ── */}
          <View style={s.kpiStrip}>
            {[
              {icon:'account-group-outline', iconColor:C.teal,   iconBg:'#E0F7FD', label:'Workers',    value: String(totalWorkers)},
              {icon:'briefcase-check-outline',iconColor:C.green,  iconBg:'#E6F7F0', label:'Placements', value: String(successfulPl)},
              {icon:'clipboard-list-outline', iconColor:C.amber,  iconBg:'#FFF7E6', label:'Requests',   value: String(openRequests)},
              {icon:'star-outline',           iconColor:C.purple, iconBg:'#F5F3FF', label:'Rating',
               value: avgRating > 0 ? Number(avgRating).toFixed(1) : '—'},
            ].map((item, i, arr) => (
              <React.Fragment key={item.label}>
                <StatCard {...item} loading={false}/>
                {i < arr.length - 1 && <View style={s.kpiDivider}/>}
              </React.Fragment>
            ))}
          </View>

          {/* ── Period selector ── */}
          <View style={s.periodRow}>
            {PERIODS.map(p => (
              <TouchableOpacity
                key={p.key}
                style={[s.periodBtn, period === p.key && s.periodBtnActive]}
                onPress={() => onPeriodChange(p.key)}
                activeOpacity={0.8}>
                <Text style={[s.periodBtnText, period === p.key && s.periodBtnTextActive]}>
                  {p.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* ── Earnings summary ── */}
          <SectionHeader icon="cash-multiple" iconColor={C.green} title="Earnings Summary"/>
          <View style={s.card}>
            {periodLoading ? (
              <ActivityIndicator color={C.primary} style={{margin: 20}}/>
            ) : (
              <>
                <View style={s.earningsHero}>
                  <View>
                    <Text style={s.earningsLabel}>Total Earned</Text>
                    <Text style={s.earningsValue}>{currency} {fmtK(totalAmount)}</Text>
                    <Text style={s.earningsSub}>{totalTx} commission events</Text>
                  </View>
                  <View style={s.earningsRight}>
                    <View style={s.earnMini}>
                      <Text style={s.earnMiniLabel}>Avg / tx</Text>
                      <Text style={[s.earnMiniVal, {color: C.green}]}>{currency} {fmt(avgTx)}</Text>
                    </View>
                    <View style={[s.earnMini, {borderLeftWidth: 1, borderLeftColor: C.border, paddingLeft: 14}]}>
                      <Text style={s.earnMiniLabel}>Paid</Text>
                      <Text style={[s.earnMiniVal, {color: C.green}]}>{paidOrders}</Text>
                    </View>
                    <View style={[s.earnMini, {borderLeftWidth: 1, borderLeftColor: C.border, paddingLeft: 14}]}>
                      <Text style={s.earnMiniLabel}>Pending</Text>
                      <Text style={[s.earnMiniVal, {color: C.amber}]}>{pendingOrders}</Text>
                    </View>
                  </View>
                </View>
              </>
            )}
          </View>

          {/* ── Revenue breakdown bar chart ── */}
          {breakdown.length > 0 && (
            <>
              <SectionHeader icon="chart-bar" iconColor={C.primary} title="Revenue Breakdown"/>
              <View style={s.card}>
                {breakdown.map((item, i) => (
                  <BarRow
                    key={i}
                    label={item.label}
                    amount={item.amount}
                    total={totalAmount}
                    currency={currency}
                    count={item.count}
                  />
                ))}
              </View>
            </>
          )}

          {/* ── Transaction count table ── */}
          {breakdown.length > 0 && (
            <>
              <SectionHeader icon="table" iconColor={C.purple} title="Transaction Breakdown"/>
              <View style={s.card}>
                <View style={s.tableHeader}>
                  <Text style={[s.tableCell, {flex: 2}]}>Category</Text>
                  <Text style={[s.tableCell, {flex: 1, textAlign: 'center'}]}>Count</Text>
                  <Text style={[s.tableCell, {flex: 2, textAlign: 'right'}]}>Amount</Text>
                </View>
                {breakdown.map((item, i) => (
                  <View key={i} style={[s.tableRow, i === breakdown.length - 1 && {borderBottomWidth: 0}]}>
                    <Text style={[s.tableCellVal, {flex: 2}]}>{item.label}</Text>
                    <Text style={[s.tableCellVal, {flex: 1, textAlign: 'center', color: C.primary}]}>{item.count}</Text>
                    <Text style={[s.tableCellVal, {flex: 2, textAlign: 'right', color: C.green, fontFamily: 'Nunito-Bold'}]}>
                      {currency} {fmt(item.amount)}
                    </Text>
                  </View>
                ))}
                {/* Total row */}
                <View style={[s.tableRow, {borderTopWidth: 1.5, borderTopColor: C.border, borderBottomWidth: 0, marginTop: 4}]}>
                  <Text style={[s.tableCellVal, {flex: 2, fontFamily: 'Nunito-Bold', color: C.text}]}>Total</Text>
                  <Text style={[s.tableCellVal, {flex: 1, textAlign: 'center', fontFamily: 'Nunito-Bold', color: C.primary}]}>{totalTx}</Text>
                  <Text style={[s.tableCellVal, {flex: 2, textAlign: 'right', fontFamily: 'Nunito-Bold', color: C.green}]}>
                    {currency} {fmt(totalAmount)}
                  </Text>
                </View>
              </View>
            </>
          )}

          {/* ── Recent commission orders ── */}
          <SectionHeader icon="history" iconColor={C.teal} title="Recent Commission Events"/>
          <View style={s.card}>
            {periodLoading ? (
              <ActivityIndicator color={C.primary} style={{margin: 20}}/>
            ) : recentOrders.length === 0 ? (
              <View style={s.emptyBox}>
                <MaterialCommunityIcons name="cash-remove" size={36} color={C.border}/>
                <Text style={s.emptyText}>No commission events yet</Text>
                <Text style={s.emptySub}>Complete placements to start earning</Text>
              </View>
            ) : (
              recentOrders.map((order, i) => (
                <React.Fragment key={order.orderId || i}>
                  <OrderRow order={order}/>
                  {i < recentOrders.length - 1 && <View style={s.rowDivider}/>}
                </React.Fragment>
              ))
            )}
            {recentOrders.length > 0 && (
              <TouchableOpacity
                style={s.viewAllBtn}
                onPress={() => navigation.navigate('broker-commissions')}>
                <Text style={s.viewAllText}>View all commissions</Text>
                <MaterialCommunityIcons name="arrow-right" size={14} color={C.primary}/>
              </TouchableOpacity>
            )}
          </View>

          {/* ── Quick actions ── */}
          <SectionHeader icon="lightning-bolt" iconColor={C.amber} title="Quick Actions"/>
          <View style={s.actionsCard}>
            {[
              {icon:'cash-check',           color:C.green,   bg:'#E6F7F0', label:'View Commissions',   sub:'All earned & pending', route:'broker-commissions'},
              {icon:'lock-outline',         color:C.amber,   bg:'#FFF7E6', label:'Escrow Status',      sub:'Track held payments',  route:'escrow-status'},
              {icon:'home-search-outline',  color:C.primary, bg:'#EEF2FF', label:'Browse Requests',    sub:'Find households',      route:'broker-requests'},
              {icon:'account-group-outline',color:C.teal,    bg:'#E0F7FD', label:'Manage Workers',     sub:'Your worker roster',   route:'my-domestic-workers'},
            ].map((item, i, arr) => (
              <React.Fragment key={item.label}>
                <TouchableOpacity style={s.actionRow} onPress={() => navigation.navigate(item.route)} activeOpacity={0.75}>
                  <View style={[s.actionIcon, {backgroundColor: item.bg}]}>
                    <MaterialCommunityIcons name={item.icon} size={20} color={item.color}/>
                  </View>
                  <View style={s.actionText}>
                    <Text style={s.actionLabel}>{item.label}</Text>
                    <Text style={s.actionSub}>{item.sub}</Text>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={18} color={C.border}/>
                </TouchableOpacity>
                {i < arr.length - 1 && <View style={s.rowDivider}/>}
              </React.Fragment>
            ))}
          </View>

          <View style={{height: 40}}/>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root:        {flex: 1, backgroundColor: C.bg},
  scroll:      {paddingBottom: 20},
  loadingRoot: {flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', gap: 12},
  loadingText: {fontFamily: 'Kanit-Regular', fontSize: scale(13), color: C.muted},

  // Hero
  hero: {
    paddingTop: 10, paddingBottom: 24, paddingHorizontal: 16,
    flexDirection: 'row', alignItems: 'center',
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  heroCenter: {flex: 1, alignItems: 'center'},
  heroTitle:  {fontFamily: 'Nunito-Bold', fontSize: scale(18), color: '#fff'},
  heroSub:    {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: 'rgba(255,255,255,0.75)', marginTop: 2},

  // KPI strip
  kpiStrip: {
    flexDirection: 'row', backgroundColor: C.card,
    borderRadius: 16, marginTop: 16, marginBottom: 16,
    elevation: 4, shadowColor: '#000', shadowOpacity: 0.08,
    shadowOffset: {width: 0, height: 3}, shadowRadius: 8,
    overflow: 'hidden',
  },
  kpiDivider: {width: 1, backgroundColor: C.border, marginVertical: 10},
  statCard: {
    flex: 1, alignItems: 'center', paddingVertical: 14,
    borderTopWidth: 3,
  },
  statIconBox: {
    width: 34, height: 34, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center', marginBottom: 6,
  },
  statValue: {fontFamily: 'Nunito-Bold', fontSize: scale(16), color: C.text, marginBottom: 2},
  statLabel: {fontFamily: 'Kanit-Regular', fontSize: scale(9), color: C.muted, textAlign: 'center'},
  statSub:   {fontFamily: 'Kanit-Regular', fontSize: scale(8), color: C.muted},

  // Period selector
  periodRow: {flexDirection: 'row', gap: 8, marginBottom: 16},
  periodBtn: {
    flex: 1, paddingVertical: 9, borderRadius: 12,
    backgroundColor: C.card, alignItems: 'center',
    borderWidth: 1.5, borderColor: C.border,
    elevation: 1,
  },
  periodBtnActive:    {backgroundColor: C.primary, borderColor: C.primary},
  periodBtnText:      {fontFamily: 'Nunito-Bold', fontSize: scale(12), color: C.muted},
  periodBtnTextActive:{color: '#fff'},

  // Section header
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center',
    gap: 8, marginTop: 4, marginBottom: 10,
  },
  sectionDot:   {width: 7, height: 7, borderRadius: 4},
  sectionTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: C.text},

  // Card
  card: {
    backgroundColor: C.card, borderRadius: 16, padding: 16,
    marginBottom: 16, elevation: 2,
    shadowColor: '#000', shadowOpacity: 0.05,
    shadowOffset: {width: 0, height: 2}, shadowRadius: 6,
  },

  // Earnings hero
  earningsHero:  {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end'},
  earningsLabel: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: C.muted, marginBottom: 4},
  earningsValue: {fontFamily: 'Nunito-Bold', fontSize: scale(28), color: C.green},
  earningsSub:   {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: C.muted, marginTop: 2},
  earningsRight: {flexDirection: 'row', alignItems: 'center', gap: 14},
  earnMini:      {alignItems: 'flex-end'},
  earnMiniLabel: {fontFamily: 'Kanit-Regular', fontSize: scale(9), color: C.muted},
  earnMiniVal:   {fontFamily: 'Nunito-Bold', fontSize: scale(14)},

  // Bar chart
  barRow:    {marginBottom: 14},
  barMeta:   {flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5},
  barLabel:  {fontFamily: 'Nunito-Bold', fontSize: scale(12), color: C.text},
  barAmt:    {fontFamily: 'Nunito-Bold', fontSize: scale(12), color: C.primary},
  barTrack:  {height: 8, backgroundColor: C.border, borderRadius: 4, overflow: 'hidden', marginBottom: 3},
  barFill:   {height: 8, backgroundColor: C.primary, borderRadius: 4},
  barPct:    {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: C.muted},

  // Table
  tableHeader: {
    flexDirection: 'row', paddingBottom: 8,
    borderBottomWidth: 1, borderBottomColor: C.border, marginBottom: 4,
  },
  tableCell:    {fontFamily: 'Nunito-Bold', fontSize: scale(10), color: C.muted, textTransform: 'uppercase', letterSpacing: 0.5},
  tableRow:     {flexDirection: 'row', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F8FAFC'},
  tableCellVal: {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: C.text},

  // Order rows
  orderRow:  {flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 10},
  orderIcon: {width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center'},
  orderInfo: {flex: 1},
  orderId:   {fontFamily: 'Nunito-Bold', fontSize: scale(12), color: C.text},
  orderDate: {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: C.muted, marginTop: 1},
  orderAmt:  {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: C.text},
  statusChip:{paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8},
  statusText:{fontFamily: 'Nunito-Bold', fontSize: scale(9), textTransform: 'capitalize'},

  rowDivider: {height: 1, backgroundColor: '#F8FAFC'},

  viewAllBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 5, marginTop: 12, paddingTop: 12,
    borderTopWidth: 1, borderTopColor: C.border,
  },
  viewAllText: {fontFamily: 'Nunito-Bold', fontSize: scale(12), color: C.primary},

  // Actions
  actionsCard: {
    backgroundColor: C.card, borderRadius: 16, overflow: 'hidden',
    marginBottom: 16, elevation: 2,
    shadowColor: '#000', shadowOpacity: 0.05,
    shadowOffset: {width: 0, height: 2}, shadowRadius: 6,
  },
  actionRow:  {flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12},
  actionIcon: {width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center'},
  actionText: {flex: 1},
  actionLabel:{fontFamily: 'Nunito-Bold', fontSize: scale(13), color: C.text},
  actionSub:  {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: C.muted, marginTop: 1},

  // Empty
  emptyBox:  {alignItems: 'center', justifyContent: 'center', padding: 30, gap: 6},
  emptyText: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: C.muted},
  emptySub:  {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: C.border},
});
