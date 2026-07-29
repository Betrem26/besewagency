/**
 * Commissions screen — Broker & Agent
 * Live API: GET /broker/commissions  (Party Service)
 * Falls back to local summary when API unavailable.
 */
import React, {useCallback, useContext, useEffect, useState} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, RefreshControl, StatusBar,
} from 'react-native';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {color, textStyles} from '../../../styles/Styles';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import {JobRequestContext} from '../../../Hooks/useContext/JobRequestContext';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';

// ── Status colours ─────────────────────────────────────────────────────────────
const STATUS = {
  paid:    {label: 'Paid',    color: '#0E9F6E', bg: '#E6F7F0', icon: 'check-circle-outline'},
  pending: {label: 'Pending', color: '#D97706', bg: '#FFF7E6', icon: 'clock-outline'},
  overdue: {label: 'Overdue', color: '#C62828', bg: '#FDECEC', icon: 'alert-circle-outline'},
  default: {label: 'Unknown', color: '#6B7280', bg: '#F3F4F6', icon: 'help-circle-outline'},
};

const statusOf = s => STATUS[String(s || '').toLowerCase()] || STATUS.default;

// ── Normalise a raw commission record from Party API ───────────────────────────
const normalise = raw => ({
  id:           raw._id || raw.id || String(Math.random()),
  status:       String(raw.status || 'pending').toLowerCase(),
  amount:       Number(raw.amount || raw.commission_amount || raw.value || 0),
  currency:     raw.currency || 'ETB',
  date:         raw.date || raw.created_at || raw.placement_date || '',
  worker_name:  raw.worker_name || raw.candidate_name || raw.worker_ref || '—',
  household:    raw.household_name || raw.client_name || '—',
  payment_ref:  raw.payment_ref || raw.reference || '',
  description:  raw.description || raw.notes || '',
  placement_id: raw.placement_id || raw.request_id || '',
});

// ── Friendly date ──────────────────────────────────────────────────────────────
const fmtDate = raw => {
  if (!raw) return '—';
  try {
    return new Date(raw).toLocaleDateString('en-ET', {
      day: '2-digit', month: 'short', year: 'numeric',
    });
  } catch { return String(raw); }
};

// ── Commission card ────────────────────────────────────────────────────────────
function CommCard({item, onPress}) {
  const st = statusOf(item.status);
  return (
    <TouchableOpacity style={s.card} onPress={onPress} activeOpacity={0.88}>
      <View style={s.cardTop}>
        <View style={[s.iconWrap, {backgroundColor: st.bg}]}>
          <MaterialCommunityIcons name={st.icon} size={22} color={st.color} />
        </View>
        <View style={{flex: 1, marginLeft: 12}}>
          <Text style={s.worker} numberOfLines={1}>{item.worker_name}</Text>
          <Text style={s.hh}    numberOfLines={1}>{item.household}</Text>
          <Text style={s.date}>{fmtDate(item.date)}</Text>
        </View>
        <View style={{alignItems: 'flex-end', gap: 4}}>
          <Text style={[s.amount, {color: st.color}]}>
            {Number(item.amount).toLocaleString()} {item.currency}
          </Text>
          <View style={[s.pill, {backgroundColor: st.bg}]}>
            <Text style={[s.pillText, {color: st.color}]}>{st.label}</Text>
          </View>
        </View>
      </View>
      {!!item.description && (
        <Text style={s.desc} numberOfLines={2}>{item.description}</Text>
      )}
      {!!item.payment_ref && (
        <Text style={s.ref}>Ref: {item.payment_ref}</Text>
      )}
    </TouchableOpacity>
  );
}

// ── Main screen ────────────────────────────────────────────────────────────────
const TABS = ['all', 'paid', 'pending', 'overdue'];

