/**
 * Unified Trust Score Calculator — SINGLE SOURCE OF TRUTH
 *
 * Scoring Breakdown (0 – 100 points) — matches backend domestic-trust-score.utility.ts:
 *
 *  § Identity Verification    30 pts max
 *    Fayda National ID verified   → +30
 *    Standard Kebele / other ID   → +15  (if not Fayda)
 *
 *  § Health Verification      25 pts max
 *    Full medical cert (HIV+HepB+TB) → +25
 *    Partial cert (health_verified)   → +12  (if not full)
 *
 *  § Guarantor / Waas         20 pts max
 *    Verified guarantor + ID photo   → +20
 *
 *  § Background & Clearance   15 pts max
 *    Police clearance cert           → +10
 *    Verified work experience ref    → +5
 *
 *  § Skills & Training        10 pts max
 *    Certified training document     → +10
 *
 * Badges:
 *   GOLD_TRUST   ≥ 90  (tier: gold)
 *   SILVER_TRUST ≥ 70  (tier: silver)
 *   BASIC        <  70  (tier: bronze / probation)
 */

/**
 * Primary calculation function.
 * Accepts the flat data object from registration form or AsyncStorage.
 * Returns { total, breakdown, tier, badge }.
 */
export function calculateTrustScore(data = {}) {
  // ── § Identity (30 pts max) ──────────────────────────────────────────────
  let identity = 0;
  if (data.fayda_id_verified) {
    identity = 30;
  } else if (data.national_id_verified || data.id_verified) {
    identity = 15;
  }

  // ── § Health (25 pts max) ────────────────────────────────────────────────
  let health = 0;
  if (data.full_medical_cert) {
    health = 25;
  } else if (data.medical_cert_valid || data.health_verified) {
    health = 12;
  }

  // ── § Guarantor / Waas (20 pts max) ─────────────────────────────────────
  const guarantor = (data.guarantor_verified || data.family_refs_verified) ? 20 : 0;

  // ── § Background & Clearance (15 pts max) ───────────────────────────────
  let background = 0;
  if (data.police_clearance || data.background_checked || data.criminal_record_clean) {
    background += 10;
  }
  if (data.work_reference_verified || data.employer_refs_positive) {
    background += 5;
  }
  background = Math.min(background, 15);

  // ── § Skills & Training (10 pts max) ────────────────────────────────────
  const skills = (data.training_certified || data.training_completed || data.first_aid_certified) ? 10 : 0;

  const total = Math.min(100, Math.max(0, identity + health + guarantor + background + skills));

  const tier  = tierFromScore(total);
  const badge = badgeFromScore(total);

  return {
    total,
    breakdown: { identity, health, guarantor, background, skills },
    tier,
    badge,
  };
}

/**
 * Merge worker object + saved AsyncStorage data, then calculate.
 * Use this in list/card views to get consistent display scores.
 */
export function getUnifiedTrustScore(worker = {}, savedScoreData = {}) {
  const hasSavedData = savedScoreData._hasLocalData === true;

  // If the server returned a trust_score and we have no local overrides — trust server
  const serverScore = typeof worker.trust_score === 'number' ? worker.trust_score
    : typeof worker.trustScore === 'number' ? worker.trustScore
    : undefined;

  if (typeof serverScore === 'number' && serverScore > 0 && !hasSavedData) {
    return serverScore;
  }

  if (hasSavedData) {
    const merged = {
      ...savedScoreData,
      // Never downgrade a saved true flag
      fayda_id_verified:       savedScoreData.fayda_id_verified       || false,
      national_id_verified:    savedScoreData.national_id_verified    || !!worker.id_verified,
      full_medical_cert:       savedScoreData.full_medical_cert       || false,
      health_verified:         savedScoreData.health_verified         || !!worker.health_verified,
      guarantor_verified:      savedScoreData.guarantor_verified      || false,
      police_clearance:        savedScoreData.police_clearance        || false,
      background_checked:      savedScoreData.background_checked      || !!worker.background_checked,
      work_reference_verified: savedScoreData.work_reference_verified || false,
      training_certified:      savedScoreData.training_certified      || false,
    };
    return calculateTrustScore(merged).total;
  }

  return serverScore ?? 0;
}

export function tierFromScore(score) {
  const n = Number(score) || 0;
  if (n >= 90) return 'Gold';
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
  if (n >= 90) return {label: 'Gold',      tierKey: 'gold',      color: '#D97706', bg: '#FEF3C7', border: '#F59E0B'};
  if (n >= 70) return {label: 'Silver',    tierKey: 'silver',    color: '#4B5563', bg: '#F3F4F6', border: '#9CA3AF'};
  if (n >= 55) return {label: 'Bronze',    tierKey: 'bronze',    color: '#B45309', bg: '#FFEDD5', border: '#D97706'};
  return         {label: 'Probation', tierKey: 'probation', color: '#DC2626', bg: '#FEE2E2', border: '#EF4444'};
}
