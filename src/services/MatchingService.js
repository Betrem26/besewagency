/**
 * MatchingService — local candidate ranking for broker worker selection.
 *
 * rankCandidates(workers, request) → workers[] sorted by match quality,
 * each enriched with { matchScore, matchDetails }.
 *
 * This is a client-side fallback. When the backend matching service
 * (POST /household-matching/rank-workers) is available, rankWorkersForRequest
 * in BrokerApiService.js is used instead for the API-based score.
 */

const JOB_TO_SERVICE = {
  driver: 'driving', driving: 'driving',
  cook: 'cooking', cooking: 'cooking',
  housemaid: 'cleaning', cleaner: 'cleaning', cleaning: 'cleaning',
  nanny: 'childcare', childcare: 'childcare',
  'elderly care': 'eldercare', eldercare: 'eldercare',
  gardener: 'gardening', gardening: 'gardening',
  'security guard': 'security', security: 'security',
  laundry: 'laundry',
};

/**
 * Score a single worker against a household request.
 * Returns a 0–100 integer and a details object.
 */
function scoreWorker(worker, request) {
  const reqJobRaw = (request.job_type || '').toLowerCase().trim();
  const mappedReqJob = JOB_TO_SERVICE[reqJobRaw] || reqJobRaw;
  const reqServices = (request.required_services || [reqJobRaw])
    .map(s => JOB_TO_SERVICE[s.toLowerCase()] || s.toLowerCase());

  const wServices = (worker.offered_services || []).map(s => s.toLowerCase());

  // Service match (0–40 pts) — MANDATORY gate
  const matchedServices = reqServices.filter(sv => wServices.includes(sv));
  const serviceHits = matchedServices.length;
  const jobHit = wServices.includes(mappedReqJob) ? 1 : 0;
  const serviceMatch = Math.max(serviceHits, jobHit);
  // Proportional: if request has 1 service and worker matches it → 40/40
  // If request has 2 services and worker matches 1 → 20/40
  const totalRequired = Math.max(reqServices.length, 1);
  const serviceScore = serviceMatch === 0 ? 0 : Math.round((Math.min(serviceMatch, totalRequired) / totalRequired) * 40);

  // Employment type match (0–20 pts)
  const reqArrangement = (
    request.arrangement ||
    request.employment_type ||
    ''
  ).toLowerCase();
  const wArrangement = (worker.employment_type || worker.arrangement || '').toLowerCase();
  const employmentScore = reqArrangement && wArrangement && wArrangement === reqArrangement ? 20 : 0;

  // Location match (0–20 pts)
  const reqRegion  = (request.region  || '').toLowerCase();
  const reqSubcity = (request.subcity || '').toLowerCase();
  const wRegion    = (worker.region   || '').toLowerCase();
  const wSubcity   = (worker.subcity  || worker.city || '').toLowerCase();
  const locationScore =
    (reqSubcity && wSubcity && wSubcity === reqSubcity) ? 20 :
    (reqRegion  && wRegion  && wRegion  === reqRegion)  ? 10 : 0;

  // Trust score component (0–20 pts)
  const trustRaw = Number(
    worker.trust_score ?? worker.trustScore ?? worker.score ?? 0,
  );
  const trustScore = Math.round((Math.min(trustRaw, 100) / 100) * 20);

  const total = serviceScore + employmentScore + locationScore + trustScore;

  const badges = [];
  // Add service badges (human-friendly) when services matched
  if (matchedServices && matchedServices.length > 0) {
    matchedServices.forEach(sv => {
      // capitalize first letter for display
      badges.push(sv.charAt(0).toUpperCase() + sv.slice(1));
    });
  } else if (jobHit && mappedReqJob) {
    badges.push(mappedReqJob.charAt(0).toUpperCase() + mappedReqJob.slice(1));
  }

  return {
    score: total,
    details: {
      serviceMatch,
      serviceScore,
      employmentScore,
      locationScore,
      trustScore,
      isTopMatch: total >= 60,
      matchedServices,
      badges,
    },
  };
}

/**
 * Rank an array of workers for a given household request.
 *
 * If a worker already carries server_service_matched (set by the API-based
 * ranking flow in BrokerApiService.rankWorkersForRequest), that value takes
 * priority for the service gate so the server's judgement is respected.
 *
 * @param {object[]} workers  - broker's worker roster
 * @param {object}   request  - household job request
 * @returns {object[]}        - workers sorted by match score, each with
 *                              { matchScore, matchDetails } added
 */
export function rankCandidates(workers, request) {
  if (!Array.isArray(workers) || !request) return workers || [];

  const scored = workers.map(w => {
    // Respect server-side match result when available
    const serverMatched = w.server_service_matched;
    const {score, details} = scoreWorker(w, request);

    const effectiveScore =
      serverMatched === true  ? Math.max(score, 40) :  // server says matched → boost
      serverMatched === false ? Math.min(score, 15) :  // server says no match → suppress
      score;

    return {
      ...w,
      matchScore:   effectiveScore,
      matchDetails: {
        ...details,
        isTopMatch: effectiveScore >= 60,
        serverMatched,
      },
    };
  });

  // Sort: workers with serviceMatch > 0 first, then by total score desc
  scored.sort((a, b) => {
    const aGate = a.matchDetails?.serviceMatch > 0 ? 1 : 0;
    const bGate = b.matchDetails?.serviceMatch > 0 ? 1 : 0;
    if (aGate !== bGate) return bGate - aGate;        // matched group first
    return (b.matchScore || 0) - (a.matchScore || 0); // then by score
  });

  return scored;
}
