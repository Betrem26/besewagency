import React, {useContext, useEffect, useState} from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  StyleSheet, ActivityIndicator,
} from 'react-native';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';
import {JobRequestContext} from '../../../Hooks/useContext/JobRequestContext';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Button from '../../../components/Button/Button';
import SuccessFailModal from '../../../components/modal/SuccessFailModal';

// The broker selects a registered worker and sends the household an anonymized proposal.
// Workers are fetched from the broker's registered roster.


import {PARTY_URL} from '../../../config/api';

import {DEMO_AVAILABLE_WORKERS} from '../../../services/demoData';

const TIER_COLORS = {gold: '#FFD700', silver: '#C0C0C0', bronze: '#CD7F32', probation: color.outline};

export default function AssignWorker({route, navigation}) {
  const {request} = route.params || {};
  const {userInfo} = useContext(AuthContext);
  const {sendProposal} = useContext(JobRequestContext);

  const [workers, setWorkers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedWorker, setSelectedWorker] = useState(null);
  const [proposedSalary, setProposedSalary] = useState(
    request?.salary_budget != null ? String(request.salary_budget) : '',
  );
  const [isAssigning, setIsAssigning] = useState(false);
  const [modal, setModal] = useState({visibility: false, message: '', fail: false, title: ''});

  const token = userInfo?.token || userInfo?.access_token;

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

  const sendWorkerProposal = async () => {
    if (!selectedWorker) {
      setModal({visibility: true, message: 'Please select a worker first', title: 'error', fail: true});
      return;
    }

    const salary = Number(proposedSalary);
    if (!Number.isFinite(salary) || salary <= 0) {
      setModal({visibility: true, message: 'Please enter a valid proposed salary', title: 'error', fail: true});
      return;
    }

    const requestId = request._id || request.id;
    const workerPartyId = selectedWorker.party_id || selectedWorker._id || selectedWorker.id;
    if (!requestId || !workerPartyId) {
      setModal({visibility: true, message: 'Request or worker details are unavailable', title: 'error', fail: true});
      return;
    }

    if (userInfo?.isDemo) {
      setModal({
        visibility: true,
        message: `An anonymized proposal for ${selectedWorker.full_name || 'the selected worker'} is ready to send. (Demo mode)`,
        title: 'Proposal Sent',
        fail: false,
      });
      return;
    }

    setIsAssigning(true);
    try {
      const services = selectedWorker.offered_services || request.required_services || [];
      const result = await sendProposal(requestId, {
        candidate_party_id: workerPartyId,
        reference_code: selectedWorker.reference_code || 'Verified candidate',
        job_type: request.job_type || services.join(', ') || 'Household services',
        experience_summary: `${selectedWorker.experience_years || 0} years experience${services.length ? ` · ${services.join(', ')}` : ''}`,
        trust_score: selectedWorker.trust_score || 0,
        trust_tier: selectedWorker.trust_tier || 'probation',
        id_verified: selectedWorker.id_verified || false,
        health_verified: selectedWorker.health_verified || false,
        tb_tested: selectedWorker.tb_tested || false,
        languages: Array.isArray(selectedWorker.languages)
          ? selectedWorker.languages.join(', ')
          : selectedWorker.languages,
        employer_rating: selectedWorker.average_rating,
        proposed_salary: `${salary.toLocaleString()} ${request.salary_currency || 'ETB'}/month`,
        proposed_salary_amount: salary,
        proposed_start_date: request.start_date || 'To be agreed',
      });

      if (!result?.success) {
        throw new Error(result?.message || 'The proposal was not sent.');
      }

      setModal({
        visibility: true,
        message: `An anonymized proposal has been sent for ${selectedWorker.full_name || 'the selected worker'}.`,
        title: 'Proposal Sent',
        fail: false,
      });
    } catch (e) {
      setModal({visibility: true, message: e.message || 'Could not send proposal', title: 'error', fail: true});
    } finally {
      setIsAssigning(false);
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
      <TransparentNav back={true} backLabel="Send Proposal" />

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

        {/* Proposal details */}
        {workers.length > 0 && (
          <View style={{marginTop: scale(20), marginBottom: scale(40)}}>
            <Text style={styles.sectionTitle}>Proposed Monthly Salary</Text>
            <TextInput
              value={proposedSalary}
              onChangeText={setProposedSalary}
              placeholder={`Amount in ${request.salary_currency || 'ETB'}`}
              keyboardType="numeric"
              style={styles.salaryInput}
            />
            <Text style={styles.proposalHint}>
              The household will receive an anonymized candidate proposal and can decide whether to proceed.
            </Text>
            <Button
              theme="primary"
              label={isAssigning ? 'Sending Proposal...' : selectedWorker ? 'Send Proposal' : 'Select a Worker First'}
              height={50}
              onPress={sendWorkerProposal}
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
  salaryInput: {
    borderWidth: 1, borderColor: color.outline, borderRadius: scale(8),
    paddingHorizontal: scale(12), paddingVertical: scale(10),
    color: color.textBlack, marginBottom: scale(8),
  },
  proposalHint: {
    ...textStyles.text_regular_gray, fontSize: scale(11),
    marginBottom: scale(12),
  },
  empty: {alignItems: 'center', padding: scale(30)},
  registerBtn: {
    marginTop: 12, paddingVertical: 8, paddingHorizontal: 16,
    borderWidth: 1, borderColor: color.primary, borderRadius: scale(20),
  },
});
