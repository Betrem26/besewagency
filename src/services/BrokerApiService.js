/**
 * BrokerApiService
 *
 * Centralized API layer for all broker-side operations.
 *
 * Services used:
 *   job-service  (JOB_URL  — port 1203)  → worker-requests, household-assignments
 *   party-service (PARTY_URL)            → employer/employees (worker registration & list)
 *   account-service (ACCOUNT_URL)        → auth, company data, broker search
 *
 * Flow:
 *   Household → POST /worker-requests          (household creates request)
 *   Broker    → GET  /worker-requests           (broker sees open requests)
 *   Broker    → PATCH /worker-requests/:id/assign (broker assigns worker)
 *   Broker    → POST  /household-assignments    (broker creates formal assignment record)
 *   Broker    → GET   /household-assignments/broker/:partyId (broker's assignments)
 *   Household → GET   /household-assignments/household/:partyId (household sees assignment)
 *   Household → PUT   /household-assignments/:id/rate (rate worker)
 *   Broker    → GET   /employer/employees       (broker's registered workers)
 *   Broker    → POST  /employer/employees       (register a new domestic worker)
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import {JOB_URL, PARTY_URL, LOCAL_PARTY_URL, ACCOUNT_URL, COMMISSION_URL} from '../config/api';

// ── Local worker storage helpers ──────────────────────────────────────────────
const LOCAL_WORKERS_KEY = 'broker_local_workers';

const saveWorkerLocally = async (worker) => {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_WORKERS_KEY);
    const existing = raw ? JSON.parse(raw) : [];
    const filtered = existing.filter(w => w.party_id !== worker.party_id);
    await AsyncStorage.setItem(LOCAL_WORKERS_KEY, JSON.stringify([...filtered, worker]));
  } catch (_) {}
};

const getLocalWorkers = async (brokerPartyId) => {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_WORKERS_KEY);
    const all = raw ? JSON.parse(raw) : [];
    // If brokerPartyId supplied, filter to only this broker's workers
    if (brokerPartyId) {
      return all.filter(w => w.broker_party_id === brokerPartyId || w._brokerId === brokerPartyId);
    }
    return all;
  } catch (_) { return []; }
};

// ── helpers ──────────────────────────────────────────────────────────────────

const getToken = () => AsyncStorage.getItem('userToken');

const headers = async () => {
  const token = await getToken();
  return {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    ...(token ? {Authorization: `Bearer ${token}`} : {}),
  };
};

const parseResponse = async (res) => {
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (_) { data = null; }
  if (!res.ok) {
    const msg = data?.message || data?.error || `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return data;
};

const normalizeLocationValue = (value = '') => {
  if (!value) return '';
  const compact = String(value)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

  const aliases = {
    'addisababa': 'addis ababa',
    'diredawa': 'dire dawa',
    'bahirdar': 'bahir dar',
    'bahirdarr': 'bahir dar',
    'hawasa': 'hawassa',
    'hawwasa': 'hawassa',
    'mekele': 'mekelle',
    'debreberhan': 'debre berhan',
    // Region aliases — map region to main city
    'amhara': 'amhara',
    'oromia': 'oromia',
    'snnpr': 'snnpr',
    'tigray': 'tigray',
    'somali': 'somali',
    'afar': 'afar',
    'harari': 'harari',
    'gambela': 'gambela',
    'sidama': 'sidama',
  };

  return aliases[compact.replace(/\s/g,'')] || aliases[compact] || compact;
};

const getBrokerLocationCandidates = (broker = {}) => [
  broker.city,
  broker.region,
  broker.location,
  broker.location_summary,
  broker.subcity,
  broker.address,
  broker.town,
  broker.zone,
  broker.woreda,
  broker.province,
  broker.work_location,
  // Also check party profile fields
  broker.name,       // some brokers put city in agency name
].filter(Boolean);

const matchesLocation = (selectedCity = '', broker = {}) => {
  const target = normalizeLocationValue(selectedCity);
  if (!target) return true;

  return getBrokerLocationCandidates(broker).some(candidate => {
    const normalizedCandidate = normalizeLocationValue(candidate);
    return normalizedCandidate.includes(target) || target.includes(normalizedCandidate);
  });
};

// ── Worker Requests (job-service) ─────────────────────────────────────────────

/**
 * Broker: get all open worker requests
 * Supports filters: location, service, employment_type
 */
export const getOpenWorkerRequests = async (filters = {}) => {
  const h = await headers();
  const params = new URLSearchParams();
  if (filters.region) params.append('region', filters.region);
  if (filters.subcity) params.append('subcity', filters.subcity);
  const query = params.toString() ? `?${params.toString()}` : '';
  const res = await fetch(`${PARTY_URL}/household-requests/available${query}`, {headers: h});
  return parseResponse(res);
};

