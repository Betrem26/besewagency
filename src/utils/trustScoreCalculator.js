/**
 * trustScoreCalculator — unified trust score resolver for worker cards.
 *
 * Wraps brokerCandidateTrust.trustOf() so broker screens have a single
 * import point for trust score display.
 */
import {trustOf, tierFromScore} from './brokerCandidateTrust';

/**
 * Returns a 0–100 trust score number for a worker object.
 * Reads from API fields first (trust_score, trustScore, score),
 * falls back to local AsyncStorage cache via trustOf().
 *
 * @param {object} worker
 * @param {object} [trustMap]  optional pre-loaded map from loadCandidateTrustMap()
 * @returns {number}
 */
export function getUnifiedTrustScore(worker, trustMap = {}) {
  const {score} = trustOf(worker, trustMap);
  return score || 0;
}

/**
 * Returns the tier label ('Gold' | 'Silver' | 'Bronze' | 'Probation')
 * for a given score or worker object.
 */
export function getTrustTier(workerOrScore, trustMap = {}) {
  if (typeof workerOrScore === 'number') {
    return tierFromScore(workerOrScore);
  }
  const {tier} = trustOf(workerOrScore, trustMap);
  return tier || 'Probation';
}
