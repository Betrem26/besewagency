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
  ActivityIndicator, Alert, RefreshControl, StatusBar,
} from 'react-native';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {color} from '../../../styles/Styles';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';
import {TrustScoreContext, getTrustTier} from '../../../Hooks/useContext/TrustScoreContext';
import TrustScoreBadge from '../../../components/TrustScore/TrustScoreBadge';
import {getAssignmentsByWorker, updateWorkerAvailability, updateDomesticWorkerProfile} from '../../../services/BrokerApiService';
import {getProposalCoverageItems} from './proposalCoverage';

const TIER_COLORS = {Gold: '#FFD700', Silver: '#A8A9AD', Bronze: '#CD7F32', Probation: '#F44336'};
const TIER_BG     = {Gold: '#FFF9E6', Silver: '#F5F5F5', Bronze: '#FBF0E6', Probation: '#FFEBEE'};

export default function WorkerProfile({navigation, route}) {
  const {worker: workerParam} = route.params || {};
  const {userInfo} = useContext(AuthContext);
  const {getScore, loadScoreData, getScoreData, updateScoreData} = useContext(TrustScoreContext);

  const [worker, setWorker]         = useState(workerParam || {});
  const [assignments, setAssignments] = useState([]);
  const [loadingAssign, setLoadingAssign] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const workerPartyId   = worker.party_id || worker._id;
  const workerName      = worker.full_name || worker.name || 'Worker';
  const tier            = (worker.trust_tier || 'probation');
  const tierLabel       = tier.charAt(0).toUpperCase() + tier.slice(1);
  const tierColor       = TIER_COLORS[tierLabel] || color.outline;
  const tierBg          = TIER_BG[tierLabel]    || '#F5F5F5';

  const scoreResult = getScore(workerPartyId || 'unknown');
  const {total, breakdown} = scoreResult;
  const scoreData = getScoreData(workerPartyId || 'unknown');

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

  const handleMarkUnavailable = () => {
    Alert.alert(
      'Mark as Unavailable',
      `Set ${workerName} as unavailable?`,
      [
        {text: 'Cancel', style: 'cancel'},
        {text: 'Yes', onPress: async () => {
          await updateWorkerAvailability(workerPartyId, 'unavailable').catch(() => {});
          setWorker(w => ({...w, availability_status: 'unavailable'}));
        }},
      ],
    );
  };

  const isAvailable = !worker.availability_status || worker.availability_status === 'available';
  const activeAssignment = assignments.find(a => a.status === 'active');

  // Verification checklist items — all items route to their verification screens
  const checks = [
    {key: 'id',         label: 'National ID Verified',     done: scoreData.national_id_verified || worker.id_verified,  pts: 10, route: 'worker-verification', routeParams: {initialTab: 0}, icon: 'card-account-details-outline', color: '#3680E1'},
    {key: 'health',     label: 'Health Certificate',       done: scoreData.medical_cert_valid   || worker.health_verified, pts: 10, route: 'worker-verification', routeParams: {initialTab: 1}, icon: 'heart-pulse',                   color: '#E91E63'},
    {key: 'background', label: 'Background Check',         done: scoreData.criminal_record_clean || worker.background_checked, pts: 5, route: 'worker-verification', routeParams: {initialTab: 0}, icon: 'shield-check-outline',         color: '#4CAF50'},
    {key: 'refs',       label: 'References (2+)',          done: scoreData.employer_refs_positive, pts: 10, route: 'references', routeParams: {}, icon: 'account-multiple-check',  color: '#9C27B0'},
    {key: 'training',   label: 'Training Completed',       done: scoreData.training_completed,     pts: 3,  route: 'training',   routeParams: {}, icon: 'school-outline',           color: '#FF7043'},
  ];

  const completedChecks = checks.filter(c => c.done).length;
  const totalPtsGained  = checks.filter(c => c.done).reduce((s, c) => s + c.pts, 0);
  const totalPtsMax     = checks.reduce((s, c) => s + c.pts, 0);
  const coverageItems   = getProposalCoverageItems({worker, scoreData, assignments});

  // Primary Actions — clean & non-redundant
  const ACTIONS = [
    {label: 'Trust Score',  icon: 'shield-star-outline',          color: '#FF9800', bg: '#FFF3E0',
     onPress: () => navigation.navigate('trust-score', {candidateId: workerPartyId, candidateName: workerName})},
    {label: 'Edit Info',    icon: 'pencil-outline',               color: '#3680E1', bg: '#E3F2FD',
     onPress: () => navigation.navigate('edit-worker', {worker})},
    {label: 'Assign',       icon: 'home-search-outline',          color: '#3680E1', bg: '#E3F2FD',
     onPress: () => navigation.navigate('assign-worker', {worker})},
    {label: 'Contract',     icon: 'file-document-outline',        color: '#4CAF50', bg: '#E8F5E9',
     onPress: () => navigation.navigate('create-contract', {workerId: workerPartyId, workerName, householdId: worker?.household_party_id || worker?.household_id, householdName: worker?.household_name || 'Household'})},
    // Rate Worker: only visible to household users
    ...(userInfo?.appRole === 'household' ? [{label: 'Rate Worker',  icon: 'star-circle-outline',          color: '#4CAF50', bg: '#E8F5E9',
      onPress: () => navigation.navigate('worker-rating', {candidateId: workerPartyId, candidateName: workerName})}] : []),
    {label: 'Dispute',      icon: 'alert-circle-outline',         color: '#F44336', bg: '#FFEBEE',
     onPress: () => navigation.navigate('dispute', {workerId: workerPartyId, workerName})},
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
          <TrustScoreBadge score={worker.trust_score ?? total ?? 0} size="lg" />
          <View style={{flex: 1, marginLeft: 14}}>
            <Text style={s.heroName}>{workerName}</Text>
            <Text style={s.heroSub}>📍 {worker.preferred_location || worker.region || 'Location not set'}</Text>
            {(worker.working_days?.length || worker.available_hours || worker.employment_type) && (
              <Text style={s.heroSub}>
                🕒 {worker.working_days?.length ? worker.working_days.join(', ') : worker.employment_type}{worker.available_hours ? ` · ${worker.available_hours}` : ''}
              </Text>
            )}
            <Text style={s.heroSub}>
              ⭐ {worker.average_rating?.toFixed(1) ?? '0.0'} · {worker.completed_assignments ?? assignments.filter(a => a.status === 'completed').length} jobs completed
            </Text>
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
        <View style={[s.statusBanner, {backgroundColor: isAvailable ? color.light_green : '#FFF3E0'}]}>
          <MaterialCommunityIcons
            name={isAvailable ? 'check-circle-outline' : 'clock-outline'}
            size={18}
            color={isAvailable ? color.green : '#FF9800'}
          />
          <Text style={[s.statusText, {color: isAvailable ? color.green : '#FF9800'}]}>
            {isAvailable ? 'Available for assignment' : `Currently ${worker.availability_status || 'unavailable'}`}
          </Text>
          {isAvailable && (
            <TouchableOpacity
              style={s.assignNowBtn}
              onPress={() => navigation.navigate('assign-worker', {worker})}>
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

          {/* Progress */}
          <View style={s.progressWrap}>
            <View style={s.progressTrack}>
              <View style={[s.progressFill, {
                width: `${totalPtsMax > 0 ? (totalPtsGained / totalPtsMax) * 100 : 0}%`,
                backgroundColor: tierColor,
              }]} />
            </View>
            <Text style={s.progressText}>
              {completedChecks}/{checks.length} verified · {totalPtsGained}/{totalPtsMax} pts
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
                </Text>
                <Text style={s.checkSub}>
                  {chk.done
                    ? 'Verified ✓'
                    : chk.route
                      ? 'Tap to complete'
                      : 'Collected at registration'}{' '}· +{chk.pts} pts
                </Text>
              </View>
              {chk.done
                ? <MaterialCommunityIcons name="check-circle" size={18} color={chk.color} />
                : chk.route
                  ? <AntDesign name="arrowright" size={14} color={color.primary} />
                  : null}
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Proposal coverage overview ── */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>Proposal Coverage</Text>
            <Text style={s.sectionLink}>Lifecycle check</Text>
          </View>
          <View style={s.coverageGrid}>
            {coverageItems.map(item => (
              <View key={item.key} style={[s.coverageTile, {borderColor: item.done ? item.color : '#E5E7EB'}]}>
                <MaterialCommunityIcons name={item.icon} size={18} color={item.done ? item.color : color.outline} />
                <Text style={s.coverageTitle}>{item.label}</Text>
                <Text style={s.coverageDesc}>{item.description}</Text>
                <Text style={[s.coverageStatus, {color: item.done ? color.green : color.textGray}]}> 
                  {item.done ? 'Covered' : 'Pending'}
                </Text>
              </View>
            ))}
          </View>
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

        {/* ── Danger zone ── */}
        {isAvailable && (
          <TouchableOpacity style={s.dangerBtn} onPress={handleMarkUnavailable}>
            <MaterialCommunityIcons name="account-off-outline" size={16} color="#F44336" />
            <Text style={s.dangerText}>Mark as Unavailable</Text>
          </TouchableOpacity>
        )}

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

  coverageGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  coverageTile: {
    width: '48%', borderWidth: 1.2, borderRadius: 12, padding: 10,
    backgroundColor: '#FAFAFA',
  },
  coverageTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(11), color: '#111827', marginTop: 6},
  coverageDesc: {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: color.textGray, marginTop: 2, lineHeight: 14},
  coverageStatus: {fontFamily: 'Nunito-Bold', fontSize: scale(10), marginTop: 6},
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

  dangerBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    borderWidth: 1.5, borderColor: '#F44336', borderRadius: 12,
    paddingVertical: 12, backgroundColor: color.white,
  },
  dangerText: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#F44336'},
});