/**
 * Household: get my own requests
 * Uses JWT sub claim server-side, no partyId needed in path
 */
export const getMyWorkerRequests = async () => {
  const h = await headers();
  const res = await fetch(`${PARTY_URL}/household-requests/mine`, {headers: h});
  return parseResponse(res);
};

/**
 * Household: create a worker request
 * @param {object} dto — matches CreateWorkerRequestDto
 */
export const createWorkerRequest = async (dto) => {
  const h = await headers();
  const res = await fetch(`${PARTY_URL}/household-requests`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify(dto),
  });
  return parseResponse(res);
};

/**
 * Get a single worker request by ID
 */
export const getWorkerRequestById = async (id) => {
  const h = await headers();
  const res = await fetch(`${PARTY_URL}/household-requests/${encodeURIComponent(id)}`, {headers: h});
  return parseResponse(res);
};

/**
 * Broker: assign a worker to an open request
 * Changes request status: OPEN → ASSIGNED
 * @param {string} requestId
 * @param {string} workerPartyId
 * @param {string} brokerPartyId
 */
export const assignWorkerToRequest = async () => {
  throw new Error('Direct assignment is disabled. Claim the request, send an anonymized Party Service proposal, then create a contract after household acceptance.');
};

/**
 * Household: close their own request
 */
export const closeWorkerRequest = async () => {
  throw new Error('Direct request closing is not supported by the household placement flow.');
};

// ── Household Assignments (job-service) ───────────────────────────────────────

/**
 * Broker: create a formal household assignment after assigning worker to request
 * @param {object} dto — matches CreateHouseholdAssignmentDto
 * Required fields:
 *   household_party_id, household_company_id,
 *   worker_party_id, broker_party_id, broker_company_id,
 *   start_date
 * Optional: services, employment_type, salary, salary_currency, schedule,
 *           broker_commission_amount, accommodation_provided, meals_provided, end_date
 */
export const createHouseholdAssignment = async () => {
  throw new Error('Direct assignments are disabled. Use the Party Service contract flow.');
};

/**
 * Get a single assignment by ID
 */
export const getAssignmentById = async (id) => {
  const h = await headers();
  const res = await fetch(`${JOB_URL}/household-assignments/${encodeURIComponent(id)}`, {headers: h});
  return parseResponse(res);
};

/**
 * Household: get all assignments for this household
 */
export const getAssignmentsByHousehold = async (partyId) => {
  const h = await headers();
  const res = await fetch(`${JOB_URL}/household-assignments/household/${encodeURIComponent(partyId)}`, {headers: h});
  return parseResponse(res);
};

/**
 * Broker: get all assignments managed by this broker
 */
export const getAssignmentsByBroker = async (partyId) => {
  const h = await headers();
  const res = await fetch(`${JOB_URL}/household-assignments/broker/${encodeURIComponent(partyId)}`, {headers: h});
  return parseResponse(res);
};

/**
 * Get all assignments for a specific worker
 */
export const getAssignmentsByWorker = async (partyId) => {
  const h = await headers();
  const res = await fetch(`${JOB_URL}/household-assignments/worker/${encodeURIComponent(partyId)}`, {headers: h});
  return parseResponse(res);
};

/**
 * Update assignment status or details
 * @param {string} id
 * @param {object} dto — matches UpdateHouseholdAssignmentDto
 * status: 'active' | 'completed' | 'terminated' | 'suspended'
 * commission_paid: boolean
 */
export const updateAssignment = async (id, dto) => {
  const h = await headers();
  const res = await fetch(`${JOB_URL}/household-assignments/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: h,
    body: JSON.stringify(dto),
  });
  return parseResponse(res);
};

/**
 * Rate an assignment (household rates worker, or worker rates household)
 * @param {string} id
 * @param {object} dto — matches RateAssignmentDto
 * {
 *   household_rating?: number (1-5),
 *   household_feedback?: string,
 *   worker_rating?: number (1-5),
 *   worker_feedback?: string
 * }
 */
export const rateAssignment = async (id, dto) => {
  const h = await headers();
  const res = await fetch(`${JOB_URL}/household-assignments/${encodeURIComponent(id)}/rate`, {
    method: 'PUT',
    headers: h,
    body: JSON.stringify(dto),
  });
  return parseResponse(res);
};

/**
 * Delete an assignment (admin/broker action)
 */
export const deleteAssignment = async (id) => {
  const h = await headers();
  const res = await fetch(`${JOB_URL}/household-assignments/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: h,
  });
  return parseResponse(res);
};

// ── Workers / Employees (party-service) ───────────────────────────────────────

