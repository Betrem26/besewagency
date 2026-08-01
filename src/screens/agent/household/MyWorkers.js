/**
 * MyWorkers — Broker's registered domestic workers
 * Shows Available / Assigned tabs.
 * No search bar, no job filter — this is NOT a job board.
 * Workers are domestic workers the broker registered via RegisterDomesticWorker.
 */
import React, {useContext, useEffect, useState} from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator, RefreshControl,
} from 'react-native';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {getBrokerWorkers} from '../../../services/BrokerApiService';

const getDisplayName = (w = {}) => {
  const firstLast = [w.first_name, w.last_name].filter(Boolean).join(' ').trim();
  return (
    w.full_name || w.profile_name || w.profileName || w.name || firstLast || w.party_id || 'Worker'
  );
};

const TIER_COLORS = {
  gold:      '#FFD700',
  silver:    '#C0C0C0',
  bronze:    '#CD7F32',
  probation: '#F44336',
};

const TIER_BG = {
  gold:      '#FFF9E6',
  silver:    '#F5F5F5',
  bronze:    '#FBF0E6',
  probation: '#FFEBEE',
};

export default function MyWorkers({navigation}) {
  const {userInfo} = useContext(AuthContext);
  const [tab, setTab]           = useState('available');
  const [available, setAvailable] = useState([]);
  const [assigned, setAssigned]   = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadWorkers();
  }, [userInfo]);

  const loadWorkers = async () => {
    if (!userInfo) { setIsLoading(false); return; }
    setIsLoading(true);
    try {
      const data = await getBrokerWorkers();
      const all = Array.isArray(data) ? data : data?.employees || data?.data || [];
      setAvailable(all.filter(w => !w.availability_status || w.availability_status === 'available'));
      setAssigned(all.filter(w => w.availability_status === 'assigned' || w.availability_status === 'active'));
    } catch (_) {
      setAvailable([]);
      setAssigned([]);
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadWorkers();
    setRefreshing(false);
  };

  const currentList = tab === 'available' ? available : assigned;

  return (
    <View style={{flex: 1, backgroundColor: color.white}}>
      <TransparentNav back={false} title="My Workers" />

      {/* Tab toggle */}
      <View style={styles.tabRow}>
        {[
          {key: 'available', label: 'Available', icon: 'account-check-outline', count: available.length},
          {key: 'assigned',  label: 'Assigned',  icon: 'briefcase-account-outline', count: assigned.length},
        ].map(t => (
          <TouchableOpacity
            key={t.key}
            style={[styles.tabBtn, tab === t.key && styles.tabBtnActive]}
            onPress={() => setTab(t.key)}>
            <MaterialCommunityIcons
              name={t.icon}
              size={16}
              color={tab === t.key ? color.white : color.textGray}
            />
            <Text style={[styles.tabText, tab === t.key && styles.tabTextActive]}>
              {t.label} ({t.count})
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading ? (
          <ActivityIndicator color={color.primary} style={{marginTop: 40}} />
        ) : currentList.length === 0 ? (
          <View style={styles.empty}>
            {tab === 'available' && (
              <TouchableOpacity
                style={[styles.registerBtn, {marginBottom: 16}]}
                onPress={() => navigation.navigate('register-domestic-worker')}>
                <AntDesign name="pluscircleo" size={16} color={color.primary} />
                <Text style={{color: color.primary, marginLeft: 6, fontFamily: 'Nunito-Bold', fontSize: scale(13)}}>
                  Register a Worker
                </Text>
              </TouchableOpacity>
            )}
            <MaterialCommunityIcons
              name={tab === 'available' ? 'account-off-outline' : 'briefcase-off-outline'}
              size={56}
              color={color.outline}
            />
            <Text style={styles.emptyTitle}>
              {tab === 'available' ? 'No available workers' : 'No workers on assignment'}
            </Text>
            <Text style={styles.emptySub}>
              {tab === 'available'
                ? 'Register domestic workers to get started'
                : 'Assign an available worker to a household request'}
            </Text>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={{padding: scale(14), gap: 12, paddingBottom: 80}}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[color.primary]} />
            }>
            {currentList.map((w, i) => {
              const displayName = getDisplayName(w);
              return (
                <WorkerCard
                  key={w._id || w.party_id || i}
                  worker={w}
                  onPress={() => navigation.navigate('worker-profile', {worker: w})}
                  onTrustScore={() => navigation.navigate('trust-score', {
                    candidateId: w.party_id || w._id,
                    candidateName: displayName,
                  })}
                  onReferences={() => navigation.navigate('references', {
                    candidateId: w.party_id || w._id,
                    candidateName: displayName,
                  })}
                  onAssign={() => navigation.navigate('broker-requests')}
                />
              );
            })}
            <View style={{height: 20}} />
          </ScrollView>
        )}

      {/* FAB — always visible to register new worker */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('register-domestic-worker')}>
        <MaterialCommunityIcons name="plus" size={24} color="#fff"/>
        <Text style={styles.fabText}>Register Worker</Text>
      </TouchableOpacity>
    </View>
  );
}

