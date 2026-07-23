import React, {useContext, useEffect, useState} from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator, TextInput,
} from 'react-native';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import SuccessFailModal from '../../../components/modal/SuccessFailModal';

// What this screen does:
// Broker sees all open worker requests from households in their service areas.
// For each request the broker can:
//   - View what services the household needs
//   - Assign one of their available workers to fulfill the request
// This is the core matching screen — broker bridges household ↔ worker.


import {PARTY_URL} from '../../../config/api';
import {DEMO_WORKER_REQUESTS} from '../../../services/demoData';

export default function HouseholdRequests({navigation}) {
  const {userInfo} = useContext(AuthContext);
  const [requests, setRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [locationFilter, setLocationFilter] = useState('');
  const [modal, setModal] = useState({visibility: false, message: '', fail: false, title: ''});

  const token = userInfo?.token || userInfo?.access_token;
  const headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    ...(token ? {Authorization: `Bearer ${token}`} : {}),
  };

  useEffect(() => {
    if (userInfo?.isDemo) {
      setRequests(DEMO_WORKER_REQUESTS);
      setIsLoading(false);
      return;
    }
    fetchRequests();
  }, [userInfo, token, locationFilter]);

  const fetchRequests = () => {
    setIsLoading(true);
    const params = new URLSearchParams({post_type: 'worker_request', status: 'open'});
    if (locationFilter) params.append('location', locationFilter);

    fetch(`${PARTY_URL}/job-posts?${params.toString()}`, {headers})
      .then(async (r) => {
        const text = await r.text();
        let data = null;
        try { data = text ? JSON.parse(text) : null; } catch (_) { data = null; }
        if (!r.ok) {
          throw new Error(data?.message || 'Unable to load household requests');
        }
        return data;
      })
      .then(data => {
        const posts = Array.isArray(data) ? data : data?.posts || data?.data || [];
        setRequests(Array.isArray(posts) ? posts : []);
        setIsLoading(false);
      })
      .catch(() => {
        setRequests([]);
        setIsLoading(false);
      });
  };

  return (
    <View style={{flex: 1, backgroundColor: color.white}}>
      <SuccessFailModal
        modalVisibility={modal.visibility}
        setModalVisibility={v => setModal({...modal, visibility: v})}
        title={modal.title}
        message={modal.message}
        fail={modal.fail}
        handleClose={() => setModal({...modal, visibility: false})}
      />
      <TransparentNav back={true} backLabel="Household Requests" />

      {/* Location search */}
      <View style={styles.searchRow}>
        <View style={styles.searchBar}>
          <AntDesign name="search1" size={16} color={color.textGray} />
          <TextInput
            style={[textStyles.text_regular, styles.searchInput]}
            placeholder="Filter by location (e.g. Bole)..."
            placeholderTextColor={color.textGray}
            value={locationFilter}
            onChangeText={setLocationFilter}
            onSubmitEditing={fetchRequests}
          />
        </View>
        <TouchableOpacity style={styles.searchBtn} onPress={fetchRequests}>
          <Text style={[textStyles.text_regular, {color: 'white', fontSize: scale(12)}]}>
            Search
          </Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <ActivityIndicator color={color.primary} style={{margin: 30}} />
      ) : requests.length === 0 ? (
        <View style={styles.empty}>
          <MaterialCommunityIcons name="clipboard-search-outline" size={60} color={color.outline} />
          <Text style={[textStyles.text_regular_gray, {marginTop: 10, textAlign: 'center'}]}>
            No open household requests found
          </Text>
          <Text style={[textStyles.text_regular_gray, {fontSize: scale(12), textAlign: 'center', marginTop: 5}]}>
            Requests from households in your service areas appear here
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{padding: scale(15)}}>
          <Text style={[textStyles.text_regular_gray, {marginBottom: 10}]}>
            {requests.length} open request{requests.length !== 1 ? 's' : ''}
          </Text>
          {requests.map((req, i) => (
            <TouchableOpacity
              key={i}
              style={styles.card}
              onPress={() => navigation.navigate('assign-worker', {request: req})}>

              {/* Services needed */}
              <View style={styles.cardHeader}>
                <View style={{flex: 1}}>
                  <Text style={[textStyles.text_Bold, {fontSize: scale(15), textTransform: 'capitalize'}]}>
                    {(req.required_services || []).join(', ')}
                  </Text>
                  <Text style={[textStyles.text_regular_gray, {fontSize: scale(12)}]}>
                    📍 {req.location}
                  </Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={22} color={color.outline} />
              </View>

              {/* Details grid */}
              <View style={styles.detailGrid}>
                <DetailChip icon="briefcase-outline" value={req.employment_type} />
                <DetailChip icon="cash" value={`${req.salary_budget || '?'} ETB/mo`} />
                <DetailChip icon="gender-male-female" value={req.preferred_gender || 'Any'} />
                <DetailChip icon="translate" value={req.preferred_language || 'Any'} />
              </View>

              {req.schedule ? (
                <Text style={[textStyles.text_regular_gray, {fontSize: scale(11), marginTop: 6}]}>
                  🕐 {req.schedule}
                </Text>
              ) : null}

              {/* Live-in indicators */}
              {req.employment_type === 'live-in' && (
                <View style={styles.liveInBadge}>
                  <MaterialCommunityIcons name="home-account" size={14} color={color.primary} />
                  <Text style={[textStyles.text_regular, {fontSize: scale(11), color: color.primary, marginLeft: 4}]}>
                    Live-in •
                    {req.accommodation_provided ? ' Accommodation ✓' : ' No accommodation'}
                    {req.meals_provided ? ' • Meals ✓' : ''}
                  </Text>
                </View>
              )}

              {/* Conditional fields */}
              {(req.number_of_children > 0 || req.number_of_elderly > 0) ? (
                <Text style={[textStyles.text_regular_gray, {fontSize: scale(11), marginTop: 4}]}>
                  {req.number_of_children > 0 ? `👶 ${req.number_of_children} children  ` : ''}
                  {req.number_of_elderly > 0 ? `👴 ${req.number_of_elderly} elderly` : ''}
                </Text>
              ) : null}

              {/* Assign button */}
              <TouchableOpacity
                style={styles.assignBtn}
                onPress={() => navigation.navigate('assign-worker', {request: req})}>
                <MaterialCommunityIcons name="account-arrow-right-outline" size={16} color="white" />
                <Text style={[textStyles.text_regular, {color: 'white', fontSize: scale(13), marginLeft: 6}]}>
                  Assign Worker
                </Text>
              </TouchableOpacity>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const DetailChip = ({icon, value}) => (
  <View style={styles.chip}>
    <MaterialCommunityIcons name={icon} size={12} color={color.primary} />
    <Text style={[textStyles.text_regular, {fontSize: scale(11), color: color.textGray, marginLeft: 3, textTransform: 'capitalize'}]}>
      {value}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  searchRow: {flexDirection: 'row', padding: 12, gap: 8, alignItems: 'center'},
  searchBar: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    backgroundColor: color.white_primary, borderRadius: scale(10),
    paddingHorizontal: 10, paddingVertical: 8, gap: 6,
  },
  searchInput: {flex: 1, fontSize: scale(12), color: color.textBlack, padding: 0},
  searchBtn: {
    backgroundColor: color.primary, borderRadius: scale(10),
    paddingHorizontal: 14, paddingVertical: 10,
  },
  card: {
    backgroundColor: color.white_primary, borderRadius: scale(12),
    padding: scale(14), marginBottom: scale(12),
  },
  cardHeader: {flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between'},
  detailGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10},
  chip: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: color.white, borderRadius: scale(20),
    paddingHorizontal: 8, paddingVertical: 4,
    borderWidth: 1, borderColor: color.outline,
  },
  liveInBadge: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: color.light_primary, borderRadius: scale(8),
    padding: scale(6), marginTop: scale(8),
  },
  assignBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: color.primary, borderRadius: scale(20),
    paddingVertical: scale(8), marginTop: scale(12),
  },
  empty: {flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40},
});
