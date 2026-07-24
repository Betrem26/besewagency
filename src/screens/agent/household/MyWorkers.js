import React, {useContext, useEffect, useState} from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator,
} from 'react-native';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';

// What this screen does:
// Broker sees all domestic workers they have registered — split into two views:
//   Available — workers with availability_status: available (not currently on assignment)
//   Assigned  — workers currently on an active household assignment
// Broker can register a new worker from here.

import {PARTY_URL} from '../../../config/api';
import {DEMO_AVAILABLE_WORKERS, DEMO_ASSIGNED_WORKERS} from '../../../services/demoData';
const TIER_COLORS = {gold: '#FFD700', silver: '#C0C0C0', bronze: '#CD7F32', probation: color.outline};

export default function MyWorkers({navigation}) {
  const {userInfo} = useContext(AuthContext);
  const [tab, setTab] = useState('available');
  const [available, setAvailable] = useState([]);
  const [assigned, setAssigned] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const token = userInfo?.token || userInfo?.access_token || userInfo?.accessToken;
  const headers = {
    Accept: 'application/json',
    ...(token ? {Authorization: `Bearer ${token}`} : {}),
  };

  useEffect(() => {
    if (!userInfo) {
      setIsLoading(false);
      return;
    }
    if (userInfo?.isDemo) {
      setAvailable(DEMO_AVAILABLE_WORKERS);
      setAssigned(DEMO_ASSIGNED_WORKERS);
      setIsLoading(false);
      return;
    }
    fetchWorkers();
  }, [userInfo, token]);

  const fetchWorkers = () => {
    setIsLoading(true);
    const requestHeaders = {
      ...headers,
      ...(token ? {Authorization: `Bearer ${token}`} : {}),
    };

    fetch(`${PARTY_URL}/employer/employees`, {headers: requestHeaders})
      .then(async (r) => {
        const text = await r.text();
        let data = null;
        try { data = text ? JSON.parse(text) : null; } catch (_) { data = null; }
        if (!r.ok) {
          throw new Error(data?.message || 'Unable to load workers');
        }
        return data;
      })
      .then((data) => {
        const allWorkers = Array.isArray(data) ? data : data?.employees || data?.data || [];
        const normalizedWorkers = Array.isArray(allWorkers) ? allWorkers : [];
        setAvailable(normalizedWorkers.filter(w => !w.availability_status || w.availability_status === 'available'));
        setAssigned(normalizedWorkers.filter(w => w.availability_status === 'assigned' || w.availability_status === 'active'));
        setIsLoading(false);
      })
      .catch(() => {
        setAvailable([]);
        setAssigned([]);
        setIsLoading(false);
      });
  };

  const currentList = tab === 'available' ? available : assigned;

  return (
    <View style={{flex: 1, backgroundColor: color.white}}>
      <TransparentNav
        back={true}
        backLabel="My Workers"
        rightBtns={
          <TouchableOpacity onPress={() => navigation.navigate('register-domestic-worker')}>
            <AntDesign name="pluscircle" size={scale(24)} color={color.primary} />
          </TouchableOpacity>
        }
      />

      {/* Tab toggle */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'available' && styles.tabBtnActive]}
          onPress={() => setTab('available')}>
          <MaterialCommunityIcons
            name="account-check-outline"
            size={16}
            color={tab === 'available' ? 'white' : color.textGray}
          />
          <Text style={[textStyles.text_regular, {
            fontSize: scale(13),
            color: tab === 'available' ? 'white' : color.textGray,
            marginLeft: 4,
          }]}>
            Available ({available.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'assigned' && styles.tabBtnActive]}
          onPress={() => setTab('assigned')}>
          <MaterialCommunityIcons
            name="briefcase-account-outline"
            size={16}
            color={tab === 'assigned' ? 'white' : color.textGray}
          />
          <Text style={[textStyles.text_regular, {
            fontSize: scale(13),
            color: tab === 'assigned' ? 'white' : color.textGray,
            marginLeft: 4,
          }]}>
            Assigned ({assigned.length})
          </Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <ActivityIndicator color={color.primary} style={{margin: 30}} />
      ) : currentList.length === 0 ? (
        <View style={styles.empty}>
          <MaterialCommunityIcons
            name={tab === 'available' ? 'account-off-outline' : 'briefcase-off-outline'}
            size={60}
            color={color.outline}
          />
          <Text style={[textStyles.text_regular_gray, {marginTop: 10, textAlign: 'center'}]}>
            {tab === 'available'
              ? 'No available workers'
              : 'No workers currently on assignment'}
          </Text>
          {tab === 'available' && (
            <TouchableOpacity
              style={styles.registerBtn}
              onPress={() => navigation.navigate('register-domestic-worker')}>
              <AntDesign name="pluscircle" size={16} color={color.primary} />
              <Text style={[textStyles.text_regular, {color: color.primary, marginLeft: 6, fontSize: scale(13)}]}>
                Register a Worker
              </Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <ScrollView contentContainerStyle={{padding: scale(15)}}>
          {currentList.map((w, i) => (
            <View key={i} style={styles.card}>
              <View style={styles.cardLeft}>
                <MaterialCommunityIcons name="account-circle" size={scale(50)} color={color.primary} />
                {w.trust_tier && (
                  <View style={[styles.tierDot, {backgroundColor: TIER_COLORS[w.trust_tier]}]} />
                )}
              </View>

              <View style={{flex: 1}}>
                {/* Trust score + tier */}
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
                  <Text style={[textStyles.text_Bold, {fontSize: scale(14)}]}>
                    Trust: {w.trust_score ?? 0}/100
                  </Text>
                  {w.trust_tier && (
                    <Text style={[textStyles.text_regular, {
                      fontSize: scale(11),
                      color: TIER_COLORS[w.trust_tier],
                      textTransform: 'capitalize',
                    }]}>
                      {w.trust_tier}
                    </Text>
                  )}
                </View>

                <Text style={[textStyles.text_regular_gray, {fontSize: scale(12)}]}>
                  📍 {w.preferred_location || 'No location set'}
                </Text>
                <Text style={[textStyles.text_regular_gray, {fontSize: scale(12)}]}>
                  ⭐ {w.average_rating?.toFixed(1) ?? '0.0'} • {w.completed_assignments ?? 0} jobs done
                </Text>

                {/* Services */}
                <View style={styles.servicesRow}>
                  {(w.offered_services || []).slice(0, 3).map((s, j) => (
                    <View key={j} style={styles.serviceTag}>
                      <Text style={{fontSize: scale(10), color: color.primary, textTransform: 'capitalize'}}>{s}</Text>
                    </View>
                  ))}
                </View>
              </View>

              {/* Verification column + actions */}
              <View style={styles.verifyCol}>
                <View style={styles.chipsRow}>
                  <View style={styles.chip}><Text style={styles.chipText}>Registered</Text></View>
                  <View style={[styles.chip, w.id_verified && styles.chipActive]}>
                    <Text style={[styles.chipText, w.id_verified && styles.chipTextActive]}>ID Verified</Text>
                  </View>
                  <View style={[styles.chip, w.health_verified && styles.chipActive]}>
                    <Text style={[styles.chipText, w.health_verified && styles.chipTextActive]}>Health</Text>
                  </View>
                  <View style={[styles.chip, w.background_checked && styles.chipActive]}>
                    <Text style={[styles.chipText, w.background_checked && styles.chipTextActive]}>Background</Text>
                  </View>
                </View>

                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={styles.manageBtn}
                    onPress={() => navigation.navigate('worker-verification', {worker: w})}
                  >
                    <Text style={[textStyles.text_regular, {color: color.textGray, fontSize: 12}]}>Verify / Manage</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.proposeBtn}
                    onPress={() => navigation.navigate('broker-requests', {candidate: w})}
                  >
                    <Text style={[textStyles.text_Bold, {color: 'white', fontSize: 12}]}>Propose</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tabRow: {
    flexDirection: 'row', padding: 12, gap: 10,
  },
  tabBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: scale(10), borderRadius: scale(10),
    backgroundColor: color.white_primary,
  },
  tabBtnActive: {backgroundColor: color.primary},
  card: {
    flexDirection: 'row', alignItems: 'flex-start',
    backgroundColor: color.white_primary, borderRadius: scale(12),
    padding: scale(12), marginBottom: scale(10),
  },
  cardLeft: {position: 'relative', marginRight: 10},
  tierDot: {
    position: 'absolute', bottom: 2, right: 2,
    width: 12, height: 12, borderRadius: 6,
    borderWidth: 2, borderColor: 'white',
  },
  servicesRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 5},
  serviceTag: {
    backgroundColor: color.light_primary, borderRadius: 10,
    paddingHorizontal: 6, paddingVertical: 2,
  },
  verifyCol: {gap: 8, alignItems: 'center', justifyContent: 'center', paddingLeft: 4, minWidth: 120},
  chipsRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center'},
  chip: {
    backgroundColor: '#F5F5F5', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 4,
    marginBottom: 6,
  },
  chipActive: {backgroundColor: color.light_green},
  chipText: {fontSize: 10, color: color.textGray},
  chipTextActive: {color: color.green},
  actionRow: {flexDirection: 'row', gap: 8, marginTop: 6},
  manageBtn: {paddingVertical: 6, paddingHorizontal: 8, borderRadius: 8, borderWidth: 1, borderColor: color.outline, backgroundColor: 'white'},
  proposeBtn: {paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8, backgroundColor: color.primary, alignItems: 'center', justifyContent: 'center'},
  empty: {flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40},
  registerBtn: {
    flexDirection: 'row', alignItems: 'center',
    marginTop: 15, paddingVertical: 10, paddingHorizontal: 16,
    borderWidth: 1, borderColor: color.primary, borderRadius: scale(20),
  },
});
