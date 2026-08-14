/**
 * Employees tab (Home screen)
 *
 * Shows the broker's real domestic worker roster fetched from party-service.
 * Mirrors the "My Workers" screen but in a compact home-tab format.
 * Source: getBrokerWorkers() → GET /domestic-workers/search (filtered by broker_party_id)
 */
import React, {useContext, useEffect, useState, useCallback} from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {scale} from 'react-native-size-matters';
import {color, textStyles} from '../../../../styles/Styles';
import {getBrokerWorkers} from '../../../../services/BrokerApiService';

const AVAILABILITY_META = {
  available:   {label: 'Available',   bg: '#D1FAE5', text: '#065F46', icon: 'check-circle-outline'},
  placed:      {label: 'Placed',      bg: '#DBEAFE', text: '#1E40AF', icon: 'briefcase-check-outline'},
  unavailable: {label: 'Unavailable', bg: '#FEE2E2', text: '#991B1B', icon: 'cancel'},
  on_leave:    {label: 'On Leave',    bg: '#FEF3C7', text: '#92400E', icon: 'clock-outline'},
};

function WorkerCard({worker, onPress}) {
  const status = (worker.availability_status || 'available').toLowerCase();
  const meta   = AVAILABILITY_META[status] || AVAILABILITY_META.available;

  const name     = worker.full_name || worker.name || worker.worker_name || 'Worker';
  const partyId  = worker.party_id  || worker._id  || worker.id || '';
  const services = Array.isArray(worker.offered_services)
    ? worker.offered_services.slice(0, 2).join(' · ')
    : worker.offered_services || 'Domestic Worker';
  const trust    = worker.trust_score || worker.broker_trust_score || '—';
  const location = [worker.preferred_location, worker.region, worker.subcity]
    .filter(Boolean)[0] || '';

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      {/* Avatar */}
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>
          {name.charAt(0).toUpperCase()}
        </Text>
      </View>

      {/* Info */}
      <View style={styles.cardBody}>
        <Text style={styles.cardName} numberOfLines={1}>{name}</Text>
        <Text style={styles.cardSub} numberOfLines={1}>{services}</Text>
        {location ? (
          <View style={styles.locationRow}>
            <MaterialCommunityIcons name="map-marker-outline" size={11} color={color.textGray}/>
            <Text style={styles.locationText}>{location}</Text>
          </View>
        ) : null}
        <Text style={styles.partyId} numberOfLines={1}>{partyId}</Text>
      </View>

      {/* Right column */}
      <View style={styles.cardRight}>
        {/* Status badge */}
        <View style={[styles.badge, {backgroundColor: meta.bg}]}>
          <MaterialCommunityIcons name={meta.icon} size={10} color={meta.text}/>
          <Text style={[styles.badgeText, {color: meta.text}]}>{meta.label}</Text>
        </View>
        {/* Trust score */}
        {trust !== '—' && (
          <View style={styles.trustRow}>
            <MaterialCommunityIcons name="shield-star-outline" size={12} color={color.primary}/>
            <Text style={styles.trustText}>{trust}</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

function Employees({navigation}) {
  const [workers,     setWorkers]     = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [refreshing,  setRefreshing]  = useState(false);
  const [error,       setError]       = useState('');
  const [filter,      setFilter]      = useState('all');

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const list = await getBrokerWorkers();
      setWorkers(Array.isArray(list) ? list : []);
    } catch (e) {
      setError(e?.message || 'Could not load workers');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const onRefresh = () => { setRefreshing(true); load(true); };

  const filtered = filter === 'all'
    ? workers
    : workers.filter(w => (w.availability_status || 'available').toLowerCase() === filter);

  const counts = {
    all:         workers.length,
    available:   workers.filter(w => (w.availability_status || 'available').toLowerCase() === 'available').length,
    placed:      workers.filter(w => (w.availability_status || '').toLowerCase() === 'placed').length,
    unavailable: workers.filter(w => (w.availability_status || '').toLowerCase() === 'unavailable').length,
  };

  const FILTER_TABS = [
    {key: 'all',         label: `All (${counts.all})`},
    {key: 'available',   label: `Available (${counts.available})`},
    {key: 'placed',      label: `Placed (${counts.placed})`},
    {key: 'unavailable', label: `Unavailable (${counts.unavailable})`},
  ];

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={color.primary}/>
        <Text style={styles.loadingText}>Loading workers...</Text>
      </View>
    );
  }

  return (
    <View style={{flex: 1}}>
      {/* Sub-filter row */}
      <ScrollView
        horizontal showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}>
        {FILTER_TABS.map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.filterTab, filter === tab.key && styles.filterTabActive]}
            onPress={() => setFilter(tab.key)}>
            <Text style={[styles.filterTabText, filter === tab.key && styles.filterTabTextActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {error ? (
        <View style={styles.center}>
          <MaterialCommunityIcons name="wifi-alert" size={40} color={color.red}/>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => load()}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.center}>
          <MaterialCommunityIcons name="account-group-outline" size={48} color={color.outline}/>
          <Text style={styles.emptyTitle}>
            {filter === 'all' ? 'No workers registered yet' : `No ${filter} workers`}
          </Text>
          {filter === 'all' && navigation && (
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => navigation.navigate('candidates-screen')}>
              <MaterialCommunityIcons name="plus" size={16} color="#fff"/>
              <Text style={styles.addBtnText}>Register a Worker</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[color.primary]}/>}
          contentContainerStyle={{paddingBottom: 20}}>
          {filtered.map((worker, i) => (
            <WorkerCard
              key={worker.party_id || worker._id || i}
              worker={worker}
              onPress={() => navigation?.navigate('candidates-screen')}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center:        {flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 40},
  loadingText:   {marginTop: 10, fontSize: scale(12), color: color.textGray, fontFamily: 'Kanit-Regular'},
  errorText:     {marginTop: 8, fontSize: scale(12), color: color.red, fontFamily: 'Kanit-Regular', textAlign: 'center'},
  emptyTitle:    {fontSize: scale(13), color: color.textGray, fontFamily: 'Kanit-Regular', marginTop: 10},
  retryBtn:      {marginTop: 14, paddingHorizontal: 24, paddingVertical: 8, backgroundColor: color.primary, borderRadius: 20},
  retryText:     {color: '#fff', fontSize: scale(12), fontFamily: 'Nunito-Bold'},
  addBtn:        {flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14,
    paddingHorizontal: 20, paddingVertical: 9, backgroundColor: color.primary, borderRadius: 20},
  addBtnText:    {color: '#fff', fontSize: scale(12), fontFamily: 'Nunito-Bold'},

  // Sub-filter row
  filterRow:     {flexDirection: 'row', gap: 8, paddingVertical: 10, paddingHorizontal: 4},
  filterTab:     {paddingHorizontal: 14, paddingVertical: 5, borderRadius: 20,
    borderWidth: 1, borderColor: color.outline, backgroundColor: '#fff'},
  filterTabActive:     {backgroundColor: color.primary, borderColor: color.primary},
  filterTabText:       {fontSize: scale(11), color: color.textGray, fontFamily: 'Kanit-Regular'},
  filterTabTextActive: {color: '#fff', fontFamily: 'Nunito-Bold'},

  // Worker card
  card:     {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', borderRadius: 12,
    padding: 12, marginBottom: 8,
    borderWidth: 1, borderColor: color.light_primary,
    elevation: 1,
  },
  avatar:   {
    width: scale(40), height: scale(40), borderRadius: scale(20),
    backgroundColor: color.primary, alignItems: 'center', justifyContent: 'center',
    marginRight: 10, flexShrink: 0,
  },
  avatarText:  {color: '#fff', fontSize: scale(16), fontFamily: 'Nunito-Bold'},
  cardBody:    {flex: 1, marginRight: 8},
  cardName:    {fontSize: scale(13), fontFamily: 'Nunito-Bold', color: color.textBlack},
  cardSub:     {fontSize: scale(11), color: color.textGray, fontFamily: 'Kanit-Regular', marginTop: 1},
  locationRow: {flexDirection: 'row', alignItems: 'center', marginTop: 2, gap: 2},
  locationText:{fontSize: scale(10), color: color.textGray, fontFamily: 'Kanit-Regular'},
  partyId:     {fontSize: scale(9), color: color.outline, fontFamily: 'Kanit-Regular', marginTop: 2},
  cardRight:   {alignItems: 'flex-end', gap: 5},
  badge:       {flexDirection: 'row', alignItems: 'center', gap: 3,
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20},
  badgeText:   {fontSize: scale(9), fontFamily: 'Nunito-Bold'},
  trustRow:    {flexDirection: 'row', alignItems: 'center', gap: 3},
  trustText:   {fontSize: scale(11), fontFamily: 'Nunito-Bold', color: color.primary},
});

export default Employees;
