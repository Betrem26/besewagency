/**
 * WorkerProfile — hub for everything related to one domestic worker
 *
 * Accessed from MyWorkers by tapping a worker card.
 * Consolidates all dispersed screens into one place:
 *   Trust Score section → navigate to TrustScoreDashboard
 *   ID Verification     → navigate to WorkerVerification (ID tab)
 *   Health Verification → navigate to WorkerVerification (Health tab)
 *   References          → navigate to ReferenceSystem
 *   Training            → navigate to TrainingScreen
 *   Assignment history  → GET /household-assignments/worker/:partyId
 *   Assign to household → navigate to HouseholdRequests
 *   Rate worker         → rate after completed assignment
 */
import React, {useCallback, useContext, useEffect, useState} from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert, RefreshControl, StatusBar, Image,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {launchCamera, launchImageLibrary} from 'react-native-image-picker';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {color} from '../../../styles/Styles';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';
import {TrustScoreContext, getTrustTier} from '../../../Hooks/useContext/TrustScoreContext';
import TrustScoreBadge from '../../../components/TrustScore/TrustScoreBadge';
import {PartyContext} from '../../../Hooks/useContext/PartyContext';
import {getAssignmentsByWorker, updateWorkerAvailability, saveWorkerLocally} from '../../../services/BrokerApiService';

import {getUnifiedTrustScore, getUnifiedTrustTier} from '../../../utils/trustScoreCalculator';

const TIER_COLORS = {Gold: '#FFD700', Silver: '#A8A9AD', Bronze: '#CD7F32', Probation: '#F44336'};
const TIER_BG     = {Gold: '#FFF9E6', Silver: '#F5F5F5', Bronze: '#FBF0E6', Probation: '#FFEBEE'};

