/**
 * Unified Trust Score Calculator — SINGLE SOURCE OF TRUTH
 *
 * Used by: MyWorkers, WorkerProfile, AssignWorker, TrustScoreDashboard,
 *          BrokerRequestFeed, and TrustScoreContext.
 *
 * Score breakdown (0-100):
 *   Identity     → 25 pts
 *   Health       → 15 pts
 *   References   → 20 pts
 *   Performance  → 25 pts
 *   Behavioral   → 15 pts
 */

/**
 * Calculate trust score from merged worker + scoreData objects.
 * Pass worker object, scoreData from AsyncStorage, or both.
 * Fields from either source are accepted — worker flags are aliases for scoreData flags.
 */
export function calculateTrustScore(data = {}) {
  // ── 1. Identity (25 pts) ──────────────────────────────────────────────────
  let identity = 0;
  if (data.national_id_verified  || data.id_verified)       identity += 10;
  if (data.biometric_matched)                                identity += 5;
  if (data.address_verified      || (data.id_region && data.id_woreda)) identity += 5;
  if (data.criminal_record_clean || data.background_checked) identity += 5;

  // ── 2. Health & Safety (15 pts) ──────────────────────────────────────────
  let health = 0;
  if (data.medical_cert_valid    || data.health_verified)    health += 5;
  if (data.tb_test_negative      || data.tb_result === 'Negative' || data.tb_tested) health += 5;
  if (data.additional_tests_done)                            health += 3;
  if (data.first_aid_certified)                              health += 2;

  // ── 3. References (20 pts) ───────────────────────────────────────────────
  let references = 0;
  if (data.family_refs_verified)   references += 5;
  if (data.employer_refs_positive || data.has_references ||
      (typeof data.references_count === 'number' && data.references_count > 0)) references += 10;
  if (data.community_ref_verified) references += 3;
  if (data.peer_refs_verified)     references += 2;

  // ── 4. Performance (25 pts) ──────────────────────────────────────────────
  let performance = 0;
  const rating = Number(data.avg_rating || data.average_rating || 0);
  performance += Math.min(Math.round(rating * 3), 15); // 3 pts per star, max 15

  const cr = Number(data.completion_rate || 0);
  if (cr === 100)    performance += 5;
  else if (cr >= 80) performance += 4;
  else if (cr >= 60) performance += 3;

  performance += Math.min(Number(data.punctuality_score || 0), 3);
  performance += Math.min(Number(data.reliability_score || 0), 2);

  // Experience bonus: 2pts per year, max 5pts — goes to performance
  const expYears = Number(data.experience_years || data.years_experience || 0);
  if (expYears > 0) performance += Math.min(expYears * 2, 5);

  // ── 5. Behavioral (15 pts) ───────────────────────────────────────────────
  let behavioral = 0;
  const noDisputes = data.no_disputes !== undefined ? data.no_disputes : true;
  if (noDisputes) behavioral += 5;
  behavioral += Math.min(Number(data.positive_feedback_ratio || 0), 5);
  if (data.training_completed || data.training_certified) behavioral += 3;
  behavioral += Math.min(Number(data.platform_engagement || 0), 2);

  const total = identity + health + references + performance + behavioral;

  return {
    total: Math.min(100, Math.max(0, total)),
    breakdown: {identity, health, references, performance, behavioral},
  };
}

/**
 * Merge worker object fields + AsyncStorage scoreData into one flat object
 * then calculate score. Use this everywhere to get consistent results.
 */
export function getUnifiedTrustScore(worker = {}, savedScoreData = {}) {
  const hasSavedData = savedScoreData._hasLocalData === true;

  // If server-side trust score exists AND no saved score data locally — trust the server.
  // Accept alternate server fields in case the API returns trustScore or score.
  const serverTrustScore = typeof worker.trust_score === 'number' ? worker.trust_score
    : typeof worker.trustScore === 'number' ? worker.trustScore
    : typeof worker.score === 'number' ? worker.score
    : undefined;

  if (typeof serverTrustScore === 'number' && serverTrustScore > 0 && !hasSavedData) {
    return serverTrustScore;
  }

  // If we have saved AsyncStorage score data — use it (merged with worker flags)
  if (hasSavedData) {
    const merged = {
      ...savedScoreData,
      // Only merge worker flags if they are TRUE — never downgrade saved true to false
      national_id_verified:  savedScoreData.national_id_verified  || (worker.id_verified === true)       || false,
      address_verified:      savedScoreData.address_verified      || false,
      criminal_record_clean: savedScoreData.criminal_record_clean || (worker.background_checked === true) || false,
      biometric_matched:     savedScoreData.biometric_matched     || false,
      medical_cert_valid:    savedScoreData.medical_cert_valid    || (worker.health_verified === true)    || false,
      tb_test_negative:      savedScoreData.tb_test_negative      || (worker.tb_result === 'Negative')    || false,
      additional_tests_done: savedScoreData.additional_tests_done || false,
      first_aid_certified:   savedScoreData.first_aid_certified   || false,
      family_refs_verified:   savedScoreData.family_refs_verified   || false,
      employer_refs_positive: savedScoreData.employer_refs_positive || false,
      community_ref_verified: savedScoreData.community_ref_verified || false,
      peer_refs_verified:     savedScoreData.peer_refs_verified     || false,
      avg_rating:        savedScoreData.avg_rating        || worker.average_rating || 0,
      completion_rate:   savedScoreData.completion_rate   || 0,
      punctuality_score: savedScoreData.punctuality_score || 0,
      reliability_score: savedScoreData.reliability_score || 0,
      experience_years:  savedScoreData.experience_years  || worker.experience_years || 0,
      no_disputes:              savedScoreData.no_disputes !== undefined ? savedScoreData.no_disputes : true,
      positive_feedback_ratio:  savedScoreData.positive_feedback_ratio || 0,
      training_completed:       savedScoreData.training_completed || (worker.training_completed === true) || false,
      platform_engagement:      savedScoreData.platform_engagement || 0,
    };
    return calculateTrustScore(merged).total;
  }

  // No saved data and no server score — return 0, don't guess from worker flags
  // (worker flags at registration don't equal the trust score system points)
  return 0;
}

export function getUnifiedTrustTier(score) {
  if (score >= 85) return {label: 'Gold',      tierKey: 'gold',      color: '#D97706', bg: '#FEF3C7', border: '#F59E0B'};
  if (score >= 70) return {label: 'Silver',    tierKey: 'silver',    color: '#4B5563', bg: '#F3F4F6', border: '#9CA3AF'};
  if (score >= 55) return {label: 'Bronze',    tierKey: 'bronze',    color: '#B45309', bg: '#FFEDD5', border: '#D97706'};
  return             {label: 'Probation', tierKey: 'probation', color: '#DC2626', bg: '#FEE2E2', border: '#EF4444'};
}