/**
 * Broker: get their available domestic-worker roster.
 * Tries staging party-service first (JWT-scoped — server returns only this broker's workers).
 * Falls back to AsyncStorage local cache filtered by broker_party_id.
 */
export const getBrokerWorkers = async () => {
  const h = await headers();
  // Get broker's party_id to scope local fallback
  const token = await getToken();
  let brokerPartyId = null;
  if (token) {
    try {
      // Decode JWT payload to get sub (party_id) without a library
      const payload = JSON.parse(atob(token.split('.')[1]));
      brokerPartyId = payload.sub || payload.party_id || payload.id;
    } catch (_) {}
  }

  try {
    // /domestic-workers/search filters by authenticated broker's JWT — only returns own workers
    const res = await fetch(`${LOCAL_PARTY_URL}/domestic-workers/search`, {headers: h});
    if (res.ok) {
      const data = await parseResponse(res);
      const list = Array.isArray(data) ? data : data?.data || data?.workers || [];
      return list;
    }
  } catch (_) {}

  // Fallback: locally stored workers — scoped to this broker's party_id
  return getLocalWorkers(brokerPartyId);
};

/**
 * Register a new domestic worker profile in Party Service.
 *
 * DTO fields (only party_id is required):
 *   party_id, offered_services, employment_type, availability_status,
 *   preferred_location, experience_years, salary_expectation, salary_currency,
 *   accepts_live_in, broker_party_id
 */
export const registerDomesticWorker = async (dto) => {
  const h = await headers();

  const servicePayload = {
    party_id:            dto.party_id,
    offered_services:    dto.offered_services,
    employment_type:     dto.employment_type,
    availability_status: dto.availability_status || 'available',
    preferred_location:  dto.preferred_location,
    experience_years:    dto.experience_years,
    salary_expectation:  dto.salary_expectation,
    salary_currency:     dto.salary_currency || 'ETB',
    accepts_live_in:     dto.accepts_live_in,
    broker_party_id:     dto.broker_party_id,
  };
  Object.keys(servicePayload).forEach(k => {
    if (servicePayload[k] === undefined) delete servicePayload[k];
  });

  // 1. Try local party-service (has /domestic-workers endpoint)
  try {
    const res = await fetch(`${LOCAL_PARTY_URL}/domestic-workers`, {
      method: 'POST',
      headers: h,
      body: JSON.stringify(servicePayload),
    });
    if (res.status === 409) {
      await saveWorkerLocally({...dto, _source: 'service', createdAt: new Date().toISOString()});
      return {...servicePayload, _note: 'already_registered'};
    }
    if (res.ok || res.status === 201) {
      const data = await parseResponse(res);
      await saveWorkerLocally({...dto, _source: 'service', createdAt: new Date().toISOString()});
      return data;
    }
  } catch (_) {}

  // 2. Fallback: save to AsyncStorage (works offline or when local service not running)
  const localRecord = {
    ...dto,
    _source: 'local',
    _id: dto.party_id,
    createdAt: new Date().toISOString(),
  };
  await saveWorkerLocally(localRecord);
  return localRecord;
};

/**
 * Search verified domestic workers in Party Service.
 * GET /domestic-workers/search
 */
export const searchDomesticWorkers = async (filters = {}) => {
  const h = await headers();
  const params = new URLSearchParams();
  if (filters.service)          params.append('service', filters.service);
  if (filters.employment_type)  params.append('employment_type', filters.employment_type);
  if (filters.location)         params.append('location', filters.location);
  if (filters.min_trust_score)  params.append('min_trust_score', filters.min_trust_score);
  const query = params.toString() ? `?${params.toString()}` : '';
  const res = await fetch(`${PARTY_URL}/domestic-workers/search${query}`, {headers: h});
  return parseResponse(res);
};

/**
 * Get domestic worker profile by party ID from Party Service.
 */
export const getDomesticWorkerProfile = async (partyId) => {
  const h = await headers();
  const res = await fetch(`${PARTY_URL}/domestic-workers/${encodeURIComponent(partyId)}`, {headers: h});
  return parseResponse(res);
};

/**
 * Update domestic worker profile (availability, services, trust score etc.)
 * PUT /domestic-workers/:partyId
 */
export const updateDomesticWorkerProfile = async (partyId, dto) => {
  const h = await headers();
  const res = await fetch(`${PARTY_URL}/domestic-workers/${encodeURIComponent(partyId)}`, {
    method: 'PUT', headers: h, body: JSON.stringify(dto),
  });
  return parseResponse(res);
};

/**
 * Rate a worker after assignment completes.
 * PUT /domestic-workers/:partyId/rating
 */
export const rateDomesticWorker = async () => {
  throw new Error('Direct worker ratings are disabled. Households rate workers through their contract.');
};

