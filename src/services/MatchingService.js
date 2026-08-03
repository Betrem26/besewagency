/**
 * MatchingService — Smart algorithmic candidate matching & scoring engine
 * Connects to https://matching.besewonline.com and provides client fallback scoring
 */
import { MATCHING_URL, authHeaders } from '../config/api';

const JOB_TO_SERVICE = {
  'driver': 'driving', 'driving': 'driving',
  'cook': 'cooking', 'cooking': 'cooking',
  'housemaid': 'cleaning', 'cleaner': 'cleaning', 'cleaning': 'cleaning',
  'nanny': 'childcare', 'childcare': 'childcare',
  'elderly care': 'eldercare', 'eldercare': 'eldercare',
  'gardener': 'gardening', 'gardening': 'gardening',
  'security guard': 'security', 'security': 'security',
  'laundry': 'laundry',
};

/**
 * Calculates a match score (0–100%) for a worker against a household request
 * Dimensions:
 * 1. Role/Skill Match (40 pts)
 * 2. Salary Budget Fit (25 pts)
 * 3. Location Proximity (15 pts)
 * 4. Language Spoken (10 pts)
 * 5. Trust & Verification (10 pts)
 */
export function calculateMatchScore(worker, request) {
  if (!worker || !request) return { score: 0, percentage: 0, badges: [], breakdown: {} };

  let points = 0;
  const badges = [];
  const breakdown = {};

  // 1. Skill / Role Match (40 pts)
  const reqJobNorm = (request.job_type || '').toLowerCase().trim();
  const mappedReqJob = JOB_TO_SERVICE[reqJobNorm] || reqJobNorm;
  const reqServicesNorm = (request.required_services || [reqJobNorm])
    .map(s => JOB_TO_SERVICE[s.toLowerCase()] || s.toLowerCase());

  const workerServicesNorm = (worker.offered_services || []).map(s => (s || '').toLowerCase().trim());
  const workerRoleNorm = (worker.role || worker.primary_role || '').toLowerCase().trim();
  const mappedWorkerRole = JOB_TO_SERVICE[workerRoleNorm] || workerRoleNorm;

  const hasJobMatch = workerServicesNorm.includes(mappedReqJob) ||
                       mappedWorkerRole === mappedReqJob ||
                       workerServicesNorm.some(s => s.includes(mappedReqJob) || mappedReqJob.includes(s));

  if (hasJobMatch) {
    points += 40;
    badges.push('Skill Match');
    breakdown.skill = 'Matched';
  } else {
    // Partial service overlap
    const hits = reqServicesNorm.filter(sv => workerServicesNorm.includes(sv)).length;
    if (hits > 0) {
      points += 25;
      badges.push('Partial Skill');
      breakdown.skill = 'Partial';
    } else {
      breakdown.skill = 'No Direct Skill Match';
    }
  }

  // 2. Salary Budget Fit (25 pts)
  const workerExpected = Number(worker.salary_expectation || worker.expected_salary || worker.salary || 0);
  const householdBudget = Number(request.salary_budget || request.offered_salary || request.salary_max || 0);

  if (workerExpected > 0 && householdBudget > 0) {
    if (workerExpected <= householdBudget) {
      points += 25;
      badges.push('Within Budget');
      breakdown.salary = `Fits budget (${workerExpected} vs ${householdBudget} ETB)`;
    } else if (workerExpected <= householdBudget * 1.15) {
      points += 15;
      badges.push('Close to Budget');
      breakdown.salary = `Within 15% of budget`;
    } else {
      points += 5;
      breakdown.salary = `Above budget`;
    }
  } else {
    points += 15; // default neutral score if budget unspecified
  }

  // 3. Location Proximity (15 pts)
  const wLocation = (worker.subcity || worker.city || worker.address || '').toLowerCase();
  const rLocation = (request.woreda || request.location_summary || request.region || request.city || '').toLowerCase();

  if (wLocation && rLocation) {
    if (wLocation === rLocation || rLocation.includes(wLocation) || wLocation.includes(rLocation)) {
      points += 15;
      badges.push('Same Location');
      breakdown.location = 'Direct Area Match';
    } else if (wLocation.includes('addis') && rLocation.includes('addis')) {
      points += 10;
      badges.push('Same City');
      breakdown.location = 'Addis Ababa Region';
    } else {
      points += 5;
    }
  } else {
    points += 10;
  }

  // 4. Language Spoken (10 pts)
  const wLangs = Array.isArray(worker.languages)
    ? worker.languages.map(l => l.toLowerCase())
    : (worker.languages || 'amharic').toLowerCase().split(',').map(s => s.trim());
  const rLang = (request.preferred_language || request.language || 'amharic').toLowerCase();

  if (wLangs.some(l => l.includes(rLang) || rLang.includes(l))) {
    points += 10;
    badges.push(`${rLang.charAt(0).toUpperCase() + rLang.slice(1)} Spoken`);
    breakdown.language = 'Language Matched';
  } else {
    points += 5;
  }

  // 5. Trust & Verification (10 pts)
  const isVerified = worker.id_verified || worker.national_id_verified;
  const isHealth = worker.health_verified || worker.medical_cert_valid;
  const trustScore = Number(worker.trust_score || 0);

  if (isVerified) points += 4;
  if (isHealth) points += 3;
  if (trustScore >= 70) points += 3;
  if (isVerified && isHealth) badges.push('Verified');

  const finalPercentage = Math.min(100, Math.max(0, points));

  return {
    score: points,
    percentage: finalPercentage,
    badges,
    breakdown,
    isTopMatch: finalPercentage >= 80,
  };
}

/**
 * Ranks a list of workers by match score for a target household request
 */
export function rankCandidates(workers, request) {
  if (!Array.isArray(workers)) return [];

  return workers.map(w => {
    const matchData = calculateMatchScore(w, request);
    return {
      ...w,
      matchScore: matchData.percentage,
      matchDetails: matchData,
    };
  }).sort((a, b) => b.matchScore - a.matchScore);
}

/**
 * Calls remote Intelligence Ranking API on https://matching.besewonline.com
 * Endpoint: POST /api/v1/intelligence/rank-candidates/{requestId}
 */
export async function fetchRemoteRankedCandidates(requestId, candidates, token) {
  try {
    const candidateIds = (candidates || []).map(c => c.party_id || c.candidate_party_id || c.id || c._id);
    const res = await fetch(`${MATCHING_URL}/api/v1/intelligence/rank-candidates/${encodeURIComponent(requestId)}`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ candidate_ids: candidateIds }),
    });
    if (!res.ok) throw new Error('Remote ranking service unavailable');
    const data = await res.json();
    return data;
  } catch (err) {
    // Graceful fallback to client-side algorithmic ranking
    return rankCandidates(candidates, { id: requestId });
  }
}

/**
 * Optional single-match API call to https://matching.besewonline.com if online
 */
export async function getRemoteMatchingScore(workerId, requestId, token) {
  try {
    const res = await fetch(`${MATCHING_URL}/api/v1/match`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ worker_id: workerId, request_id: requestId }),
    });
    if (!res.ok) throw new Error('Remote matching unavailable');
    return await res.json();
  } catch (err) {
    return null; // Fallback to local scoring gracefully
  }
}
