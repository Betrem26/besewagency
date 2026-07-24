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
import Button from '../../../components/Button/Button';
import SuccessFailModal from '../../../components/modal/SuccessFailModal';

// What this screen does:
// Broker picks one of their available workers and assigns them to a household request.
// Step 1: PATCH /worker-requests/:id/assign  (job-service — marks request as assigned)
// Step 2: POST  /household-assignments       (job-service — creates formal assignment record)
// Workers are fetched from GET /employer/employees (party-service — broker's registered workers).


import {PARTY_URL} from '../../../config/api';
import {
  assignWorkerToRequest,
  createHouseholdAssignment,
  updateWorkerAvailability,
} from '../../../services/BrokerApiService';
import {DEMO_AVAILABLE_WORKERS} from '../../../services/demoData';

const TIER_COLORS = {gold: '#FFD700', silver: '#C0C0C0', bronze: '#CD7F32', probation: color.outline};

export default function AssignWorker({route, navigation}) {
  const {request} = route.params || {};
  const {userInfo} = useContext(AuthContext);

  const [workers, setWorkers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedWorker, setSelectedWorker] = useState(null);
  const [isAssigning, setIsAssigning] = useState(false);
  const [modal, setModal] = useState({visibility: false, message: '', fail: false, title: ''});

  const token = userInfo?.token || userInfo?.access_token;
  const brokerPartyId = userInfo?.party_id || userInfo?.sub;
  const headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    ...(token ? {Authorization: `Bearer ${token}`} : {}),
  };

  useEffect(() => {
    if (userInfo?.isDemo) {
      setWorkers(DEMO_AVAILABLE_WORKERS);
      setIsLoading(false);
      return;
    }
    fetchAvailableWorkers();
  }, [userInfo, token]);

  const fetchAvailableWorkers = () => {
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
      .then(data => {
        const all = Array.isArray(data) ? data : data?.employees || data?.data || [];
        const normalized = Array.isArray(all) ? all : [];
        setWorkers(normalized.filter(w => !w.availability_status || w.availability_status === 'available'));
        setIsLoading(false);
      })
      .catch(() => {
        setWorkers([]);
        setIsLoading(false);
      });
  };

  const assign = async () => {
    if (!selectedWorker) {
      setModal({visibility: true, message: 'Please select a worker first', title: 'error', fail: true});
      return;
    }
    if (userInfo?.isDemo) {
      setModal({visibility: true, message: `${selectedWorker.full_name || 'Worker'} assigned successfully! (Demo mode)`, title: 'success', fail: false});
      return;
    }
    setIsAssigning(true);
    try {
      const workerPartyId = selectedWorker.party_id || selectedWorker._id;

      // Step 1: Mark the worker-request as assigned (job-service)
      if (request._id || request.id) {
        await assignWorkerToRequest(
          request._id || request.id,
          workerPartyId,
          brokerPartyId,
        );
      }

      // Step 2: Create a formal household assignment record (job-service)
      await createHouseholdAssignment({
        household_party_id:   request.household_party_id,
        household_company_id: request.household_company_id || request.household_party_id,
        worker_party_id:      workerPartyId,
        broker_party_id:      brokerPartyId,
        broker_company_id:    userInfo?.company_id || brokerPartyId,
        services:             request.required_services || [],
        employment_type:      request.employment_type || 'full-time',
        salary:               request.salary_budget,
        salary_currency:      request.salary_currency || 'ETB',
        schedule:             request.schedule,
        accommodation_provided: request.accommodation_provided || false,
        meals_provided:       request.meals_provided || false,
        start_date:           new Date().toISOString(),
        broker_commission_amount: request.salary_budget
          ? Math.round(request.salary_budget * 0.1)
          : undefined,
      });

      // Step 3: Mark worker as assigned on party-service (best effort)
      if (selectedWorker._id) {
        updateWorkerAvailability(selectedWorker._id, 'assigned').catch(() => {});
      }

      setIsAssigning(false);
      setModal({
        visibility: true,
        message: `${selectedWorker.full_name || 'Worker'} assigned successfully!`,
        title: 'success',
        fail: false,
      });
    } catch (e) {
      setIsAssigning(false);
      setModal({visibility: true, message: e.message || 'Assignment failed', title: 'error', fail: true});
    }
  };

  if (!request) {
    return (
      <View style={{flex: 1, alignItems: 'center', justifyContent: 'center'}}>
        <Text style={textStyles.text_regular_gray}>Request not found</Text>
      </View>
    );
  }

  return (
    <View style={{flex: 1, backgroundColor: color.white}}>
      <SuccessFailModal
        modalVisibility={modal.visibility}
        setModalVisibility={v => setModal({...modal, visibility: v})}
        title={modal.title}
        message={modal.message}
        fail={modal.fail}
        handleClose={() => {
          setModal({...modal, visibility: false});
          if (!modal.fail) navigation.goBack();
        }}
      />
      <TransparentNav back={true} backLabel="Assign Worker" />

      <ScrollView contentContainerStyle={{padding: scale(15)}} showsVerticalScrollIndicator={false}>

        {/* Request summary */}
        <View style={styles.requestCard}>
          <Text style={[textStyles.text_Bold, {fontSize: scale(15), marginBottom: 6}]}>
            Household Request
          </Text>
          <Text style={[textStyles.text_regular, {textTransform: 'capitalize'}]}>
            Services: {(request.required_services || []).join(', ')}
          </Text>
          <Text style={[textStyles.text_regular_gray, {fontSize: scale(12)}]}>
            📍 {request.location} • {request.employment_type}
          </Text>
          <Text style={[textStyles.text_regular_gray, {fontSize: scale(12)}]}>
            Budget: {request.salary_budget} {request.salary_currency || 'ETB'}/month
          </Text>
          {request.preferred_gender && request.preferred_gender !== 'any' && (
            <Text style={[textStyles.text_regular_gray, {fontSize: scale(12)}]}>
              Preferred: {request.preferred_gender} • {request.preferred_language || 'Any language'}
            </Text>
          )}
        </View>

        {/* Worker selection */}
        <Text style={styles.sectionTitle}>Select Available Worker</Text>
        {request.required_services?.length > 0 && (
          <View style={styles.matchHint}>
            <MaterialCommunityIcons name="filter-check" size={14} color={color.green} />
            <Text style={[textStyles.text_regular_gray, {fontSize: scale(11), marginLeft: 5, flex: 1}]}>
              Showing workers who offer: {request.required_services.join(', ')}
              {' '}— sorted by trust score
            </Text>
          </View>
        )}

        {isLoading ? (
          <ActivityIndicator color={color.primary} style={{margin: 20}} />
        ) : workers.length === 0 ? (
          <View style={styles.empty}>
            <MaterialCommunityIcons name="account-off-outline" size={50} color={color.outline} />
            <Text style={[textStyles.text_regular_gray, {marginTop: 8, textAlign: 'center'}]}>
              No available workers found
            </Text>
            <TouchableOpacity style={styles.registerBtn}
              onPress={() => navigation.navigate('register-domestic-worker')}>
              <Text style={[textStyles.text_regular, {color: color.primary}]}>+ Register a new worker</Text>
            </TouchableOpacity>
          </View>
        ) : (
          // Sort by: matching services first, then by trust score
          [...workers]
            .sort((a, b) => {
              const aMatch = (request.required_services || []).filter(s => (a.offered_services || []).includes(s)).length;
              const bMatch = (request.required_services || []).filter(s => (b.offered_services || []).includes(s)).length;
              if (bMatch !== aMatch) return bMatch - aMatch;
              return (b.trust_score || 0) - (a.trust_score || 0);
            })
            .map((w, i) => {
              const matchCount = (request.required_services || []).filter(s => (w.offered_services || []).includes(s)).length;
              const totalNeeded = (request.required_services || []).length;
              const isFullMatch = matchCount === totalNeeded && totalNeeded > 0;

              return (
                <TouchableOpacity key={i}
                  style={[styles.workerCard, selectedWorker?.id === w.id && styles.workerCardSelected]}
                  onPress={() => setSelectedWorker(w)}>

                  {/* Match indicator */}
                  <View style={[styles.matchBadge, {backgroundColor: isFullMatch ? color.light_green : matchCount > 0 ? color.light_yellow : color.white_primary}]}>
                    <MaterialCommunityIcons name={isFullMatch ? 'check-all' : matchCount > 0 ? 'check' : 'close'}
                      size={12} color={isFullMatch ? color.green : matchCount > 0 ? color.yellow : color.textGray} />
                    <Text style={[{fontSize: scale(10), marginLeft: 3,
                      color: isFullMatch ? color.green : matchCount > 0 ? color.yellow : color.textGray}]}>
                      {isFullMatch ? 'Full match' : matchCount > 0 ? `${matchCount}/${totalNeeded} services` : 'No service match'}
                    </Text>
                  </View>

                  <View style={{flexDirection: 'row', alignItems: 'flex-start', marginTop: 6}}>
                    <View style={styles.workerLeft}>
                      <MaterialCommunityIcons name="account-circle" size={scale(46)}
                        color={selectedWorker?.id === w.id ? color.primary : color.outline} />
                    </View>
                    <View style={{flex: 1}}>
                      <Text style={[textStyles.text_Bold, {fontSize: scale(14)}]}>
                        {w.full_name || 'Domestic Worker'}
                      </Text>
                      <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
                        <Text style={[textStyles.text_regular_gray, {fontSize: scale(11)}]}>
                          Trust: {w.trust_score ?? 0}/100
                        </Text>
                        {w.trust_tier && (
                          <View style={[styles.tierBadge, {backgroundColor: TIER_COLORS[w.trust_tier]}]}>
                            <Text style={{color: 'white', fontSize: scale(9), textTransform: 'capitalize'}}>{w.trust_tier}</Text>
                          </View>
                        )}
                      </View>
                      <Text style={[textStyles.text_regular_gray, {fontSize: scale(11)}]}>
                        📍 {w.preferred_location || 'Location not set'} • ⭐ {w.average_rating?.toFixed(1) ?? '0.0'} ({w.completed_assignments ?? 0} jobs)
                      </Text>
                      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4}}>
                        {(w.offered_services || []).map((s, j) => {
                          const needed = (request.required_services || []).includes(s);
                          return (
                            <View key={j} style={[styles.serviceTag, needed && {backgroundColor: color.light_green}]}>
                              <Text style={{fontSize: scale(10), textTransform: 'capitalize',
                                color: needed ? color.green : color.primary}}>{s}</Text>
                            </View>
                          );
                        })}
                      </View>
                    </View>
                    <View style={styles.verifyCol}>
                      <MaterialCommunityIcons name="card-account-details-outline" size={14}
                        color={w.id_verified ? color.green : color.outline} />
                      <MaterialCommunityIcons name="medical-bag" size={14}
                        color={w.health_verified ? color.green : color.outline} />
                      <MaterialCommunityIcons name="shield-check-outline" size={14}
                        color={w.background_checked ? color.green : color.outline} />
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
        )}

        {/* Assign button */}
        {workers.length > 0 && (
          <View style={{marginTop: scale(20), marginBottom: scale(40)}}>
            <Button
              theme="primary"
              label={isAssigning ? 'Assigning...' : selectedWorker ? 'Assign This Worker' : 'Select a Worker First'}
              height={50}
              onPress={assign}
            />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  requestCard: {
    backgroundColor: color.light_primary, borderRadius: scale(12),
    padding: scale(14), marginBottom: scale(15), gap: 4,
  },
  sectionTitle: {...textStyles.text_Bold, fontSize: scale(15), marginBottom: scale(6)},
  matchHint: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: color.light_green, borderRadius: scale(8),
    padding: scale(8), marginBottom: scale(10),
  },
  matchBadge: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: scale(8), paddingHorizontal: scale(8), paddingVertical: scale(3),
    alignSelf: 'flex-start',
  },
  workerCard: {
    backgroundColor: color.white_primary, borderRadius: scale(12),
    padding: scale(12), marginBottom: scale(10),
    borderWidth: 2, borderColor: 'transparent',
  },
  workerCardSelected: {borderColor: color.primary, backgroundColor: color.light_primary},
  workerLeft: {marginRight: 10},
  tierBadge: {borderRadius: 10, paddingHorizontal: 6, paddingVertical: 2},
  serviceTag: {
    backgroundColor: color.light_primary, borderRadius: 10,
    paddingHorizontal: 6, paddingVertical: 2,
  },
  verifyCol: {gap: 4, alignItems: 'center', justifyContent: 'center', paddingLeft: 6},
  empty: {alignItems: 'center', padding: scale(30)},
  registerBtn: {
    marginTop: 12, paddingVertical: 8, paddingHorizontal: 16,
    borderWidth: 1, borderColor: color.primary, borderRadius: scale(20),
  },
});
