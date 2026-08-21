/**
 * Unified Trust Score Calculator — MATCHES BACKEND domestic-trust-score.utility.ts
 *
 * Scoring Breakdown (0 – 100 points):
 *
 *  § Identity Verification    30 pts max
 *    Fayda National ID                     → +15 pts
 *    Standard ID (Kebele/Passport/Licence) → +10 pts  (if not Fayda)
 *    Address verified (region + woreda)    → +5 pts
 *    Criminal record clean (police cert)   → +5 pts
 *    Biometric match                       → +5 pts
 *
 *  § Health Verification      15 pts max
 *    Medical certificate valid             → +5 pts
 *    TB test negative                      → +5 pts
 *    Additional tests done (HIV/HepB)      → +3 pts
 *    First aid certified                   → +2 pts
 *
 *  § References               25 pts max
 *    Family references (also guarantor)    → +10 pts
 *    Employer references (2+)              → +15 pts
 *    (Community/Peer kept in app, not scored)
 *
 *  § Skills & Training        10 pts max
 *    Training certificate                  → +10 pts
 *
 *  § Performance & Reputation 20 pts max  (only when HH has rated)
 *    Avg rating >= 4.0                     → +15 pts
 *    Avg rating >= 3.0 (< 4.0)            → +8 pts
 *    Would recommend                       → +5 pts
 *
 *  REMOVED (data not available):
 *    completed_assignments — never auto-updated by backend
 *    no_disputes           — never set to false anywhere
 *    guarantor_verified    — family member IS the guarantor, merged into family_refs
 *    community/peer refs   — kept in app, not scored
 */

export function calculateTrustScore(data = {}) {
  // §Identity (30 pts max)
  let identity = 0;
  if (data.fayda_id_verified)                                                                     identity += 15;
  else if (data.national_id_verified || data.id_verified)                                        identity += 10;
  if (data.address_verified)                                                                      identity += 5;
  if (data.criminal_record_clean || data.police_clearance || data.background_checked)            identity += 5;
  if (data.biometric_matched)                                                                     identity += 5;
  identity = Math.min(identity, 30);

  // §Health (15 pts max)
  let health = 0;
  if (data.medical_cert_valid || data.health_verified || data.full_medical_cert) health += 5;
  if (data.tb_test_negative)                                                      health += 5;
  if (data.additional_tests_done)                                                 health += 3;
  if (data.first_aid_certified)                                                   health += 2;
  health = Math.min(health, 15);

  // §References (25 pts max) — community/peer in app but 0 pts
  let references = 0;
  if (data.family_refs_verified || data.guarantor_verified)           references += 10;
  if (data.employer_refs_positive || data.work_reference_verified)    references += 15;
  references = Math.min(references, 25);

  // §Skills & Training (10 pts max)
  const skills = (data.training_certified || data.training_completed || data.first_aid_certified) ? 10 : 0;

  // §Performance (20 pts max) — only when rating_count > 0
  let performance = 0;
  const rating = data.avg_rating || data.average_rating || 0;
  const ratingCount = data.rating_count || 0;
  if (ratingCount > 0 && rating > 0) {
    if (rating >= 4.0)      performance += 15;
    else if (rating >= 3.0) performance += 8;
    if ((data.positive_feedback_ratio || 0) > 0) performance += 5;
  }
  performance = Math.min(performance, 20);

  const total = Math.min(100, Math.max(0, identity + health + references + skills + performance));

  return {
    total,
    breakdown: { identity, health, references, skills, performance },
    tier:  tierFromScore(total),
    badge: badgeFromScore(total),
  };
}

export function getUnifiedTrustScore(worker = {}, savedScoreData = {}) {
  const hasSavedData = savedScoreData._hasLocalData === true;

  const serverScore = typeof worker.trust_score === 'number' ? worker.trust_score
    : typeof worker.trustScore === 'number' ? worker.trustScore
    : undefined;

  if (typeof serverScore === 'number' && serverScore > 0 && !hasSavedData) {
    return serverScore;
  }

  if (hasSavedData) {
    const merged = {
      ...savedScoreData,
      fayda_id_verified:       savedScoreData.fayda_id_verified       || false,
      national_id_verified:    savedScoreData.national_id_verified     || !!worker.id_verified,
      id_verified:             savedScoreData.id_verified              || !!worker.id_verified,
      address_verified:        savedScoreData.address_verified         || false,
      criminal_record_clean:   savedScoreData.criminal_record_clean    || false,
      police_clearance:        savedScoreData.police_clearance         || false,
      background_checked:      savedScoreData.background_checked       || !!worker.background_checked,
      biometric_matched:       savedScoreData.biometric_matched        || false,
      medical_cert_valid:      savedScoreData.medical_cert_valid       || !!worker.health_verified,
      full_medical_cert:       savedScoreData.full_medical_cert        || false,
      health_verified:         savedScoreData.health_verified          || !!worker.health_verified,
      tb_test_negative:        savedScoreData.tb_test_negative         || false,
      additional_tests_done:   savedScoreData.additional_tests_done    || false,
      first_aid_certified:     savedScoreData.first_aid_certified      || false,
      family_refs_verified:    savedScoreData.family_refs_verified     || false,
      guarantor_verified:      savedScoreData.guarantor_verified       || false,
      employer_refs_positive:  savedScoreData.employer_refs_positive   || false,
      work_reference_verified: savedScoreData.work_reference_verified  || false,
      training_certified:      savedScoreData.training_certified       || false,
      training_completed:      savedScoreData.training_completed       || false,
      avg_rating:              savedScoreData.avg_rating               || worker.average_rating || 0,
      rating_count:            savedScoreData.rating_count             || worker.rating_count   || 0,
      positive_feedback_ratio: savedScoreData.positive_feedback_ratio  || 0,
    };
    return calculateTrustScore(merged).total;
  }

  return serverScore ?? 0;
}

export function tierFromScore(score) {
  const n = Number(score) || 0;
  if (n >= 85) return 'Gold';
  if (n >= 70) return 'Silver';
  if (n >= 55) return 'Bronze';
  return 'Probation';
}

export function badgeFromScore(score) {
  const n = Number(score) || 0;
  if (n >= 90) return 'GOLD_TRUST';
  if (n >= 70) return 'SILVER_TRUST';
  return 'BASIC';
}

export function getUnifiedTrustTier(score) {
  const n = Number(score) || 0;
  if (n >= 85) return {label: 'Gold',      tierKey: 'gold',      color: '#D97706', bg: '#FEF3C7', border: '#F59E0B'};
  if (n >= 70) return {label: 'Silver',    tierKey: 'silver',    color: '#4B5563', bg: '#F3F4F6', border: '#9CA3AF'};
  if (n >= 55) return {label: 'Bronze',    tierKey: 'bronze',    color: '#B45309', bg: '#FFEDD5', border: '#D97706'};
  return        {label: 'Probation', tierKey: 'probation', color: '#DC2626', bg: '#FEE2E2', border: '#EF4444'};
}
