// ── API base URLs ─────────────────────────────────────────────────────────────
// Production direct-to-service URLs.
// Real device / production: uses these directly over HTTPS.
// Android emulator (no internet): see C:\Besew\Agency\start-besew-dev.ps1
//   to start the local reverse proxy and use http://localhost:8090 prefix instead.

const ACCOUNT_URL    = 'https://account.besewonline.com';
const PARTY_URL      = 'https://party.besewonline.com';
const JOB_URL        = 'https://job.besewonline.com';
// STUB — no dedicated commission service deployed yet.
// Aliased to account service so the app starts; any screen that appends a
// commission-specific path will receive a 404.  Replace when the service ships.
const COMMISSION_URL = 'https://account.besewonline.com';
// STUB — no dedicated matching service deployed yet.  Same caveat as COMMISSION_URL.
const MATCHING_URL   = 'https://account.besewonline.com';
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
