/**
 * BrokerPlacements — Commission history & placement stats
 * Pulls real data from commission-service GET /commission/stats + GET /commission/orders/search
 * Falls back to empty state gracefully if service is not running.
 */
import React, {useContext, useEffect, useState, useCallback} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  RefreshControl, ActivityIndicator,
} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import TransparentNav from '../../components/TopNavigation/TransparentNav/TransparentNav';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {getCommissionStats, getCommissionOrders} from '../../services/BrokerApiService';

const STATUS_STYLE = {
  paid:      {label: 'Paid',    color: color.green,  bg: color.light_green},
  pending:   {label: 'Pending', color: '#FF9800',    bg: '#FFF3E0'},
  deposit:   {label: 'Paid',    color: color.green,  bg: color.light_green},
  credit:    {label: 'Pending', color: '#FF9800',    bg: '#FFF3E0'},
  cancelled: {label: 'Cancelled', color: '#F44336', bg: '#FFEBEE'},
};

const COMMISSION_RATE = 0.10;

export default function BrokerCommissions({navigation}) {
  const {userInfo} = useContext(AuthContext);

  const [entries,    setEntries]    = useState([]);
  const [stats,      setStats]      = useState(null);
  const [isLoading,  setIsLoading]  = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      // Fetch stats and orders in parallel
      const [statsRes, ordersRes] = await Promise.allSettled([
        getCommissionStats(),
        getCommissionOrders(),
      ]);

      if (statsRes.status === 'fulfilled' && statsRes.value) {
        setStats(statsRes.value);
      }

      if (ordersRes.status === 'fulfilled' && ordersRes.value) {
        const raw = ordersRes.value;
        const list = Array.isArray(raw) ? raw : raw?.orders || raw?.data || [];
        const normalized = list.map(o => ({
          id:             o._id || o.id || String(Math.random()),
          reference_code: o.reference_code || o.order_id || o.id || '—',
          household_name: o.household_name || o.client_name || o.customer || 'Household',
          job_type:       o.service_type  || o.job_type    || o.services?.[0] || '—',
          salary:         o.salary || o.placement_salary || o.base_amount || 0,
          amount:         o.commission_amount || o.amount  || 0,
          status:         o.status || (o.commission_paid ? 'paid' : 'pending'),
          created_at:     o.created_at || o.createdAt || new Date().toISOString(),
        }));
        setEntries(normalized);
      }
    } catch (_) {
      // service not running — show empty state
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  // Derive totals from real data if stats endpoint not available
  const totalEarned  = stats?.total_earned  ?? entries.filter(e => ['paid','deposit'].includes(e.status)).reduce((s,e) => s + (e.amount||0), 0);
  const totalPending = stats?.total_pending ?? entries.filter(e => ['pending','credit'].includes(e.status)).reduce((s,e) => s + (e.amount||0), 0);
  const totalCount   = stats?.total_count   ?? entries.length;

  return (
    <View style={styles.container}>
      <TransparentNav back backLabel="home" title="commissions"/>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[color.primary]}/>}>

        {/* Hero card */}
        <View style={styles.heroCard}>
          <MaterialCommunityIcons name="cash-check" size={32} color={color.green}/>
          <Text style={[textStyles.text_Bold, {fontSize: scale(22), color: color.green, marginTop: 8}]}>
            {Number(totalEarned).toLocaleString()} ETB
          </Text>
          <Text style={[textStyles.text_regular_gray, {fontSize: scale(12)}]}>
            Total earned · {Math.round(COMMISSION_RATE * 100)}% of first-month salary per placement
          </Text>
        </View>

        {/* Stats row */}
        <View style={styles.statsRow}>
          {[
            {label: 'Paid',       val: Number(totalEarned).toLocaleString(),  color: color.green},
            {label: 'Pending',    val: Number(totalPending).toLocaleString(), color: '#FF9800'},
            {label: 'Placements', val: totalCount,                            color: color.primary},
          ].map((s, i) => (
            <View key={i} style={[styles.statBox, {borderTopColor: s.color}]}>
              <Text style={[textStyles.text_Bold, {fontSize: scale(16), color: s.color}]}>{s.val}</Text>
              <Text style={[textStyles.text_regular_gray, {fontSize: scale(10)}]}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Info card */}
        <View style={styles.infoCard}>
          <MaterialCommunityIcons name="information-outline" size={18} color={color.primary}/>
          <Text style={[textStyles.text_regular, {fontSize: scale(11), flex: 1, marginLeft: 8, color: color.textGray}]}>
            Broker commission is 10% of the worker's first-month salary, paid once per successful placement.
          </Text>
        </View>

        <Text style={[textStyles.text_Bold, {fontSize: scale(14), marginBottom: 10}]}>
          Commission History
        </Text>

        {isLoading ? (
          <ActivityIndicator color={color.primary} style={{margin: 30}}/>
        ) : entries.length === 0 ? (
          <View style={[styles.card, {alignItems: 'center', padding: 30}]}>
            <MaterialCommunityIcons name="cash-remove" size={40} color={color.outline}/>
            <Text style={[textStyles.text_regular_gray, {marginTop: 10, textAlign: 'center'}]}>
              No commissions yet. Complete a placement to earn 10% of first-month salary.
            </Text>
            <TouchableOpacity
              style={styles.goBtn}
              onPress={() => navigation.navigate('broker-requests')}>
              <Text style={[textStyles.text_regular, {color: color.primary, fontSize: scale(13)}]}>
                Browse Household Requests →
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          entries.map((e, i) => {
            const st = STATUS_STYLE[e.status] || STATUS_STYLE.pending;
            return (
              <View key={e.id || i} style={styles.card}>
                <View style={styles.row}>
                  <View style={{flex: 1}}>
                    <Text style={[textStyles.text_Bold, {fontSize: scale(14)}]}>
                      {e.reference_code}
                    </Text>
                    <Text style={[textStyles.text_regular_gray, {fontSize: scale(11)}]}>
                      {e.job_type} · {e.household_name}
                    </Text>
                    <Text style={[textStyles.text_regular_gray, {fontSize: scale(10)}]}>
                      Salary: {Number(e.salary).toLocaleString()} ETB · {new Date(e.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                  <View style={{alignItems: 'flex-end'}}>
                    <Text style={[textStyles.text_Bold, {fontSize: scale(16), color: color.green}]}>
                      +{Number(e.amount).toLocaleString()} ETB
                    </Text>
                    <View style={[styles.chip, {backgroundColor: st.bg}]}>
                      <Text style={[{fontSize: scale(9), color: st.color, fontFamily: 'Kanit-Regular'}]}>
                        {st.label}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            );
          })
        )}
        <View style={{height: 30}}/>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: color.white},
  scroll:    {padding: 16, paddingBottom: 40, backgroundColor: '#F4F6FB'},
  heroCard:  {
    backgroundColor: color.white, borderRadius: 16, padding: 20, alignItems: 'center',
    marginBottom: 14, elevation: 2, borderLeftWidth: 4, borderLeftColor: color.green,
  },
  statsRow:  {flexDirection: 'row', gap: 8, marginBottom: 14},
  statBox:   {
    flex: 1, backgroundColor: color.white, borderRadius: 12, padding: 12,
    alignItems: 'center', elevation: 2, borderTopWidth: 3,
  },
  infoCard:  {
    flexDirection: 'row', alignItems: 'flex-start', backgroundColor: color.white_primary,
    borderRadius: 12, padding: 12, marginBottom: 14,
  },
  card:      {backgroundColor: color.white, borderRadius: 14, padding: 14, marginBottom: 10, elevation: 2},
  row:       {flexDirection: 'row', alignItems: 'flex-start'},
  chip:      {paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, marginTop: 4},
  goBtn:     {marginTop: 14, paddingVertical: 8, paddingHorizontal: 16, borderWidth: 1, borderColor: color.primary, borderRadius: 20},
});
