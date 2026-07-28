import React, {useContext, useEffect, useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {
  TrustScoreContext,
  getTrustTier,
} from '../../../Hooks/useContext/TrustScoreContext';
import TrustScoreBar from '../../../components/TrustScore/TrustScoreBar';
import TrustScoreBadge from '../../../components/TrustScore/TrustScoreBadge';
import TopNavigationBar from '../../../components/TopNavigation/TopNavigationBar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {ACCOUNT_URL} from '../../../config/api';

const SECTION_ICONS = {
  identity:    {icon: 'card-account-details-outline', color: '#3680E1'},
  health:      {icon: 'heart-pulse',                  color: '#E91E63'},
  references:  {icon: 'account-multiple-check',       color: '#9C27B0'},
  performance: {icon: 'star-circle-outline',          color: '#FF9800'},
  behavioral:  {icon: 'shield-check-outline',         color: '#4CAF50'},
};

const TIER_BENEFITS = {
  Gold:      ['Priority in search results', '20% higher salary recommendations', 'Reduced platform fees (3%)', 'Fast-track dispute resolution'],
  Silver:    ['Good visibility in search', '10% higher salary recommendations', 'Standard platform features', 'Training access'],
  Bronze:    ['Basic visibility', 'Standard salary recommendations', 'Basic platform features'],
  Probation: ['Limited visibility', 'Requires broker supervision', 'Trial period mandatory', 'Enhanced monitoring'],
};

export default function TrustScoreDashboard({navigation, route}) {
  const {candidateId, candidateName} = route?.params || {};
  const {getScore, loadScoreData, getScoreData, updateScoreData} = useContext(TrustScoreContext);
  const [apiScore, setApiScore] = useState(null); // real score from account-service
  const [loadingApi, setLoadingApi] = useState(false);

  useEffect(() => {
    if (candidateId) {
      loadScoreData(candidateId);
      // Fetch real trust score from account-service
      fetchRealTrustScore(candidateId);
    }
  }, [candidateId]);

  const fetchRealTrustScore = async (partyId) => {
    setLoadingApi(true);
    try {
      const token = await AsyncStorage.getItem('userToken');
      const res = await fetch(`${ACCOUNT_URL}/trust-score/breakdown/${partyId}`, {
        headers: {
          Accept: 'application/json',
          ...(token ? {Authorization: `Bearer ${token}`} : {}),
        },
      });
      if (res.ok) {
        const data = await res.json().catch(() => null);
        if (data?.currentScore !== undefined) {
          setApiScore(data.currentScore);
          // Sync real score into local context
          updateScoreData(partyId, {
            _api_score: data.currentScore,
            _api_level: data.currentLevel,
            _api_badge: data.currentBadge,
          });
        }
      }
    } catch (_) {}
    setLoadingApi(false);
  };

  const scoreResult = getScore(candidateId || 'demo');
  const {total, breakdown} = scoreResult;
  // Use API score if available, otherwise use locally calculated score
  const displayScore = apiScore ?? total;
  const tier = getTrustTier(displayScore);
  const scoreData = getScoreData(candidateId || 'demo');

  const sections = [
    {
      key: 'identity',
      label: 'Identity Verification',
      score: breakdown.identity,
      max: 25,
      items: [
        {label: 'National ID verified',    pts: 10, done: scoreData.national_id_verified},
        {label: 'Biometric match',         pts: 5,  done: scoreData.biometric_matched},
        {label: 'Address verified',        pts: 5,  done: scoreData.address_verified},
        {label: 'Criminal record clean',   pts: 5,  done: scoreData.criminal_record_clean},
      ],
    },
    {
      key: 'health',
      label: 'Health & Safety',
      score: breakdown.health,
      max: 15,
      items: [
        {label: 'Medical certificate (valid)',  pts: 5, done: scoreData.medical_cert_valid},
        {label: 'TB test negative',             pts: 5, done: scoreData.tb_test_negative},
        {label: 'Additional health tests',      pts: 3, done: scoreData.additional_tests_done},
        {label: 'First aid certification',      pts: 2, done: scoreData.first_aid_certified},
      ],
    },
    {
      key: 'references',
      label: 'References',
      score: breakdown.references,
      max: 20,
      items: [
        {label: 'Family references verified (2)',       pts: 5,  done: scoreData.family_refs_verified},
        {label: 'Employer references (2+ positive)',    pts: 10, done: scoreData.employer_refs_positive},
        {label: 'Community leader reference',           pts: 3,  done: scoreData.community_ref_verified},
        {label: 'Peer references (2+)',                 pts: 2,  done: scoreData.peer_refs_verified},
      ],
    },
    {
      key: 'performance',
      label: 'Performance',
      score: breakdown.performance,
      max: 25,
      items: [
        {label: `Avg household rating (${scoreData.avg_rating?.toFixed(1) || 0}/5 ★)`, pts: 15, done: scoreData.avg_rating >= 3},
        {label: `Contract completion (${scoreData.completion_rate || 0}%)`,             pts: 5,  done: scoreData.completion_rate >= 80},
        {label: `Punctuality score (${scoreData.punctuality_score || 0}/3)`,            pts: 3,  done: scoreData.punctuality_score >= 2},
        {label: `Reliability score (${scoreData.reliability_score || 0}/2)`,           pts: 2,  done: scoreData.reliability_score >= 1},
      ],
    },
    {
      key: 'behavioral',
      label: 'Behavioral',
      score: breakdown.behavioral,
      max: 15,
      items: [
        {label: 'No disputes/complaints',              pts: 5, done: scoreData.no_disputes},
        {label: `Positive feedback ratio (${scoreData.positive_feedback_ratio || 0}/5)`, pts: 5, done: scoreData.positive_feedback_ratio >= 3},
        {label: 'Training completed',                   pts: 3, done: scoreData.training_completed},
        {label: `Platform engagement (${scoreData.platform_engagement || 0}/2)`,         pts: 2, done: scoreData.platform_engagement >= 1},
      ],
    },
  ];

  return (
    <View style={styles.container}>
      <TopNavigationBar
        backIcon
        NavigationTitle="Trust Score"
        onPressBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.scroll}>

        {/* ── Hero Card ── */}
        <View style={[styles.heroCard, {borderColor: tier.color}]}>
          <TrustScoreBadge score={displayScore} size="lg" />
          <View style={styles.heroInfo}>
            <Text style={[textStyles.text_Bold, {fontSize: scale(20)}]}>
              {candidateName || 'Worker'}
            </Text>
            <Text style={[textStyles.text_regular_gray, {fontSize: scale(12)}]}>
              Trust Score out of 100
            </Text>
            {/* Source indicator */}
            <View style={styles.sourceRow}>
              {loadingApi ? (
                <ActivityIndicator size="small" color={color.primary} />
              ) : apiScore !== null ? (
                <View style={styles.sourceChip}>
                  <MaterialCommunityIcons name="cloud-check-outline" size={12} color={color.green} />
                  <Text style={styles.sourceText}>Live from platform</Text>
                </View>
              ) : (
                <View style={styles.sourceChip}>
                  <MaterialCommunityIcons name="cellphone" size={12} color={color.textGray} />
                  <Text style={[styles.sourceText, {color: color.textGray}]}>Locally calculated</Text>
                </View>
              )}
            </View>
            <View style={styles.tierRow}>
              <View style={[styles.tierChip, {backgroundColor: tier.bg, borderColor: tier.color}]}>
                <Text style={[{color: tier.color, fontFamily: 'Kanit-Regular', fontSize: scale(12)}]}>
                  {tier.label}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* ── Overall Bar ── */}
        <View style={styles.card}>
          <Text style={[textStyles.text_Bold, {marginBottom: 12, fontSize: scale(15)}]}>
            Score Overview
          </Text>
          <TrustScoreBar label="Identity Verification" score={breakdown.identity}   maxScore={25} barColor="#3680E1" />
          <TrustScoreBar label="Health & Safety"        score={breakdown.health}     maxScore={15} barColor="#E91E63" />
          <TrustScoreBar label="References"             score={breakdown.references} maxScore={20} barColor="#9C27B0" />
          <TrustScoreBar label="Performance"            score={breakdown.performance}maxScore={25} barColor="#FF9800" />
          <TrustScoreBar label="Behavioral"             score={breakdown.behavioral} maxScore={15} barColor="#4CAF50" />
        </View>

        {/* ── Tier Benefits ── */}
        <View style={[styles.card, {borderLeftWidth: 4, borderLeftColor: tier.color}]}>
          <Text style={[textStyles.text_Bold, {fontSize: scale(14), marginBottom: 8}]}>
            {tier.tier} Tier Benefits
          </Text>
          {(TIER_BENEFITS[tier.tier] || []).map((b, i) => (
            <View key={i} style={styles.benefitRow}>
              <AntDesign name="checkcircle" size={14} color={tier.color} />
              <Text style={[textStyles.text_regular, {fontSize: scale(12), marginLeft: 6}]}>
                {b}
              </Text>
            </View>
          ))}
        </View>

        {/* ── Detailed Sections ── */}
        {sections.map(sec => (
          <View key={sec.key} style={styles.card}>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons
                name={SECTION_ICONS[sec.key].icon}
                size={22}
                color={SECTION_ICONS[sec.key].color}
              />
              <Text style={[textStyles.text_Bold, {fontSize: scale(13), marginLeft: 8, flex: 1}]}>
                {sec.label}
              </Text>
              <Text style={[textStyles.text_Bold, {color: SECTION_ICONS[sec.key].color, fontSize: scale(13)}]}>
                {sec.score}/{sec.max}
              </Text>
            </View>
            <View style={{marginBottom: 8}}>
              <TrustScoreBar
                label=""
                score={sec.score}
                maxScore={sec.max}
                barColor={SECTION_ICONS[sec.key].color}
              />
            </View>
            {sec.items.map((item, i) => (
              <View key={i} style={styles.checkRow}>
                <AntDesign
                  name={item.done ? 'checkcircle' : 'closecircle'}
                  size={14}
                  color={item.done ? color.green : color.outline}
                />
                <Text style={[textStyles.text_regular, {fontSize: scale(12), marginLeft: 6, flex: 1}]}>
                  {item.label}
                </Text>
                <Text style={[{fontSize: scale(11), color: color.textGray, fontFamily: 'Kanit-Regular'}]}>
                  +{item.pts} pts
                </Text>
              </View>
            ))}
          </View>
        ))}

        {/* ── Navigate to verification screens ── */}
        <View style={styles.card}>
          <Text style={[textStyles.text_Bold, {fontSize: scale(14), marginBottom: 12}]}>
            Improve Score
          </Text>
          {!scoreData.national_id_verified && (
            <TouchableOpacity
              style={[styles.improveBtn, {borderColor: '#3680E1'}]}
              onPress={() => navigation.navigate('worker-verification', {candidateId, candidateName})}>
              <MaterialCommunityIcons name="card-account-details-outline" size={18} color="#3680E1" />
              <Text style={[textStyles.text_regular, {color: '#3680E1', marginLeft: 8, fontSize: scale(12)}]}>
                Complete ID Verification (+25 pts)
              </Text>
              <AntDesign name="arrowright" size={14} color="#3680E1" style={{marginLeft: 'auto'}} />
            </TouchableOpacity>
          )}
          {!scoreData.medical_cert_valid && (
            <TouchableOpacity
              style={[styles.improveBtn, {borderColor: '#E91E63'}]}
              onPress={() => navigation.navigate('health-verification', {candidateId, candidateName})}>
              <MaterialCommunityIcons name="heart-pulse" size={18} color="#E91E63" />
              <Text style={[textStyles.text_regular, {color: '#E91E63', marginLeft: 8, fontSize: scale(12)}]}>
                Upload Health Documents (+15 pts)
              </Text>
              <AntDesign name="arrowright" size={14} color="#E91E63" style={{marginLeft: 'auto'}} />
            </TouchableOpacity>
          )}
          {!scoreData.family_refs_verified && (
            <TouchableOpacity
              style={[styles.improveBtn, {borderColor: '#9C27B0'}]}
              onPress={() => navigation.navigate('references', {candidateId, candidateName})}>
              <MaterialCommunityIcons name="account-multiple-check" size={18} color="#9C27B0" />
              <Text style={[textStyles.text_regular, {color: '#9C27B0', marginLeft: 8, fontSize: scale(12)}]}>
                Add References (+20 pts)
              </Text>
              <AntDesign name="arrowright" size={14} color="#9C27B0" style={{marginLeft: 'auto'}} />
            </TouchableOpacity>
          )}
        </View>

        <View style={{height: 30}} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: color.white},
  scroll: {paddingBottom: 30, backgroundColor: '#F4F6FB'},
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: color.white,
    margin: 16,
    padding: 16,
    borderRadius: 14,
    borderWidth: 2,
    elevation: 3,
  },
  heroInfo: {flex: 1},
  sourceRow: {flexDirection: 'row', alignItems: 'center', marginTop: 4},
  sourceChip: {flexDirection: 'row', alignItems: 'center', gap: 4},
  sourceText: {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: color.green},
  tierRow: {flexDirection: 'row', marginTop: 6},
  tierChip: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
  },
  card: {
    backgroundColor: color.white,
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 16,
    borderRadius: 14,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 7,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  improveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
  },
});