export default function Commisions({navigation}) {
  const {fetchBrokerCommissions} = useContext(JobRequestContext);
  const {userToken}              = useContext(AuthContext);

  const [list,       setList]       = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab,        setTab]        = useState('all');
  const [error,      setError]      = useState('');

  const load = useCallback(async () => {
    if (!fetchBrokerCommissions) return;
    setError('');
    try {
      const res = await fetchBrokerCommissions();
      if (res?.success) {
        setList((res.data || []).map(normalise));
      } else {
        setError(res?.message || 'Could not load commissions.');
        setList([]);
      }
    } catch (e) {
      setError(e?.message || 'Network error.');
      setList([]);
    }
  }, [fetchBrokerCommissions]);

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  // ── Stats ──────────────────────────────────────────────────────────────────
  const totalPaid    = list.filter(c => c.status === 'paid')   .reduce((a, c) => a + c.amount, 0);
  const totalPending = list.filter(c => c.status === 'pending').reduce((a, c) => a + c.amount, 0);
  const totalOverdue = list.filter(c => c.status === 'overdue').reduce((a, c) => a + c.amount, 0);

  const visible = tab === 'all' ? list : list.filter(c => c.status === tab);

  // ── Not logged in ──────────────────────────────────────────────────────────
  if (!userToken && !loading) {
    return (
      <View style={s.root}>
        <TransparentNav title="commissions" />
        <View style={s.center}>
          <MaterialCommunityIcons name="lock-outline" size={48} color={color.outline} />
          <Text style={s.emptyTitle}>Login required</Text>
          <Text style={s.emptySub}>
            Sign in with your broker account to load live commission data from
            Party Service.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={s.root}>
      <StatusBar backgroundColor={color.primary} barStyle="light-content" />
      <TransparentNav title="commissions" />

      <ScrollView
        contentContainerStyle={s.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[color.primary]} />
        }>

        {/* ── Summary header ── */}
        <View style={s.summaryCard}>
          <View style={s.summaryTop}>
            <MaterialCommunityIcons name="cash-check" size={28} color={color.primary} />
            <View style={{flex: 1, marginLeft: 12}}>
              <Text style={s.summaryLabel}>Total earned</Text>
              <Text style={s.summaryValue}>
                {totalPaid.toLocaleString()} ETB
              </Text>
            </View>
            <View>
              <Text style={s.rateLabel}>Commission rate</Text>
              <Text style={s.rateValue}>10% / 1st month</Text>
            </View>
          </View>

          <View style={s.miniStats}>
            {[
              {label: 'Paid',    val: totalPaid,    color: '#0E9F6E'},
              {label: 'Pending', val: totalPending, color: '#D97706'},
              {label: 'Overdue', val: totalOverdue, color: '#C62828'},
            ].map((st, i) => (
              <View
                key={i}
                style={[
                  s.miniStat,
                  i < 2 && {borderRightWidth: 1, borderRightColor: '#F0F4FA'},
                ]}>
                <Text style={[s.miniVal, {color: st.color}]}>
                  {st.val.toLocaleString()}
                </Text>
                <Text style={s.miniLabel}>{st.label} ETB</Text>
              </View>
            ))}
          </View>
        </View>

        {/* ── Broker commission explanation ── */}
        <View style={s.infoCard}>
          <MaterialCommunityIcons name="information-outline" size={16} color={color.primary} />
          <Text style={s.infoText}>
            You earn 10% of a worker's first-month salary per successful
            placement. The platform takes 5% service fee from the household —
            your commission is separate and paid directly.
          </Text>
        </View>

        {/* ── Tab bar ── */}
        <View style={s.tabBar}>
          {TABS.map(t => (
            <TouchableOpacity
              key={t}
              style={[s.tabBtn, tab === t && s.tabBtnActive]}
              onPress={() => setTab(t)}>
              <Text style={[s.tabText, tab === t && s.tabTextActive]}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
                {t !== 'all' &&
                  ` (${list.filter(c => c.status === t).length})`}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Content ── */}
        {loading ? (
          <View style={s.center}>
            <ActivityIndicator color={color.primary} size="large" />
            <Text style={s.loadingText}>Loading from Party Service…</Text>
          </View>
        ) : error ? (
          <View style={s.emptyBox}>
            <MaterialCommunityIcons name="wifi-off" size={44} color={color.outline} />
            <Text style={s.emptyTitle}>Could not load commissions</Text>
            <Text style={s.emptySub}>{error}</Text>
            <TouchableOpacity style={s.retryBtn} onPress={onRefresh}>
              <AntDesign name="reload1" size={16} color="#fff" />
              <Text style={s.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : visible.length === 0 ? (
          <View style={s.emptyBox}>
            <MaterialCommunityIcons name="cash-remove" size={44} color={color.outline} />
            <Text style={s.emptyTitle}>
              {tab === 'all' ? 'No commissions yet' : `No ${tab} commissions`}
            </Text>
            <Text style={s.emptySub}>
              {tab === 'all'
                ? 'Complete placements to earn commission. Each successful placement earns 10% of first-month salary.'
                : `No commissions with status "${tab}" found.`}
            </Text>
          </View>
        ) : (
          visible.map(item => (
            <CommCard
              key={item.id}
              item={item}
              onPress={() => navigation.navigate('commission-details', {commission: item})}
            />
          ))
        )}

        {/* ── View all button for CommissionDetails ── */}
        {!loading && visible.length > 0 && (
          <TouchableOpacity
            style={s.viewAllBtn}
            onPress={() => navigation.navigate('commission-details', {all: true})}>
            <Text style={s.viewAllText}>View detailed breakdown</Text>
            <AntDesign name="arrowright" size={14} color={color.primary} />
          </TouchableOpacity>
        )}

        <View style={{height: 30}} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root:   {flex: 1, backgroundColor: color.white},
  scroll: {padding: 16, paddingBottom: 40, backgroundColor: '#F4F6FB'},
  center: {flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60},
  loadingText: {
    fontFamily: 'Kanit-Regular', fontSize: scale(12),
    color: color.textGray, marginTop: 10,
  },

  summaryCard: {
    backgroundColor: '#fff', borderRadius: 18, padding: 16,
    marginBottom: 12, elevation: 3,
    shadowColor: '#0B1F3A', shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08, shadowRadius: 10,
  },
  summaryTop:  {flexDirection: 'row', alignItems: 'center', marginBottom: 14},
  summaryLabel:{fontFamily: 'Kanit-Regular', fontSize: scale(12), color: color.textGray},
  summaryValue:{fontFamily: 'Nunito-Bold',   fontSize: scale(24), color: color.primary},
  rateLabel:   {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: color.textGray, textAlign: 'right'},
  rateValue:   {fontFamily: 'Nunito-Bold',   fontSize: scale(12), color: '#0E9F6E',     textAlign: 'right'},
  miniStats:   {flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#F0F4FA', paddingTop: 12},
  miniStat:    {flex: 1, alignItems: 'center'},
  miniVal:     {fontFamily: 'Nunito-Bold',   fontSize: scale(15)},
  miniLabel:   {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: color.textGray, marginTop: 2},

  infoCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: '#EEF4FF', borderRadius: 12, padding: 12, marginBottom: 12,
  },
  infoText: {flex: 1, fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#374151', lineHeight: scale(16)},

  tabBar:      {flexDirection: 'row', backgroundColor: '#fff', borderRadius: 12, padding: 4, marginBottom: 12, elevation: 1},
  tabBtn:      {flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 10},
  tabBtnActive:{backgroundColor: color.primary},
  tabText:     {fontFamily: 'Nunito-Bold', fontSize: scale(11), color: color.textGray, textTransform: 'capitalize'},
  tabTextActive:{color: '#fff'},

  card: {
    backgroundColor: '#fff', borderRadius: 16, padding: 14, marginBottom: 10,
    elevation: 2, shadowColor: '#0B1F3A', shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05, shadowRadius: 6,
  },
  cardTop:  {flexDirection: 'row', alignItems: 'flex-start'},
  iconWrap: {
    width: 44, height: 44, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
  },
  worker:  {fontFamily: 'Nunito-Bold',   fontSize: scale(14), color: '#111827'},
  hh:      {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: color.textGray, marginTop: 1},
  date:    {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: color.textGray, marginTop: 2},
  amount:  {fontFamily: 'Nunito-Bold',   fontSize: scale(15)},
  pill:    {paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8},
  pillText:{fontFamily: 'Kanit-Regular', fontSize: scale(10)},
  desc:    {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: color.textGray, marginTop: 8, lineHeight: scale(16)},
  ref:     {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: color.outline,  marginTop: 4},

  emptyBox: {
    backgroundColor: '#fff', borderRadius: 16, padding: 36,
    alignItems: 'center', marginVertical: 10,
  },
  emptyTitle: {fontFamily: 'Nunito-Bold',   fontSize: scale(15), marginTop: 12, color: '#111827'},
  emptySub:   {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: color.textGray, textAlign: 'center', marginTop: 6, lineHeight: scale(18)},

  retryBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: color.primary, borderRadius: 12,
    paddingHorizontal: 20, paddingVertical: 10, marginTop: 16,
  },
  retryText: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#fff'},

  viewAllBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 12,
  },
  viewAllText: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: color.primary},
});
