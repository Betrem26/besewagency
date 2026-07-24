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

// ── Worker Requests (job-service) ─────────────────────────────────────────────

/**
 * Broker: get all open worker requests
 * Supports filters: location, service, employment_type
 */
export const getOpenWorkerRequests = async (filters = {}) => {
  const h = await headers();
  const params = new URLSearchParams();
  if (filters.location) params.append('location', filters.location);
  if (filters.service) params.append('service', filters.service);
  if (filters.employment_type) params.append('employment_type', filters.employment_type);
  const query = params.toString() ? `?${params.toString()}` : '';
  const res = await fetch(`${JOB_URL}/worker-requests${query}`, {headers: h});
  return parseResponse(res);
};

/**
 * Household: get my own requests
 * Uses JWT sub claim server-side, no partyId needed in path
 */
export const getMyWorkerRequests = async () => {
  const h = await headers();
  const res = await fetch(`${JOB_URL}/worker-requests/my-requests`, {headers: h});
  return parseResponse(res);
};

/**
 * Household: create a worker request
 * @param {object} dto — matches CreateWorkerRequestDto
 */
export const createWorkerRequest = async (dto) => {
  const h = await headers();
  const res = await fetch(`${JOB_URL}/worker-requests`, {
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
  const res = await fetch(`${JOB_URL}/worker-requests/${encodeURIComponent(id)}`, {headers: h});
  return parseResponse(res);
};

/**
 * Broker: assign a worker to an open request
 * Changes request status: OPEN → ASSIGNED
 * @param {string} requestId
 * @param {string} workerPartyId
 * @param {string} brokerPartyId
 */
export const assignWorkerToRequest = async (requestId, workerPartyId, brokerPartyId) => {
  const h = await headers();
  const res = await fetch(`${JOB_URL}/worker-requests/${encodeURIComponent(requestId)}/assign`, {
    method: 'PATCH',
    headers: h,
    body: JSON.stringify({
      worker_party_id: workerPartyId,
      broker_party_id: brokerPartyId,
    }),
  });
  return parseResponse(res);
};

/**
 * Household: close their own request
 */
export const closeWorkerRequest = async (requestId) => {
  const h = await headers();
  const res = await fetch(`${JOB_URL}/worker-requests/${encodeURIComponent(requestId)}/close`, {
    method: 'PATCH',
    headers: h,
    body: JSON.stringify({}),
  });
  return parseResponse(res);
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
export const createHouseholdAssignment = async (dto) => {
  const h = await headers();
  const res = await fetch(`${JOB_URL}/household-assignments`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify(dto),
  });
  return parseResponse(res);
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

const LOCAL_WORKERS_KEY = 'broker_local_workers';

/**
 * Save a worker locally to AsyncStorage (fallback when service is offline)
 */
const saveWorkerLocally = async (worker) => {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_WORKERS_KEY);
    const existing = raw ? JSON.parse(raw) : [];
    // avoid duplicates by party_id
    const filtered = existing.filter(w => w.party_id !== worker.party_id);
    await AsyncStorage.setItem(LOCAL_WORKERS_KEY, JSON.stringify([...filtered, worker]));
  } catch (_) {}
};

/**
 * Get locally stored workers (broker's offline roster)
 */
const getLocalWorkers = async () => {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_WORKERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (_) {
    return [];
  }
};

/**
 * Broker: get all registered domestic workers
 * Tries local party-service first, falls back to AsyncStorage roster
 */
export const getBrokerWorkers = async () => {
  const h = await headers();
  try {
    // Try local party-service (port 1205)
    const res = await fetch(`${LOCAL_PARTY_URL}/domestic-workers`, {headers: h});
    if (res.ok) return parseResponse(res);
  } catch (_) {}
  // Fallback: locally stored workers
  return getLocalWorkers();
};

/**
 * Register a new domestic worker profile
 * Tries local party-service (POST /domestic-workers) first.
 * If service is unreachable or returns 404, saves to AsyncStorage as local roster.
 *
 * DTO fields (only party_id is required):
 *   party_id, offered_services, employment_type, availability_status,
 *   preferred_location, experience_years, salary_expectation, salary_currency,
 *   accepts_live_in, broker_party_id
 */
export const registerDomesticWorker = async (dto) => {
  const h = await headers();

  // Build a clean DTO with only the fields the service knows about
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

  // Strip undefined fields so validator doesn't complain
  Object.keys(servicePayload).forEach(k => {
    if (servicePayload[k] === undefined) delete servicePayload[k];
  });

  try {
    const res = await fetch(`${LOCAL_PARTY_URL}/domestic-workers`, {
      method: 'POST',
      headers: h,
      body: JSON.stringify(servicePayload),
    });

    if (res.ok || res.status === 201) {
      const data = await parseResponse(res);
      // Also keep a local copy with the full app-specific fields
      await saveWorkerLocally({...dto, _source: 'service', createdAt: new Date().toISOString()});
      return data;
    }

    // 409 = already exists — treat as success
    if (res.status === 409) {
      await saveWorkerLocally({...dto, _source: 'service', createdAt: new Date().toISOString()});
      return {...servicePayload, _note: 'already_registered'};
    }

    // Service returned an error — fall through to local storage
    const errText = await res.text();
    console.warn(`[BrokerApiService] POST /domestic-workers returned ${res.status}: ${errText}`);
  } catch (networkErr) {
    console.warn('[BrokerApiService] party-service unreachable, saving locally:', networkErr.message);
  }

  // Offline fallback: store in AsyncStorage so the broker's roster still works
  const localRecord = {
    ...dto,
    _source: 'local',
    _id: dto.party_id,
    createdAt: new Date().toISOString(),
  };
  await saveWorkerLocally(localRecord);
  // Return the record so the UI can show success
  return localRecord;
};

/**
 * Search domestic workers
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
 * Get domestic worker profile by party ID
 */
export const getDomesticWorkerProfile = async (partyId) => {
  const h = await headers();
  const res = await fetch(`${PARTY_URL}/domestic-workers/${encodeURIComponent(partyId)}`, {headers: h});
  return parseResponse(res);
};

/**
 * Update domestic worker profile (availability, services etc.)
 */
export const updateDomesticWorkerProfile = async (partyId, dto) => {
  const h = await headers();
  const res = await fetch(`${PARTY_URL}/domestic-workers/${encodeURIComponent(partyId)}`, {
    method: 'PUT', headers: h, body: JSON.stringify(dto),
  });
  return parseResponse(res);
};

/**
 * Rate a worker after assignment completes
 */
export const rateDomesticWorker = async (partyId, rating) => {
  const h = await headers();
  const res = await fetch(`${PARTY_URL}/domestic-workers/${encodeURIComponent(partyId)}/rating`, {
    method: 'PUT', headers: h, body: JSON.stringify({rating}),
  });
  return parseResponse(res);
};

/**
 * Broker: update a worker's availability status
 * @param {string} workerId  — worker's _id
 * @param {'available'|'assigned'|'unavailable'} status
 */
export const updateWorkerAvailability = async (workerId, status) => {
  const h = await headers();
  const res = await fetch(`${PARTY_URL}/employer/employees/${encodeURIComponent(workerId)}`, {
    method: 'PATCH',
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
  const [job, commission] = await Promise.all([
    checkServiceHealth(JOB_URL),
    checkServiceHealth(COMMISSION_URL),
  ]);
  return {job, commission, party: true, account: true}; // party/account are cloud — always assume up
};

/**
 * Search brokers by company type and optional city
 * Used by households to find a licensed broker
 */
export const searchBrokers = async (city = '') => {
  const h = await headers();
  const params = new URLSearchParams({company_type: 'Broker'});
  if (city) params.append('city', city);
  const res = await fetch(`${ACCOUNT_URL}/company-data?${params.toString()}`, {headers: h});
  return parseResponse(res);
};

/**
 * Get broker company profile by company ID
 */
export const getBrokerProfile = async (companyId) => {
  const h = await headers();
  const res = await fetch(`${ACCOUNT_URL}/company-data/${encodeURIComponent(companyId)}`, {headers: h});
  return parseResponse(res);
};
