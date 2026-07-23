import React, {createContext, useState, useContext, useCallback} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const TrustScoreContext = createContext();

/**
 * Trust Score breakdown (0-100 total):
 *  Identity Verification  → 25 pts
 *  Health & Safety        → 15 pts
 *  References             → 20 pts
 *  Performance            → 25 pts
 *  Behavioral             → 15 pts
 */

export const calculateTrustScore = (scoreData) => {
  // ── 1. Identity (25 pts) ──────────────────────────────────────────
  let identity = 0;
  if (scoreData.national_id_verified)   identity += 10;
  if (scoreData.biometric_matched)      identity += 5;
  if (scoreData.address_verified)       identity += 5;
  if (scoreData.criminal_record_clean)  identity += 5;

  // ── 2. Health & Safety (15 pts) ──────────────────────────────────
  let health = 0;
  if (scoreData.medical_cert_valid)     health += 5;
  if (scoreData.tb_test_negative)       health += 5;
  if (scoreData.additional_tests_done)  health += 3;
  if (scoreData.first_aid_certified)    health += 2;

  // ── 3. References (20 pts) ───────────────────────────────────────
  let references = 0;
  if (scoreData.family_refs_verified)    references += 5;
  if (scoreData.employer_refs_positive)  references += 10;
  if (scoreData.community_ref_verified)  references += 3;
  if (scoreData.peer_refs_verified)      references += 2;

  // ── 4. Performance (25 pts) ──────────────────────────────────────
  let performance = 0;
  // avg_rating: 1-5 stars  → 3 pts per star = max 15
  const ratingPts = Math.min(Math.round((scoreData.avg_rating || 0) * 3), 15);
  performance += ratingPts;

  // completion_rate: 0-100%
  const cr = scoreData.completion_rate || 0;
  if (cr === 100)          performance += 5;
  else if (cr >= 80)       performance += 4;
  else if (cr >= 60)       performance += 3;

  performance += Math.min(scoreData.punctuality_score || 0, 3);
  performance += Math.min(scoreData.reliability_score || 0, 2);

  // ── 5. Behavioral (15 pts) ───────────────────────────────────────
  let behavioral = 0;
  if (scoreData.no_disputes)              behavioral += 5;
  behavioral += Math.min(scoreData.positive_feedback_ratio || 0, 5);
  if (scoreData.training_completed)        behavioral += 3;
  behavioral += Math.min(scoreData.platform_engagement || 0, 2);

  const total = identity + health + references + performance + behavioral;

  return {
    total: Math.min(total, 100),
    breakdown: {identity, health, references, performance, behavioral},
  };
};

export const getTrustTier = (score) => {
  if (score >= 85) return {tier: 'Gold',      color: '#FFD700', bg: '#FFF8DC', label: '⭐ Gold'};
  if (score >= 70) return {tier: 'Silver',    color: '#A8A9AD', bg: '#F5F5F5', label: '🥈 Silver'};
  if (score >= 55) return {tier: 'Bronze',    color: '#CD7F32', bg: '#FDF5E6', label: '🥉 Bronze'};
  return             {tier: 'Probation', color: '#C90202', bg: '#FEBBBB', label: '⚠ Probation'};
};

// Default empty score data structure
export const defaultScoreData = {
  // Identity
  national_id_verified: false,
  biometric_matched: false,
  address_verified: false,
  criminal_record_clean: false,
  // Health
  medical_cert_valid: false,
  tb_test_negative: false,
  additional_tests_done: false,
  first_aid_certified: false,
  // References
  family_refs_verified: false,
  employer_refs_positive: false,
  community_ref_verified: false,
  peer_refs_verified: false,
  // Performance
  avg_rating: 0,
  completion_rate: 0,
  punctuality_score: 0,
  reliability_score: 0,
  // Behavioral
  no_disputes: true,
  positive_feedback_ratio: 0,
  training_completed: false,
  platform_engagement: 0,
};

export const TrustScoreProvider = ({children}) => {
  const [workerScores, setWorkerScores] = useState({});

  const getScore = useCallback(
    (candidateId) => {
      const data = workerScores[candidateId] || defaultScoreData;
      return calculateTrustScore(data);
    },
    [workerScores],
  );

  const updateScoreData = useCallback(async (candidateId, updates) => {
    setWorkerScores(prev => {
      const current = prev[candidateId] || {...defaultScoreData};
      const updated = {...current, ...updates};
      // Persist
      AsyncStorage.setItem(
        `trustScore_${candidateId}`,
        JSON.stringify(updated),
      ).catch(() => {});
      return {...prev, [candidateId]: updated};
    });
  }, []);

  const loadScoreData = useCallback(async (candidateId) => {
    try {
      const raw = await AsyncStorage.getItem(`trustScore_${candidateId}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        setWorkerScores(prev => ({...prev, [candidateId]: parsed}));
      }
    } catch (_) {}
  }, []);

  const getScoreData = useCallback(
    (candidateId) => workerScores[candidateId] || {...defaultScoreData},
    [workerScores],
  );

  return (
    <TrustScoreContext.Provider
      value={{getScore, updateScoreData, loadScoreData, getScoreData, workerScores}}>
      {children}
    </TrustScoreContext.Provider>
  );
};
