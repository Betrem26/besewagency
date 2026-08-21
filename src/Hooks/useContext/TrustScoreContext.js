import React, {createContext, useState, useContext, useCallback} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {calculateTrustScore} from '../../utils/trustScoreCalculator';
import {updateDomesticWorkerProfile} from '../../services/BrokerApiService';
export {calculateTrustScore} from '../../utils/trustScoreCalculator';

export const TrustScoreContext = createContext();

/**
 * Trust Score breakdown (0-100 total) — see trustScoreCalculator.js for formula.
 * This context manages per-worker score data stored in AsyncStorage & syncs to Party service.
 */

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
  // Internal metadata
  _hasLocalData: false,
};

export const TrustScoreProvider = ({children}) => {
  const [workerScores, setWorkerScores] = useState({});

  const getScore = useCallback(
    (candidateId) => {
      const data = workerScores[candidateId] || defaultScoreData;
      const result = calculateTrustScore(data);
      
      // Debug logging for trust score = 0
      if (result.total === 0) {
        console.log('🔍 Trust Score Debug - Score is 0 for:', candidateId);
        console.log('  • Has cached data:', !!workerScores[candidateId]);
        console.log('  • Data keys with true values:', Object.keys(data).filter(k => data[k] === true));
        console.log('  • Breakdown:', result.breakdown);
        console.log('  • Common causes:');
        console.log('    - No verification completed yet (normal for new workers)');
        console.log('    - Data not loaded from AsyncStorage yet');
        console.log('    - CandidateId mismatch between screens');
        
        // Additional debugging info
        if (candidateId && !workerScores[candidateId]) {
          console.log('  • ACTION: Call loadScoreData(' + candidateId + ') to load saved data');
        }
      }
      
      return result;
    },
    [workerScores],
  );

  const updateScoreData = useCallback(async (candidateId, updates) => {
    if (!candidateId) return;

    let existingFromDisk = {};
    try {
      const raw = await AsyncStorage.getItem(`trustScore_${candidateId}`);
      if (raw) existingFromDisk = JSON.parse(raw) || {};
    } catch (_) {}

    setWorkerScores(prev => {
      const current = prev[candidateId] || existingFromDisk || {};
      
      const completedTrainings = updates.completed_trainings !== undefined
        ? updates.completed_trainings
        : (current.completed_trainings || existingFromDisk.completed_trainings || []);

      const trainingCompleted = updates.training_completed !== undefined
        ? updates.training_completed
        : (current.training_completed || existingFromDisk.training_completed || (completedTrainings.length > 0));

      const updated = {
        ...defaultScoreData,
        ...existingFromDisk,
        ...current,
        ...updates,
        completed_trainings: completedTrainings,
        training_completed: trainingCompleted,
        _hasLocalData: true,
      };

      // Calculate total score and tier for server sync
      const calcResult = calculateTrustScore(updated);
      const trustScoreVal = calcResult?.total || 0;
      const trustTierVal = getTrustTier(trustScoreVal)?.tier || 'Probation';

      // Persist strictly per candidateId locally
      AsyncStorage.setItem(
        `trustScore_${candidateId}`,
        JSON.stringify(updated),
      ).catch(() => {});

      // Sync verification flags & trust score to server in background
      updateDomesticWorkerProfile(candidateId, {
        trust_score:            trustScoreVal,
        trust_tier:             trustTierVal,
        id_verified:            !!(updated.national_id_verified || updated.id_verified),
        health_verified:        !!(updated.medical_cert_valid || updated.health_verified),
        background_checked:     !!updated.criminal_record_clean,
        family_refs_verified:   !!updated.family_refs_verified,
        employer_refs_positive: !!updated.employer_refs_positive,
        community_ref_verified: !!updated.community_ref_verified,
        peer_refs_verified:     !!updated.peer_refs_verified,
        training_certified:     !!updated.training_completed,
      }).catch(() => {});

      return {...prev, [candidateId]: updated};
    });
  }, []);

  const loadScoreData = useCallback(async (candidateId) => {
    if (!candidateId) return;
    try {
      const raw = await AsyncStorage.getItem(`trustScore_${candidateId}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed) {
          setWorkerScores(prev => ({...prev, [candidateId]: {...defaultScoreData, ...parsed, _hasLocalData: true}}));
        }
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
