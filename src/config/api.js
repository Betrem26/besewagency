const ACCOUNT_URL = process.env.REACT_NATIVE_ACCOUNT_URL || 'https://account.besewonline.com';
const PARTY_URL   = process.env.REACT_NATIVE_PARTY_URL   || 'https://party.besewonline.com';
const JOB_URL     = process.env.REACT_NATIVE_JOB_URL     || PARTY_URL;
const AGENCY_URL  = process.env.REACT_NATIVE_AGENCY_URL  || 'https://agency.besewonline.com';

const authHeaders = token => ({
  Accept: 'application/json',
  'Content-Type': 'application/json',
  ...(token ? {Authorization: `Bearer ${token}`} : {}),
});

export {ACCOUNT_URL, PARTY_URL, JOB_URL, AGENCY_URL, authHeaders};
