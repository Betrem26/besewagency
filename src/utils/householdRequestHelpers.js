/**
 * Normalize Party household-request + employer-candidate payloads for UI.
 */

export const JOB_TYPE_ENUM = [
  'Housemaid',
  'Nanny',
  'Cook',
  'Elderly Care',
  'Driver',
  'Gardener',
  'Security Guard',
  'Cleaner',
];

/** Map legacy / free-text labels → API job_type enum */
const JOB_TYPE_ALIASES = {
  'housemaid / general help': 'Housemaid',
  housemaid: 'Housemaid',
  'nanny / childcare': 'Nanny',
  nanny: 'Nanny',
  childcare: 'Nanny',
  'cook / chef': 'Cook',
  cook: 'Cook',
  chef: 'Cook',
  'elderly care': 'Elderly Care',
  driver: 'Driver',
  gardener: 'Gardener',
  'security guard': 'Security Guard',
  security: 'Security Guard',
  cleaner: 'Cleaner',
  cleaning: 'Cleaner',
};

export const normalizeJobType = value => {
  if (!value || typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (JOB_TYPE_ENUM.includes(trimmed)) return trimmed;
  const mapped = JOB_TYPE_ALIASES[trimmed.toLowerCase()];
  return mapped || trimmed;
};

export const normalizeJobTypes = list => {
  const raw = Array.isArray(list) ? list : list ? [list] : [];
  const out = [];
  raw.forEach(t => {
    const n = normalizeJobType(t);
    if (n && !out.includes(n)) out.push(n);
  });
  return out;
};

export const requestIdOf = req =>
  req?.id || req?._id || req?.request_id || null;

/** Apply UI aliases: salary_range, additional_notes, household_name */
export const normalizeHouseholdRequest = req => {
  if (!req || typeof req !== 'object') return req;
  const id = requestIdOf(req);
  const offered =
    req.salary_budget != null
      ? Number(req.salary_budget)
      : req.offered_salary != null
        ? Number(req.offered_salary)
        : req.salary_range != null && !Number.isNaN(Number(req.salary_range))
          ? Number(req.salary_range)
          : null;
  const currency = req.currency || 'ETB';
  const salary_range =
    req.salary_range ||
    (offered != null
      ? `${Number(offered).toLocaleString()} ${currency}`
      : null);
  const rawStatus = req.status != null ? String(req.status).toLowerCase().trim() : '';
  return {
    ...req,
    id,
    status: rawStatus || 'pending',
    job_type: normalizeJobType(req.job_type) || req.job_type,
    offered_salary: offered ?? req.offered_salary,
    salary_range,
    notes: req.notes ?? req.additional_notes ?? '',
    additional_notes: req.additional_notes ?? req.notes ?? '',
    household_name: req.household_name || req.householdName || null,
  };
};

export const normalizeRequestList = list =>
  (Array.isArray(list) ? list : []).map(normalizeHouseholdRequest);

const asList = data => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.candidates)) return data.candidates;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.results)) return data.results;
  return [];
};

const langsOf = c => {
  const raw = c.languages || c.language || [];
  if (Array.isArray(raw)) return raw.filter(Boolean);
  if (typeof raw === 'string') {
    return raw
      .split(/[,|/]/)
      .map(s => s.trim())
      .filter(Boolean);
  }
  return [];
};

/**
 * Normalize GET /employer/candidates item for broker matching UI + proposal payload.
 * Internal fields (display_name, party_id) stay on device; never send PII to household.
 */
export const normalizeBrokerCandidate = raw => {
  if (!raw || typeof raw !== 'object') return null;
  const party_id =
    raw.party_id ||
    raw.partyId ||
    raw.candidate_party_id ||
    raw.worker_id ||
    raw.id ||
    raw._id;
  if (!party_id) return null;

  const job_types = normalizeJobTypes(
    raw.job_types ||
      raw.jobTypes ||
      raw.roles ||
      raw.skills ||
      (raw.job_type ? [raw.job_type] : []),
  );

  const reference_code =
    raw.reference_code ||
    raw.ref_code ||
    raw.ref ||
    raw.candidate_code ||
    `CAND-${String(party_id).slice(-6).toUpperCase()}`;

  const trust_score = Number(
    raw.trust_score ?? raw.trustScore ?? raw.score ?? 0,
  );
  const trust_tier =
    raw.trust_tier || raw.trustTier || raw.tier || 'Bronze';

  return {
    id: String(raw.id || raw._id || party_id),
    party_id: String(party_id),
    candidate_party_id: String(party_id),
    reference_code,
    ref: reference_code,
    ref_code: reference_code,
    display_name: raw.display_name || raw.name || raw.full_name || null,
    experience_summary:
      raw.experience_summary ||
      raw.experience ||
      raw.experienceSummary ||
      'Verified candidate',
    experience:
      raw.experience_summary ||
      raw.experience ||
      raw.experienceSummary ||
      'Verified candidate',
    languages: langsOf(raw),
    job_types,
    trust_score,
    trust_tier,
    tier: trust_tier,
    id_verified: !!(raw.id_verified ?? raw.idVerified ?? raw.national_id_verified),
    health_verified: !!(
      raw.health_verified ??
      raw.healthVerified ??
      raw.medical_verified
    ),
    tb_tested: !!(raw.tb_tested ?? raw.tbTested ?? raw.tb_cleared),
    employer_rating:
      raw.employer_rating != null
        ? Number(raw.employer_rating)
        : raw.rating != null
          ? Number(raw.rating)
          : null,
    min_salary:
      raw.min_salary != null
        ? Number(raw.min_salary)
        : raw.minSalary != null
          ? Number(raw.minSalary)
          : null,
    region: raw.region || raw.city || null,
  };
};

export const normalizeBrokerCandidates = data =>
  asList(data)
    .map(normalizeBrokerCandidate)
    .filter(Boolean);

export const candidateMatchesJobType = (candidate, jobType) => {
  const want = normalizeJobType(jobType);
  if (!want) return true;
  const types = candidate?.job_types || [];
  if (!types.length) return true; // show all if roster has no tags
  const wantLower = want.toLowerCase();
  return types.some(t => {
    const tLower = (t || '').toLowerCase();
    return tLower.includes(wantLower) || wantLower.includes(tLower);
  });
};

export const agencyIdOf = userInfo =>
  userInfo?.party_id ||
  userInfo?.agency_id ||
  userInfo?.account_id ||
  userInfo?._id ||
  userInfo?.id ||
  null;

export const agencyNameOf = (userInfo, partyProfile) =>
  partyProfile?.agencyName ||
  partyProfile?.name ||
  userInfo?.agency_name ||
  userInfo?.profile_name ||
  userInfo?.name ||
  'Agency';
