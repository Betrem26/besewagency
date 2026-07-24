// Production cloud services
const ACCOUNT_URL = process.env.REACT_NATIVE_ACCOUNT_URL || 'https://account.besewonline.com';
const PARTY_URL   = process.env.REACT_NATIVE_PARTY_URL   || 'https://party.besewonline.com';
const AGENCY_URL  = process.env.REACT_NATIVE_AGENCY_URL  || 'https://agency.besewonline.com';

// Local services — point to machine IP so phone can reach them
// Machine IP: 192.168.0.111  (run: ip addr show | grep "inet " | grep -v 127)
const JOB_URL          = process.env.REACT_NATIVE_JOB_URL          || 'http://192.168.0.111:1203';
const COMMISSION_URL   = process.env.REACT_NATIVE_COMMISSION_URL    || 'http://192.168.0.111:1207';
// Party-service runs locally on port 1205 — used for domestic worker registration
const LOCAL_PARTY_URL  = process.env.REACT_NATIVE_LOCAL_PARTY_URL   || 'http://192.168.0.111:1205';

const authHeaders = token => ({
  Accept: 'application/json',
  'Content-Type': 'application/json',
  ...(token ? {Authorization: `Bearer ${token}`} : {}),
});

export {ACCOUNT_URL, PARTY_URL, LOCAL_PARTY_URL, JOB_URL, AGENCY_URL, COMMISSION_URL, authHeaders};