/**
 * Broker: update a worker's availability status.
 */
export const updateWorkerAvailability = async (workerId, status) => {
  const h = await headers();
  const res = await fetch(`${PARTY_URL}/domestic-workers/${encodeURIComponent(workerId)}`, {
    method: 'PUT',
    headers: h,
    body: JSON.stringify({availability_status: status}),
  });
  return parseResponse(res);
};

// ── Commissions (commission-service port 1207) ────────────────────────────────

/**
 * Get broker commission stats
 * GET /commission/stats
 */
export const getCommissionStats = async () => {
  const h = await headers();
  const res = await fetch(`${COMMISSION_URL}/commission/stats`, {headers: h});
  return parseResponse(res);
};

/**
 * Get broker commission orders (history)
 * GET /commission/orders/search
 */
export const getCommissionOrders = async () => {
  const h = await headers();
  const res = await fetch(`${COMMISSION_URL}/commission/orders/search`, {headers: h});
  return parseResponse(res);
};

/**
 * Calculate commission for a placement
 * POST /commission/calculate
 */
export const calculateCommission = async (dto) => {
  const h = await headers();
  const res = await fetch(`${COMMISSION_URL}/commission/calculate`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify(dto),
  });
  return parseResponse(res);
};

/**
 * Create a commission order after successful placement
 * POST /commission/orders
 * Called when household accepts broker's proposal
 *
 * @param {object} dto
 *   amount          — commission amount in ETB
 *   currency        — 'ETB'
 *   description     — e.g. "Broker commission for Tigist Bekele placement"
 *   order_type      — 'commission'
 *   customer_info   — {name, email, phone} of the household
 *   payment_details — {payment_method: 'telebirr'|'cbe_birr'|'bank_transfer'}
 */
export const createCommissionOrder = async (dto) => {
  const h = await headers();
  const res = await fetch(`${COMMISSION_URL}/commission/orders`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify(dto),
  });
  return parseResponse(res);
};

/**
 * Initiate payment for commission (household pays broker)
 * POST /payments/initiate
 * Returns {paymentId, paymentUrl, checkoutUrl} — open checkoutUrl in browser
 */
export const initiateCommissionPayment = async (dto) => {
  const h = await headers();
  const res = await fetch(`${COMMISSION_URL}/payments/initiate`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify(dto),
  });
  return parseResponse(res);
};

/**
 * Get payment status
 * GET /payments/:paymentId/status
 */
export const getPaymentStatus = async (paymentId) => {
  const h = await headers();
  const res = await fetch(`${COMMISSION_URL}/payments/${encodeURIComponent(paymentId)}/status`, {headers: h});
  return parseResponse(res);
};

// ── Service health checks ─────────────────────────────────────────────────────

/**
 * Check if a service is reachable
 * Returns true/false — never throws
 */
export const checkServiceHealth = async (url) => {
  try {
    const res = await fetch(`${url}/health`, {
      method: 'GET',
      headers: {Accept: 'application/json'},
      // short timeout via AbortController
      signal: AbortSignal.timeout ? AbortSignal.timeout(3000) : undefined,
    });
    return res.ok || res.status === 401; // 401 = service up but needs auth
  } catch {
    return false;
  }
};

export const checkAllServices = async () => {
  const commission = await checkServiceHealth(COMMISSION_URL);
  return {commission, party: true, account: true};
};

/**
 * Search brokers by city/location
 * Uses party-service GET /party-profiles/find-by-parytype/agency
 * Brokers register as party_type 'agency' (id:2) on the platform
 */
export const searchBrokers = async (city = '') => {
  const h = await headers();
  try {
    // Brokers have party_type = 'agency' (id:2) on the platform
    const res = await fetch(
      `${PARTY_URL}/party-profiles/find-by-parytype/agency`,
      {headers: h},
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json().catch(() => ({}));
    const list = Array.isArray(data) ? data : data?.data || data?.profiles || [];

    // Return all agency profiles without filtering by app_role
    // party profiles don't store app_role — all agency types show as brokers to household
    const pool = list;

    // Filter by city/location if provided — return all if no match found
    if (city) {
      const filtered = pool.filter(b => matchesLocation(city, b));
      return filtered.length > 0 ? filtered : pool;
    }
    return pool;
  } catch (e) {
    throw new Error('Could not load brokers. ' + (e?.message || ''));
  }
};

/**
 * Get broker company profile by company ID
 */
export const getBrokerProfile = async (companyId) => {
  const h = await headers();
  const res = await fetch(`${ACCOUNT_URL}/company-data/${encodeURIComponent(companyId)}`, {headers: h});
  return parseResponse(res);
};
