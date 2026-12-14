// ── API base URLs ─────────────────────────────────────────────────────────────
// Production direct-to-service URLs.
const ACCOUNT_URL    = 'https://account.besewonline.com';
const PARTY_URL      = 'https://party.besewonline.com';
const JOB_URL        = 'https://job.besewonline.com';
const COMMISSION_URL = 'https://account.besewonline.com';   // no dedicated commission service yet
const MATCHING_URL   = 'https://account.besewonline.com';   // no dedicated matching service yet
const AGENCY_URL     = 'https://agency.besewonline.com';
const CANDIDATE_URL  = 'https://candidate.besewonline.com';

const authHeaders = token => ({
  Accept: 'application/json',
  'Content-Type': 'application/json',
  ...(token ? {Authorization: `Bearer ${token}`} : {}),
});

export {
  ACCOUNT_URL,
  PARTY_URL,
  JOB_URL,
  COMMISSION_URL,
  MATCHING_URL,
  AGENCY_URL,
  CANDIDATE_URL,
  authHeaders,
};