const getCalculatedScore = (w = {}) => {
  if (typeof w.trust_score === 'number' && w.trust_score > 0) return w.trust_score;
  let score = 0;
  if (w.id_verified || w.national_id_verified) score += 10;
  if (w.health_verified || w.medical_cert_valid) score += 10;
  if (w.background_checked || w.criminal_record_clean) score += 5;
  if (w.employer_refs_positive) score += 10;
  if (w.training_completed) score += 3;
  return score;
};

const getTierInfo = (score) => {
  if (score >= 85) return {label: 'Gold', color: '#D97706', bg: '#FEF3C7', border: '#F59E0B'};
  if (score >= 70) return {label: 'Silver', color: '#4B5563', bg: '#F3F4F6', border: '#9CA3AF'};
  if (score >= 55) return {label: 'Bronze', color: '#B45309', bg: '#FFEDD5', border: '#D97706'};
  return {label: 'Probation', color: '#DC2626', bg: '#FEE2E2', border: '#EF4444'};
};

function WorkerCard({worker: w, onPress, onTrustScore, onReferences, onAssign}) {
  const score = getCalculatedScore(w);
  const tier = getTierInfo(score);

  const idDone = w.id_verified || w.national_id_verified;
  const healthDone = w.health_verified || w.medical_cert_valid;
  const bgDone = w.background_checked || w.criminal_record_clean;

  return (
    <TouchableOpacity activeOpacity={0.9} onPress={onPress} style={styles.card}>
      {/* Header row */}
      <View style={styles.cardHeader}>
        <View style={styles.avatar}>
          <MaterialCommunityIcons name="account-circle" size={scale(44)} color={color.primary} />
          <View style={[styles.tierDot, {backgroundColor: tier.color}]} />
        </View>

        <View style={{flex: 1, marginLeft: 12}}>
          <Text style={styles.workerName}>
            {getDisplayName(w)}
          </Text>
          <Text style={styles.workerSub}>
            📍 {w.preferred_location || w.region || 'Location not set'}
          </Text>
          <View style={styles.ratingRow}>
            <MaterialCommunityIcons
              name="star"
              size={13}
              color={w.average_rating && w.completed_assignments > 0 ? '#FFC107' : color.outline}
            />
            <Text style={styles.ratingText}>
              {w.completed_assignments > 0 && w.average_rating
                ? `${w.average_rating.toFixed(1)} · ${w.completed_assignments} job${w.completed_assignments > 1 ? 's' : ''}`
                : 'New Candidate · 0 jobs'}
            </Text>
          </View>
        </View>

        {/* Trust score badge */}
        <View style={[styles.scoreBadge, {backgroundColor: tier.bg, borderColor: tier.border}]}>
          <Text style={[styles.scoreNum, {color: tier.color}]}>{score}</Text>
          <Text style={[styles.scoreTier, {color: tier.color}]}>
            {tier.label}
          </Text>
        </View>
      </View>

      {/* Services */}
      {(w.offered_services || []).length > 0 && (
        <View style={styles.servicesRow}>
          {(w.offered_services || []).slice(0, 4).map((s, j) => (
            <View key={j} style={styles.serviceTag}>
              <Text style={styles.serviceText}>{s}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Verification status */}
      <View style={styles.verifyRow}>
        <VerifyBadge
          icon="card-account-details-outline"
          label="ID"
          done={idDone}
        />
        <VerifyBadge
          icon="heart-pulse"
          label="Health"
          done={healthDone}
        />
        <VerifyBadge
          icon="shield-check-outline"
          label="Background"
          done={bgDone}
        />
      </View>

      {/* Actions */}
      <View style={styles.actionRow}>
        <TouchableOpacity style={styles.actionBtn} onPress={onTrustScore}>
          <MaterialCommunityIcons name="shield-star-outline" size={14} color="#FF9800" />
          <Text style={[styles.actionText, {color: '#FF9800'}]}>Trust Score</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={onReferences}>
          <MaterialCommunityIcons name="account-multiple-check" size={14} color="#9C27B0" />
          <Text style={[styles.actionText, {color: '#9C27B0'}]}>References</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, styles.actionBtnPrimary]} onPress={onAssign}>
          <MaterialCommunityIcons name="home-search-outline" size={14} color={color.white} />
          <Text style={[styles.actionText, {color: color.white}]}>Assign</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

function VerifyBadge({icon, label, done}) {
  return (
    <View style={[styles.verifyBadge, {backgroundColor: done ? '#E8F5E9' : '#F3F4F6'}]}>
      <MaterialCommunityIcons
        name={icon}
        size={13}
        color={done ? '#2E7D32' : color.textGray}
      />
      <Text style={[styles.verifyText, {color: done ? '#2E7D32' : color.textGray}]}>
        {label} {done ? '✓' : '✗'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tabRow: {
    flexDirection: 'row',
    padding: 10,
    gap: 10,
    backgroundColor: color.white,
    borderBottomWidth: 1,
    borderColor: color.light_primary,
  },
  workflowBanner: {
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: color.light_primary,
  },
  stepItem: {alignItems: 'center', width: 60},
  stepDot: {
    width: 32, height: 32, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center', marginBottom: 3,
  },
  stepLabel: {
    fontSize: scale(8), fontFamily: 'Kanit-Regular',
    color: color.textGray, textAlign: 'center',
  },
  stepLine: {width: 14, height: 2, backgroundColor: color.outline, marginBottom: 14, marginHorizontal: 2},
  fab: {
    position: 'absolute', bottom: 16, right: 16,
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: color.primary, borderRadius: 28,
    paddingHorizontal: 18, paddingVertical: 13,
    elevation: 6, gap: 6,
  },
  fabText: {color: '#fff', fontFamily: 'Nunito-Bold', fontSize: scale(13)},
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: scale(10),
    borderRadius: scale(10),
    backgroundColor: color.white_primary,
    gap: 5,
  },
  tabBtnActive: {backgroundColor: color.primary},
  tabText: {
    fontSize: scale(12),
    fontFamily: 'Kanit-Regular',
    color: color.textGray,
  },
  tabTextActive: {color: color.white, fontFamily: 'Nunito-Bold'},
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: color.primary,
    borderRadius: scale(8),
    paddingHorizontal: 10,
    paddingVertical: 5,
    gap: 4,
  },
  addBtnText: {
    color: color.white,
    fontSize: scale(12),
    fontFamily: 'Nunito-Bold',
  },
  inlineFormWrap: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: color.white,
  },
  inlineFormCard: {
    backgroundColor:'#fff',
    borderRadius:12,
    padding:16,
    elevation:6,
    width:'100%',
    borderWidth:1,
    borderColor: color.light_primary,
  },
  modalTitle: {fontFamily:'Nunito-Bold', fontSize:scale(16), marginBottom:8},
  modalInput: {borderWidth:1, borderColor:'#E5E7EB', borderRadius:8, padding:10, marginBottom:8},
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingHorizontal: 40,
    paddingTop: 28,
    paddingBottom: 24,
  },
  emptyTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(15),
    color: '#111827',
    marginTop: 12,
  },
  emptySub: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(12),
    color: color.textGray,
    textAlign: 'center',
    marginTop: 6,
  },
  registerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderWidth: 1.5,
    borderColor: color.primary,
    borderRadius: scale(20),
  },
  card: {
    backgroundColor: color.white,
    borderRadius: scale(14),
    padding: scale(14),
    elevation: 2,
    borderWidth: 1,
    borderColor: color.light_primary,
  },
  cardHeader: {flexDirection: 'row', alignItems: 'flex-start'},
  avatar: {position: 'relative'},
  tierDot: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: color.white,
  },
  workerName: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(14),
    color: '#111827',
  },
  workerSub: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: color.textGray,
    marginTop: 2,
  },
  ratingRow: {flexDirection: 'row', alignItems: 'center', marginTop: 3, gap: 3},
  ratingText: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: color.textGray,
  },
  scoreBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: scale(10),
    borderWidth: 1.5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    minWidth: 54,
  },
  scoreNum: {fontFamily: 'Nunito-Bold', fontSize: scale(18)},
  scoreTier: {fontFamily: 'Kanit-Regular', fontSize: scale(9), textTransform: 'capitalize'},
  servicesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  serviceTag: {
    backgroundColor: color.light_primary,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  serviceText: {
    fontSize: scale(10),
    color: color.primary,
    fontFamily: 'Kanit-Regular',
    textTransform: 'capitalize',
  },
  verifyRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  verifyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 4,
  },
  verifyText: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(10),
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    borderTopWidth: 1,
    borderColor: color.light_primary,
    paddingTop: 10,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    borderRadius: scale(8),
    borderWidth: 1,
    borderColor: color.outline,
    gap: 4,
  },
  actionBtnPrimary: {
    backgroundColor: color.primary,
    borderColor: color.primary,
  },
  actionText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(11),
    color: color.primary,
  },
});