export default function WorkerProfile({navigation, route}) {
  const {worker: workerParam} = route.params || {};
  const {userInfo} = useContext(AuthContext);
  const {getScore, loadScoreData, getScoreData, updateScoreData} = useContext(TrustScoreContext);
  const {updatePartyProfile} = useContext(PartyContext);

  const [worker, setWorker]         = useState(workerParam || {});
  const [assignments, setAssignments] = useState([]);
  const [loadingAssign, setLoadingAssign] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [scoreLoaded, setScoreLoaded] = useState(false);

  const workerPartyId   = worker.party_id || worker._id;
  const workerName      = worker.full_name || worker.name || 'Worker';

  const [workerPhotoUri, setWorkerPhotoUri] = useState(
    worker.photo_url || worker.profile_photo_url || worker.photo || null
  );

  useEffect(() => {
    if (workerPartyId) {
      AsyncStorage.getItem(`worker_photo_${workerPartyId}`).then(uri => {
        if (uri) setWorkerPhotoUri(uri);
      }).catch(() => {});
    }
  }, [workerPartyId]);

  const handleWorkerImageResponse = useCallback(async (response) => {
    if (response?.didCancel) return;
    if (response?.assets && response.assets.length > 0) {
      const uri = response.assets[0].uri;
      if (!uri) return;
      setWorkerPhotoUri(uri);
      try {
        // Always save locally first so UI reflects the change immediately
        if (workerPartyId) {
          await AsyncStorage.setItem(`worker_photo_${workerPartyId}`, uri);
          const updatedWorker = {...worker, photo_url: uri, profile_photo_url: uri, photo: uri};
          setWorker(updatedWorker);
          if (typeof saveWorkerLocally === 'function') {
            await saveWorkerLocally(updatedWorker).catch(() => {});
          }
        }
        // Upload to the party-service server via multipart (same as broker)
        // Pass party_id in updates so updatePartyProfile targets the worker's party profile
        if (typeof updatePartyProfile === 'function' && workerPartyId) {
          const result = await updatePartyProfile(
            {party_id: workerPartyId},
            {photo: uri},
          );
          if (result?.success && result?.data?.photo) {
            // Update cached URI with the server-returned photo URL
            const serverPhoto = result.data.photo;
            await AsyncStorage.setItem(`worker_photo_${workerPartyId}`, serverPhoto);
            setWorkerPhotoUri(serverPhoto);
          }
        }
        Alert.alert('Success', 'Worker photo updated successfully!');
      } catch (_) {
        Alert.alert('Saved', 'Worker photo saved on device!');
      }
    }
  }, [workerPartyId, worker, updatePartyProfile]);

  const handlePickWorkerPhoto = useCallback(() => {
    Alert.alert(
      'Worker Photo',
      'Select photo source for domestic worker:',
      [
        {
          text: '📷 Take Photo',
          onPress: () => launchCamera({mediaType: 'photo', quality: 0.8}, handleWorkerImageResponse),
        },
        {
          text: '🖼️ Choose from Gallery',
          onPress: () => launchImageLibrary({mediaType: 'photo', quality: 0.8}, handleWorkerImageResponse),
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ],
    );
  }, [handleWorkerImageResponse]);
  const scoreData = getScoreData(workerPartyId || 'unknown');
  const unifiedScore = getUnifiedTrustScore(worker, scoreData);
  const unifiedTier = getUnifiedTrustTier(unifiedScore);
  const tierLabel = unifiedTier.label;
  const tierColor = unifiedTier.color;
  const tierBg = unifiedTier.bg;

  const scoreResult = getScore(workerPartyId || 'unknown');
  const {total, breakdown} = scoreResult;

  const load = useCallback(async () => {
    if (!workerPartyId) return;

    // Step 1: Read existing score data directly from AsyncStorage (not state — avoids timing issues)
    let savedData = {};
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const raw = await AsyncStorage.getItem(`trustScore_${workerPartyId}`);
      if (raw) savedData = JSON.parse(raw);
    } catch (_) {}

    // Step 2: Merge worker verification flags — never downgrade a flag already set to true
    const merged = {
      ...savedData,
      national_id_verified:  worker.id_verified       || savedData.national_id_verified  || false,
      medical_cert_valid:    worker.health_verified    || savedData.medical_cert_valid    || false,
      tb_test_negative:      (worker.tb_result === 'Negative') || savedData.tb_test_negative || false,
      criminal_record_clean: worker.background_checked || savedData.criminal_record_clean || false,
      avg_rating:            worker.average_rating > 0 ? worker.average_rating : (savedData.avg_rating || 0),
      completion_rate:       worker.completed_assignments > 0 ? 80 : (savedData.completion_rate || 0),
    };

    // Step 3: Save merged data back into context (triggers re-render with correct score)
    updateScoreData(workerPartyId, merged);
    setScoreLoaded(true);

    setLoadingAssign(true);
    try {
      const data = await getAssignmentsByWorker(workerPartyId);
      const list = Array.isArray(data) ? data : data?.assignments || data?.data || [];
      setAssignments(list);

      // After loading assignments, recalculate trust score and push to party-service
      // so the worker's profile stays up-to-date
      const {total: newTotal} = getScore(workerPartyId);
      if (newTotal > 0 && newTotal !== worker.trust_score) {
        updateDomesticWorkerProfile(workerPartyId, {
          trust_score: newTotal,
          trust_tier:
            newTotal >= 85 ? 'gold' :
            newTotal >= 70 ? 'silver' :
            newTotal >= 55 ? 'bronze' : 'probation',
        }).catch(() => {}); // best-effort
      }
    } catch (_) {
      setAssignments([]);
    } finally {
      setLoadingAssign(false);
    }
  }, [workerPartyId, worker]);

  useEffect(() => { load(); }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const isAvailable = !worker.availability_status || worker.availability_status === 'available';
  const currentStatus = worker.availability_status || worker._liveStatus || 'available';
  const activeAssignment = assignments.find(a => a.status === 'active');

  // Verification checklist items — matches UNIFIED scoring system (trustScoreCalculator.js)
  // Show the HIGHER-value option to encourage completing best verification
  const checks = [
    {key: 'id',         label: scoreData.fayda_id_verified ? 'Fayda ID Verified' : 'National ID Verified',     
     done: scoreData.fayda_id_verified || scoreData.national_id_verified || worker.id_verified,  
     pts: scoreData.fayda_id_verified ? 30 : 15, 
     route: 'worker-verification', routeParams: {initialTab: 0}, icon: 'card-account-details-outline', color: '#3680E1'},
    
    {key: 'health',     label: scoreData.full_medical_cert ? 'Full Medical Certificate' : 'Health Certificate',       
     done: scoreData.full_medical_cert || scoreData.medical_cert_valid || worker.health_verified, 
     pts: scoreData.full_medical_cert ? 25 : 12, 
     route: 'worker-verification', routeParams: {initialTab: 1}, icon: 'heart-pulse', color: '#E91E63'},
    
    {key: 'guarantor',  label: 'Guarantor Verified',       
     done: scoreData.guarantor_verified || scoreData.family_refs_verified, 
     pts: 20, route: 'references', routeParams: {}, icon: 'account-multiple-check',  color: '#9C27B0'},
    
    {key: 'background', label: 'Police Clearance',
     done: scoreData.police_clearance || scoreData.criminal_record_clean || worker.background_checked,
     pts: 10, route: 'worker-verification', routeParams: {candidateId: workerPartyId, candidateName: workerName, initialTab: 0}, icon: 'shield-check-outline', color: '#4CAF50'},

    {key: 'work_ref',   label: 'Work Reference',
     done: scoreData.work_reference_verified || scoreData.employer_refs_positive,
     pts: 5, route: 'references', routeParams: {candidateId: workerPartyId, candidateName: workerName}, icon: 'briefcase-check-outline', color: '#00897B'},
    
    {key: 'training',   label: 'Training Certificate',       
     done: scoreData.training_certified || scoreData.training_completed || scoreData.first_aid_certified,     
     pts: 10,  
     route: 'training',   routeParams: {workerId: workerPartyId, workerName}, icon: 'school-outline', color: '#FF7043'},
  ];

  const completedChecks = checks.filter(c => c.done).length;
  // Use actual breakdown from unified calculator instead of summing checklist pts
  const {breakdown: scoreBreakdown} = scoreResult;
  const totalPtsGained  = (scoreBreakdown?.identity || 0) + (scoreBreakdown?.health || 0) + (scoreBreakdown?.guarantor || 0) + (scoreBreakdown?.background || 0) + (scoreBreakdown?.skills || 0);
  const totalPtsMax     = 100;


  // Primary Actions — keep only broker-relevant actions for worker evaluation
  const ACTIONS = [
    {label: 'Contract',     icon: 'file-document-outline',        color: '#4CAF50', bg: '#E8F5E9',
     onPress: () => navigation.navigate('create-contract', {workerId: workerPartyId, workerName, householdId: worker?.household_party_id || worker?.household_id, householdName: worker?.household_name || 'Household'})},
    {label: 'Ratings',      icon: 'star-outline',                  color: '#F59E0B', bg: '#FFFBEB',
     onPress: () => navigation.navigate('feedback-history', {workerId: workerPartyId, workerName})},
  ];

  return (
    <View style={s.root}>
      <StatusBar backgroundColor={color.primary} barStyle="light-content" />

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()}>
          <AntDesign name="arrowleft" size={20} color="#fff" />
        </TouchableOpacity>
        <View style={{flex: 1}}>
          <Text style={s.headerTitle} numberOfLines={1}>{workerName}</Text>
          <Text style={s.headerSub}>Domestic Worker Profile</Text>
        </View>
        <View style={[s.tierChip, {backgroundColor: tierBg, borderColor: tierColor}]}>
          <Text style={[s.tierText, {color: tierColor}]}>{tierLabel}</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={s.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[color.primary]} />}>

        {/* ── Hero card ── */}
        <View style={s.heroCard}>
          <TouchableOpacity onPress={handlePickWorkerPhoto} style={s.workerAvatarWrap} activeOpacity={0.85}>
            {workerPhotoUri ? (
              <Image source={{uri: workerPhotoUri}} style={s.workerAvatarImg} />
            ) : (
              <TrustScoreBadge score={unifiedScore} size="lg" showTierLabel={false} />
            )}
            <View style={s.workerCamBadge}>
              <MaterialCommunityIcons name="camera" size={11} color="#fff" />
            </View>
          </TouchableOpacity>
          <View style={{flex: 1, marginLeft: 14}}>
            <Text style={s.heroName}>{workerName}</Text>
            <Text style={s.heroSub}>📍 {worker.preferred_location || worker.region || 'Location not set'}</Text>
            {(worker.working_days?.length || worker.available_hours || worker.employment_type) && (
              <Text style={s.heroSub}>
                🕒 {worker.working_days?.length ? worker.working_days.join(', ') : worker.employment_type}{worker.available_hours ? ` · ${worker.available_hours}` : ''}
              </Text>
            )}
            <TouchableOpacity onPress={() => navigation.navigate('feedback-history', {workerId: workerPartyId, workerName})} activeOpacity={0.7}>
              <Text style={[s.heroSub, {textDecorationLine: worker.average_rating > 0 ? 'underline' : 'none'}]}>
                ⭐ {worker.average_rating?.toFixed(1) ?? '0.0'} · {worker.completed_assignments ?? assignments.filter(a => a.status === 'completed').length} jobs completed
                {worker.average_rating > 0 ? '  →' : ''}
              </Text>
            </TouchableOpacity>
            {!!(worker.salary_expectation || worker.expected_salary || worker.monthly_salary || worker.salary_budget || worker.salary) && (
              <Text style={s.heroSub}>
                💵 Expected Salary: {Number(worker.salary_expectation || worker.expected_salary || worker.monthly_salary || worker.salary_budget || worker.salary).toLocaleString()} ETB/mo
              </Text>
            )}
            {/* Services */}
            <View style={s.servicesRow}>
              {(worker.offered_services || []).slice(0, 4).map((sv, i) => (
                <View key={i} style={s.serviceTag}>
                  <Text style={s.serviceText}>{sv}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* ── Status banner ── */}
        <View style={[s.statusBanner, {
          backgroundColor: currentStatus === 'available' ? color.light_green :
                          currentStatus === 'assigned' ? '#E3F2FD' :
                          currentStatus === 'on_hold' ? '#FFF3E0' : '#FFEBEE'
        }]}>
          <MaterialCommunityIcons
            name={currentStatus === 'available' ? 'check-circle-outline' :
                  currentStatus === 'assigned' ? 'briefcase-outline' :
                  currentStatus === 'on_hold' ? 'pause-circle-outline' : 'close-circle-outline'}
            size={18}
            color={currentStatus === 'available' ? color.green :
                   currentStatus === 'assigned' ? '#1976D2' :
                   currentStatus === 'on_hold' ? '#FF9800' : '#F44336'}
          />
          <Text style={[s.statusText, {
            color: currentStatus === 'available' ? color.green :
                   currentStatus === 'assigned' ? '#1976D2' :
                   currentStatus === 'on_hold' ? '#FF9800' : '#F44336'
          }]}>
            {currentStatus === 'available' ? 'Available for assignment' :
             currentStatus === 'assigned' ? 'Currently placed with household' :
             currentStatus === 'on_hold' ? 'On hold - temporarily unavailable' : 'Unavailable for work'}
          </Text>
          {currentStatus === 'available' && (
            <TouchableOpacity
              style={s.assignNowBtn}
              onPress={() => navigation.navigate('broker-requests')}>
              <Text style={s.assignNowText}>Assign Now</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* ── Verification & Trust ── */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>Verification & Trust Score</Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('trust-score', {
                candidateId: workerPartyId,
                candidateName: workerName,
              })}>
              <Text style={s.sectionLink}>Full Score →</Text>
            </TouchableOpacity>
          </View>

          {/* Professional Score Cards */}
          <View style={s.scoreCardsRow}>
            {/* Trust Score Card */}
            <View style={[s.scoreCard, {borderColor: tierColor + '40', backgroundColor: tierBg}]}>
              <View style={[s.circularProgress, {borderColor: tierColor + '20'}]}>
                <View style={[s.circularProgressInner, {
                  borderTopColor: tierColor,
                  borderRightColor: tierColor,
                  borderBottomColor: unifiedScore >= 50 ? tierColor : 'transparent',
                  borderLeftColor: unifiedScore >= 75 ? tierColor : 'transparent',
                  transform: [{rotate: '-45deg'}]
                }]} />
                <View style={s.circularProgressCenter}>
                  <Text style={[s.scoreCardNumber, {color: tierColor}]}>{unifiedScore || 0}</Text>
                  <Text style={[s.scoreCardLabel, {color: tierColor}]}>Score</Text>
                </View>
              </View>
              <Text style={[s.scoreCardTier, {color: tierColor}]}>{tierLabel}</Text>
            </View>

            {/* Profile Completion Card */}
            <View style={[s.scoreCard, {borderColor: '#E0E7FF', backgroundColor: '#F8FAFF'}]}>
              <View style={[s.circularProgress, {borderColor: '#E0E7FF'}]}>
                <View style={[s.circularProgressInner, {
                  borderTopColor: color.primary,
                  borderRightColor: color.primary,
                  borderBottomColor: completedChecks >= checks.length/2 ? color.primary : 'transparent',
                  borderLeftColor: completedChecks >= checks.length*0.75 ? color.primary : 'transparent',
                  transform: [{rotate: '-45deg'}]
                }]} />
                <View style={s.circularProgressCenter}>
                  <Text style={[s.scoreCardNumber, {color: color.primary}]}>
                    {checks.length > 0 ? Math.round((completedChecks/checks.length)*100) : 0}%
                  </Text>
                  <Text style={[s.scoreCardLabel, {color: color.primary}]}>Done</Text>
                </View>
              </View>
              <Text style={[s.scoreCardTier, {color: color.primary}]}>
                {completedChecks}/{checks.length} Verified
              </Text>
            </View>
          </View>

          {/* Points Summary Bar */}
          <View style={s.pointsSummary}>
            <MaterialCommunityIcons name="star-circle" size={16} color="#F59E0B" />
            <Text style={s.pointsSummaryText}>
              <Text style={s.pointsSummaryBold}>{totalPtsGained} points</Text> earned of {totalPtsMax} possible
            </Text>
          </View>

          {/* Checklist */}
          {checks.map(chk => (
            <TouchableOpacity
              key={chk.key}
              style={s.checkRow}
              onPress={() => chk.route && navigation.navigate(chk.route, {
                candidateId: workerPartyId,
                candidateName: workerName,
                ...(chk.routeParams || {}),
              })}
              activeOpacity={chk.route ? 0.7 : 1}>
              <View style={[s.checkIcon, {backgroundColor: chk.done ? chk.color + '18' : '#F5F5F5'}]}>
                <MaterialCommunityIcons
                  name={chk.done ? 'check-circle' : chk.icon}
                  size={20}
                  color={chk.done ? chk.color : color.outline}
                />
              </View>
              <View style={{flex: 1, marginLeft: 10}}>
                <Text style={[s.checkLabel, {color: chk.done ? '#111827' : color.textGray}]}>
                  {chk.label}
                  {chk.key === 'training' && scoreData.completed_trainings?.length > 0 
                    ? ` (${scoreData.completed_trainings.length})` 
                    : ''}
                </Text>
                <Text style={s.checkSub}>
                  {chk.done
                    ? chk.key === 'training'
                      ? `${scoreData.completed_trainings?.length || 1} training${(scoreData.completed_trainings?.length || 1) > 1 ? 's' : ''} recorded · Tap to add more`
                      : 'Verified ✓'
                    : chk.key === 'training'
                      ? 'Add training certificate'
                      : chk.route
                        ? 'Tap to complete'
                        : 'Pending verification'}{chk.done && chk.key === 'training' ? '' : ' · up to '}{chk.done ? '+' : '+'}{chk.pts} pts
                </Text>
              </View>
              {chk.done ? (
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
                  <View style={{borderWidth: 1, borderColor: chk.color, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, backgroundColor: chk.color + '15'}}>
                    <Text style={{fontFamily: 'Nunito-Bold', fontSize: scale(9), color: chk.color}}>
                      {['work_ref', 'background', 'training'].includes(chk.key) ? '+ Add / Edit' : 'Edit / View'}
                    </Text>
                  </View>
                  <MaterialCommunityIcons name="check-circle" size={16} color={chk.color} />
                </View>
              ) : chk.route ? (
                <AntDesign name="arrowright" size={14} color={color.primary} />
              ) : null}
            </TouchableOpacity>
          ))}
        </View>


        {/* ── Quick Actions — only non-registration actions ── */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Actions</Text>
          <View style={s.actionsGrid}>
            {ACTIONS.map((a, i) => (
              <TouchableOpacity key={i} style={[s.actionTile, {backgroundColor: a.bg}]} onPress={a.onPress}>
                <MaterialCommunityIcons name={a.icon} size={24} color={a.color} />
                <Text style={[s.actionLabel, {color: a.color}]}>{a.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ── Assignment History ── */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Assignment History</Text>
          {loadingAssign ? (
            <ActivityIndicator color={color.primary} style={{margin: 20}} />
          ) : assignments.length === 0 ? (
            <View style={s.emptyAssign}>
              <MaterialCommunityIcons name="briefcase-off-outline" size={36} color={color.outline} />
              <Text style={s.emptyAssignText}>No assignments yet</Text>
            </View>
          ) : (
            assignments.map((a, i) => (
              <AssignmentRow key={a._id || a.id || i} assignment={a} />
            ))
          )}
        </View>

        <View style={{height: 30}} />
      </ScrollView>
    </View>
  );
}

function AssignmentRow({assignment: a}) {
  const STATUS_COLOR = {
    active:     {color: color.green,  bg: color.light_green, label: 'Active'},
    completed:  {color: '#607D8B',    bg: '#ECEFF1',          label: 'Completed'},
    terminated: {color: '#F44336',    bg: '#FFEBEE',          label: 'Terminated'},
    suspended:  {color: '#FF9800',    bg: '#FFF3E0',          label: 'Suspended'},
  };
  const st = STATUS_COLOR[a.status] || STATUS_COLOR.completed;

  return (
    <View style={s.assignRow}>
      <View style={[s.assignIcon, {backgroundColor: st.bg}]}>
        <MaterialCommunityIcons name="home-outline" size={18} color={st.color} />
      </View>
      <View style={{flex: 1, marginLeft: 10}}>
        <Text style={s.assignHousehold}>
          {a.household_name || a.household_party_id || 'Household'}
        </Text>
        <Text style={s.assignMeta}>
          {(a.services || []).join(', ') || a.employment_type || '—'} ·{' '}
          {a.salary ? `${Number(a.salary).toLocaleString()} ETB` : '—'}
        </Text>
        <Text style={s.assignDate}>
          {a.start_date ? new Date(a.start_date).toLocaleDateString() : '—'}
          {a.end_date ? ` → ${new Date(a.end_date).toLocaleDateString()}` : ' → Present'}
        </Text>
      </View>
      <View style={[s.assignChip, {backgroundColor: st.bg}]}>
        <Text style={[s.assignChipText, {color: st.color}]}>{st.label}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root:   {flex: 1, backgroundColor: '#F4F6FB'},
  header: {
    backgroundColor: color.primary, paddingTop: 48, paddingBottom: 14,
    paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(18), color: '#fff'},
  headerSub:   {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: 'rgba(255,255,255,0.75)'},
  tierChip: {
    borderWidth: 1.5, borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  tierText: {fontFamily: 'Nunito-Bold', fontSize: scale(11)},
  scroll:   {padding: 14, paddingBottom: 20, gap: 14},

  heroCard: {
    backgroundColor: color.white, borderRadius: 16, padding: 16,
    flexDirection: 'row', alignItems: 'flex-start', elevation: 2,
  },
  workerAvatarWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  workerAvatarImg: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: color.primary,
  },
  workerCamBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    backgroundColor: '#F97316',
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroName: {fontFamily: 'Nunito-Bold', fontSize: scale(16), color: '#111827'},
  heroSub:  {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: color.textGray, marginTop: 2},
  servicesRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 6},
  serviceTag:  {backgroundColor: color.light_primary, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2},
  serviceText: {fontSize: scale(10), color: color.primary, fontFamily: 'Kanit-Regular', textTransform: 'capitalize'},

  statusBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    borderRadius: 12, padding: 12,
  },
  statusText: {fontFamily: 'Nunito-Bold', fontSize: scale(12), flex: 1},
  assignNowBtn: {
    backgroundColor: color.primary, borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 6,
  },
  assignNowText: {fontFamily: 'Nunito-Bold', fontSize: scale(11), color: '#fff'},

  section: {
    backgroundColor: color.white, borderRadius: 16, padding: 14, elevation: 2,
  },
  sectionHeader: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12},
  sectionTitle:  {fontFamily: 'Nunito-Bold', fontSize: scale(14), color: '#111827'},
  sectionLink:   {fontFamily: 'Nunito-Bold', fontSize: scale(12), color: color.primary},

  // Professional Score Cards (replaces progress bar)
  scoreCardsRow: {
    flexDirection: 'row', gap: 12, marginBottom: 16,
  },
  scoreCard: {
    flex: 1, borderRadius: 16, borderWidth: 2,
    padding: 16, alignItems: 'center', gap: 10,
    elevation: 1, shadowColor: '#000', shadowOpacity: 0.05,
    shadowOffset: {width: 0, height: 2}, shadowRadius: 4,
  },
  circularProgress: {
    width: 80, height: 80, borderRadius: 40,
    borderWidth: 6, alignItems: 'center', justifyContent: 'center',
    position: 'relative',
  },
  circularProgressInner: {
    position: 'absolute', width: 68, height: 68, borderRadius: 34,
    borderWidth: 6, borderColor: 'transparent',
  },
  circularProgressCenter: {
    alignItems: 'center', justifyContent: 'center',
  },
  scoreCardNumber: {
    fontFamily: 'Nunito-Bold', fontSize: scale(20),
  },
  scoreCardLabel: {
    fontFamily: 'Kanit-Regular', fontSize: scale(9), marginTop: -2,
  },
  scoreCardTier: {
    fontFamily: 'Nunito-Bold', fontSize: scale(12), textAlign: 'center',
  },
  pointsSummary: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#FFFBEB', borderRadius: 10, padding: 12,
    marginBottom: 16, borderWidth: 1, borderColor: '#FDE68A',
  },
  pointsSummaryText: {
    flex: 1, fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#92400E',
  },
  pointsSummaryBold: {
    fontFamily: 'Nunito-Bold', color: '#B45309',
  },

  progressWrap: {marginBottom: 12},
  progressTrack: {
    height: 6, backgroundColor: '#E5E7EB', borderRadius: 3, overflow: 'hidden',
  },
  progressFill:  {height: '100%', borderRadius: 3},
  progressText:  {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: color.textGray, marginTop: 4},

  checkRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 10, borderBottomWidth: 1, borderColor: '#F3F4F6',
  },
  checkIcon: {
    width: 38, height: 38, borderRadius: 19,
    alignItems: 'center', justifyContent: 'center',
  },
  checkLabel: {fontFamily: 'Nunito-Bold', fontSize: scale(13)},
  checkSub:   {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: color.textGray, marginTop: 1},


  actionsGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4},
  actionTile: {
    width: '30%', alignItems: 'center', paddingVertical: 14,
    borderRadius: 12, gap: 6,
  },
  actionLabel: {fontFamily: 'Kanit-Regular', fontSize: scale(10), textAlign: 'center'},

  emptyAssign: {alignItems: 'center', padding: 20},
  emptyAssignText: {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: color.textGray, marginTop: 6},

  assignRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 10, borderBottomWidth: 1, borderColor: '#F3F4F6',
  },
  assignIcon: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center',
  },
  assignHousehold: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#111827'},
  assignMeta:      {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: color.textGray, marginTop: 1},
  assignDate:      {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: color.textGray, marginTop: 1},
  assignChip: {paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8},
  assignChipText: {fontFamily: 'Kanit-Regular', fontSize: scale(9)},
});
