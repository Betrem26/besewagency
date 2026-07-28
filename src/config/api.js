// ── Production cloud services ─────────────────────────────────────────────
const ACCOUNT_URL    = 'https://account.besewonline.com';
const PARTY_URL      = 'https://party.besewonline.com';
const JOB_URL        = 'https://jobs.besewonline.com';
const COMMISSION_URL = 'https://commission.besewonline.com/api';
const MATCHING_URL   = 'https://matching.besewonline.com';
const AGENCY_URL     = 'https://agency.besewonline.com';

// Local party-service — points to staging until production is deployed
// Once instructor merges MR !22, change to PARTY_URL
const LOCAL_PARTY_URL = 'https://stage-party.besewonline.com';

const authHeaders = token => ({
  Accept: 'application/json',
  'Content-Type': 'application/json',
  ...(token ? {Authorization: `Bearer ${token}`} : {}),
});

export {
  ACCOUNT_URL,
  PARTY_URL,
  LOCAL_PARTY_URL,
  JOB_URL,
  COMMISSION_URL,
  MATCHING_URL,
  AGENCY_URL,
  authHeaders,
};
