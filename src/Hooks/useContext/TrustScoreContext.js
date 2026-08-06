import React, {createContext, useState, useContext, useCallback} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {calculateTrustScore} from '../../utils/trustScoreCalculator';

export const TrustScoreContext = createContext();

/**
 * Trust Score breakdown (0-100 total) — see trustScoreCalculator.js for formula.
 * This context manages per-worker score data stored in AsyncStorage.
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
      return calculateTrustScore(data);
    },
    [workerScores],
  );

  const updateScoreData = useCallback(async (candidateId, updates) => {
    setWorkerScores(prev => {
      const current = prev[candidateId] || {...defaultScoreData};
      const updated = {...current, ...updates, _hasLocalData: true};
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
        setWorkerScores(prev => ({...prev, [candidateId]: {...parsed, _hasLocalData: true}}));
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
