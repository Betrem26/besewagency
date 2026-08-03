/**
 * Unified Trust Score Calculator
 * Provides consistent, single-source-of-truth score (0–100) and tier labels
 * across all screens in the application.
 */

export function getUnifiedTrustScore(worker = {}) {
  // If backend trust_score exists and is greater than 0, use it
  if (typeof worker.trust_score === 'number' && worker.trust_score > 0) {
    return worker.trust_score;
  }

  let score = 0;

  // 1. National ID Verification (20 pts)
  if (worker.id_verified || worker.national_id_verified || worker.national_id) {
    score += 20;
  }

  // 2. Health & Medical Certification (20 pts)
  if (worker.health_verified || worker.medical_cert_valid || worker.medical_verified) {
    score += 20;
  }

  // 3. TB Test Clear (10 pts)
  if (worker.tb_tested || worker.tb_test_negative || worker.tb_result === 'Negative') {
    score += 10;
  }

  // 4. Criminal / Police Clearance (15 pts)
  if (worker.background_checked || worker.criminal_record_clean || worker.police_clearance) {
    score += 15;
  }

  // 5. Positive Employer / Family References (15 pts)
  if (worker.employer_refs_positive || worker.has_references || (worker.references_count && worker.references_count > 0)) {
    score += 15;
  }

  // 6. Professional Training Completed (10 pts)
  if (worker.training_completed || worker.training_certified) {
    score += 10;
  }

  // 7. Practical Experience (up to 10 pts — 2 pts per year)
  const expYears = Number(worker.experience_years || worker.years_experience || 0);
  if (expYears > 0) {
    score += Math.min(10, expYears * 2);
  }

  return Math.min(100, Math.max(0, score));
}

export function getUnifiedTrustTier(score) {
  if (score >= 85) return { label: 'Gold', tierKey: 'gold', color: '#D97706', bg: '#FEF3C7', border: '#F59E0B' };
  if (score >= 70) return { label: 'Silver', tierKey: 'silver', color: '#4B5563', bg: '#F3F4F6', border: '#9CA3AF' };
  if (score >= 50) return { label: 'Bronze', tierKey: 'bronze', color: '#B45309', bg: '#FFEDD5', border: '#D97706' };
  return { label: 'Probation', tierKey: 'probation', color: '#DC2626', bg: '#FEE2E2', border: '#EF4444' };
}
