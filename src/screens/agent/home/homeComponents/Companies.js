/**
 * Companies tab (Home screen)
 *
 * Shows open household worker requests available for broker to accept.
 * Source: getOpenWorkerRequests() → GET /household-requests/available
 */
import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {scale} from 'react-native-size-matters';
import {color} from '../../../../styles/Styles';
import {getOpenWorkerRequests} from '../../../../services/BrokerApiService';

const STATUS_META = {
  OPEN:            {label: 'Open',     bg: '#D1FAE5', text: '#065F46'},
  ASSIGNED:        {label: 'Assigned', bg: '#DBEAFE', text: '#1E40AF'},
  FULFILLED:       {label: 'Filled',   bg: '#E0E7FF', text: '#3730A3'},
  CLOSED:          {label: 'Closed',   bg: '#F3F4F6', text: '#6B7280'},
};

function RequestCard({item, onPress}) {
  const meta = STATUS_META[item.status] || STATUS_META.OPEN;
  const title = item.job_type || item.service_type || item.employment_type || 'Worker Needed';
  const location = [item.subcity, item.region].filter(Boolean).join(', ') || item.location || '—';
  const salary = item.salary_budget || item.offered_salary;
  const date = item.created_at
    ? new Date(item.created_at).toLocaleDateString('en-GB', {day: 'numeric', month: 'short'})
    : '';

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      {/* Icon */}
      <View style={styles.iconBox}>
        <MaterialCommunityIcons name="home-account" size={22} color={color.primary}/>
      </View>

      {/* Body */}
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={1}>{title}</Text>
        <View style={styles.locationRow}>
          <MaterialCommunityIcons name="map-marker-outline" size={11} color={color.textGray}/>
          <Text style={styles.locationText}>{location}</Text>
        </View>
        {salary ? (
          <View style={styles.salaryRow}>
            <MaterialCommunityIcons name="cash" size={11} color="#059669"/>
            <Text style={styles.salaryText}>{Number(salary).toLocaleString()} ETB/mo</Text>
          </View>
        ) : null}
        {date ? <Text style={styles.dateText}>Posted {date}</Text> : null}
      </View>

      {/* Right */}
      <View style={styles.cardRight}>
        <View style={[styles.badge, {backgroundColor: meta.bg}]}>
          <Text style={[styles.badgeText, {color: meta.text}]}>{meta.label}</Text>
        </View>
        {item.required_services?.length > 0 && (
          <Text style={styles.serviceChip} numberOfLines={1}>
            {item.required_services[0]}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

function Companies({navigation}) {
  const [requests,   setRequests]   = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error,      setError]      = useState('');

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const data = await getOpenWorkerRequests();
      const list = Array.isArray(data) ? data
        : data?.data || data?.requests || data?.items || [];
      setRequests(list);
    } catch (e) {
      setError(e?.message || 'Could not load requests');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const onRefresh = () => { setRefreshing(true); load(true); };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={color.primary}/>
        <Text style={styles.loadingText}>Loading requests...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <MaterialCommunityIcons name="wifi-alert" size={40} color={color.red}/>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={() => load()}>
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (requests.length === 0) {
    return (
      <View style={styles.center}>
        <MaterialCommunityIcons name="home-search-outline" size={48} color={color.outline}/>
        <Text style={styles.emptyTitle}>No open household requests</Text>
        <Text style={styles.emptySubtitle}>New requests from households will appear here.</Text>
      </View>
    );
  }

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[color.primary]}/>
      }
      contentContainerStyle={{paddingTop: 10, paddingBottom: 20}}>
      <Text style={styles.countLabel}>{requests.length} open request{requests.length !== 1 ? 's' : ''}</Text>
      {requests.map((item, i) => (
        <RequestCard
          key={item.id || item._id || i}
          item={item}
          onPress={() => navigation?.navigate('broker-request-feed')}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center:       {flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 40},
  loadingText:  {marginTop: 10, fontSize: scale(12), color: color.textGray, fontFamily: 'Kanit-Regular'},
  errorText:    {marginTop: 8, fontSize: scale(12), color: color.red, fontFamily: 'Kanit-Regular', textAlign: 'center'},
  emptyTitle:   {fontSize: scale(13), color: color.textGray, fontFamily: 'Nunito-Bold', marginTop: 10},
  emptySubtitle:{fontSize: scale(11), color: color.outline, fontFamily: 'Kanit-Regular', marginTop: 4, textAlign: 'center'},
  retryBtn:     {marginTop: 14, paddingHorizontal: 24, paddingVertical: 8, backgroundColor: color.primary, borderRadius: 20},
  retryText:    {color: '#fff', fontSize: scale(12), fontFamily: 'Nunito-Bold'},
  countLabel:   {fontSize: scale(11), color: color.textGray, fontFamily: 'Kanit-Regular', marginBottom: 8, marginLeft: 2},

  card:      {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', borderRadius: 12,
    padding: 12, marginBottom: 8,
    borderWidth: 1, borderColor: color.light_primary,
    elevation: 1,
  },
  iconBox:   {
    width: scale(40), height: scale(40), borderRadius: 10,
    backgroundColor: color.light_primary,
    alignItems: 'center', justifyContent: 'center',
    marginRight: 10, flexShrink: 0,
  },
  cardBody:    {flex: 1, marginRight: 8},
  cardTitle:   {fontSize: scale(13), fontFamily: 'Nunito-Bold', color: color.textBlack},
  locationRow: {flexDirection: 'row', alignItems: 'center', marginTop: 3, gap: 3},
  locationText:{fontSize: scale(11), color: color.textGray, fontFamily: 'Kanit-Regular'},
  salaryRow:   {flexDirection: 'row', alignItems: 'center', marginTop: 2, gap: 3},
  salaryText:  {fontSize: scale(11), color: '#059669', fontFamily: 'Nunito-Bold'},
  dateText:    {fontSize: scale(10), color: color.outline, fontFamily: 'Kanit-Regular', marginTop: 2},
  cardRight:   {alignItems: 'flex-end', gap: 5},
  badge:       {paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20},
  badgeText:   {fontSize: scale(9), fontFamily: 'Nunito-Bold'},
  serviceChip: {fontSize: scale(9), color: color.primary, fontFamily: 'Kanit-Regular', maxWidth: 70},
});

export default Companies;
