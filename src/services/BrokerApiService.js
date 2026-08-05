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
import {JOB_URL, PARTY_URL, ACCOUNT_URL, COMMISSION_URL, MATCHING_URL} from '../config/api';

const LOCAL_PARTY_URL = 'https://stage-party.besewonline.com'; // staging fallback

// ── Local worker storage helpers ──────────────────────────────────────────────
const LOCAL_WORKERS_KEY = 'broker_local_workers';

// Per-broker storage key — prevents workers from leaking between accounts
const getBrokerWorkersKey = async () => {
  try {
    const partyId = await AsyncStorage.getItem('partyId');
    return partyId ? `broker_local_workers_${partyId}` : LOCAL_WORKERS_KEY;
  } catch (_) { return LOCAL_WORKERS_KEY; }
};

const saveWorkerLocally = async (worker) => {
  try {
    const key = await getBrokerWorkersKey();
    const raw = await AsyncStorage.getItem(key);
    const existing = raw ? JSON.parse(raw) : [];
    const filtered = existing.filter(w => w.party_id !== worker.party_id);
    await AsyncStorage.setItem(key, JSON.stringify([...filtered, worker]));
  } catch (_) {}
};

const getLocalWorkers = async () => {
  try {
    const key = await getBrokerWorkersKey();
    const raw = await AsyncStorage.getItem(key);
    const workers = raw ? JSON.parse(raw) : [];

    // Migrate old shared key data to per-broker key (one-time, silent)
    if (key !== LOCAL_WORKERS_KEY) {
      const oldRaw = await AsyncStorage.getItem(LOCAL_WORKERS_KEY);
      if (oldRaw) {
        const oldWorkers = JSON.parse(oldRaw);
        if (oldWorkers.length > 0) {
          // Merge old workers into per-broker key
          const merged = {...Object.fromEntries(workers.map(w => [w.party_id||w._id, w]))};
          oldWorkers.forEach(w => {
            const id = w.party_id || w._id;
            if (id && !merged[id]) merged[id] = w;
          });
          const mergedList = Object.values(merged);
          await AsyncStorage.setItem(key, JSON.stringify(mergedList));
          // Remove old shared key after migration
          await AsyncStorage.removeItem(LOCAL_WORKERS_KEY);
          return mergedList;
        }
      }
    }
    return workers;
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
 * Tries local party-service first, falls back to AsyncStorage.
 */
/**
 * getBrokerWorkers — fast: show local cache first, then sync from network in background.
 * Returns locally stored workers immediately (no waiting for network).
 */
export const getBrokerWorkers = async () => {
  // Always return local cache immediately for fast UI
  const local = await getLocalWorkers();

  // Kick off background sync — updates AsyncStorage silently
  (async () => {
    try {
      const h = await headers();
      const brokerPartyId = await AsyncStorage.getItem('partyId');

      // Try production party service — filter by broker_party_id if possible
      const query = brokerPartyId ? `?broker_party_id=${encodeURIComponent(brokerPartyId)}` : '';
      const res = await fetch(`${PARTY_URL}/domestic-workers${query}`, {headers: h});
      if (res.ok) {
        const data = await parseResponse(res);
        const allList = Array.isArray(data) ? data : data?.data || [];
        // Filter to only this broker's workers
        const list = brokerPartyId
          ? allList.filter(w => !w.broker_party_id || w.broker_party_id === brokerPartyId)
          : allList;
        if (list.length > 0) {
          const localMap = {};
          local.forEach(w => { localMap[w.party_id || w._id] = w; });
          list.forEach(w => { localMap[w.party_id || w._id] = {...(localMap[w.party_id || w._id] || {}), ...w}; });
          const key = await getBrokerWorkersKey();
          await AsyncStorage.setItem(key, JSON.stringify(Object.values(localMap)));
        }
        return;
      }
    } catch (_) {}
    // Staging fallback (best-effort, non-blocking)
    try {
      const h = await headers();
      const brokerPartyId = await AsyncStorage.getItem('partyId');
      const query = brokerPartyId ? `?broker_party_id=${encodeURIComponent(brokerPartyId)}` : '';
      const res = await fetch(`${LOCAL_PARTY_URL}/domestic-workers${query}`, {headers: h});
      if (res.ok) {
        const data = await parseResponse(res);
        const allList = Array.isArray(data) ? data : data?.data || [];
        const list = brokerPartyId
          ? allList.filter(w => !w.broker_party_id || w.broker_party_id === brokerPartyId)
          : allList;
        if (list.length > 0) {
          const localMap = {};
          local.forEach(w => { localMap[w.party_id || w._id] = w; });
          list.forEach(w => { localMap[w.party_id || w._id] = {...(localMap[w.party_id || w._id] || {}), ...w}; });
          const key = await getBrokerWorkersKey();
          await AsyncStorage.setItem(key, JSON.stringify(Object.values(localMap)));
        }
      }
    } catch (_) {}
  })();

  return local;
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

  // Only send fields the server's CreateDomesticWorkerProfileDto accepts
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
    special_skills:      dto.special_skills || [],
    // Part-time schedule fields (now supported by server)
    available_days:      dto.available_days,
    available_slots:     dto.available_slots,
    multi_household:     dto.multi_household,
  };
  Object.keys(servicePayload).forEach(k => {
    if (servicePayload[k] === undefined) delete servicePayload[k];
  });

  // 1. Try local party-service (has /domestic-workers endpoint)
  try {
    const res = await fetch(`${PARTY_URL}/domestic-workers`, {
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
  // Only send fields the UpdateDomesticWorkerProfileDto accepts
  const allowed = ['offered_services','employment_type','availability_status',
    'preferred_location','experience_years','salary_expectation','salary_currency',
    'accepts_live_in','special_skills','trust_score','trust_tier',
    'id_verified','health_verified','background_checked',
    'family_refs_verified','employer_refs_positive','community_ref_verified','peer_refs_verified',
    'family_references','employer_references','community_reference','training_reference','peer_references',
    'available_days','available_slots','multi_household'];
  const clean = {};
  allowed.forEach(k => { if (dto[k] !== undefined) clean[k] = dto[k]; });
  const res = await fetch(`${PARTY_URL}/domestic-workers/${encodeURIComponent(partyId)}`, {
    method: 'PUT', headers: h, body: JSON.stringify(clean),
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
 * Register broker in party-service — TWO STEPS:
 * 1. POST /party-profiles/simple-registration with party_type.id: 3 (BROKER, not 2=Agency)
 * 2. POST /brokers → registers broker service profile with service areas
 *
 * CRITICAL: party_type.id MUST be 3 (BROKER) so broker appears in household directory.
 * id:2 = corporate agency — do NOT use for individual licensed brokers.
 */
export const registerBrokerProfile = async ({
  name, phone_number, email,
  region, subcity, woreda,
  commission_rate, license_number,
}) => {
  const h = await headers();

  // Step 1 — Party profile with broker type
  const partyRes = await fetch(`${PARTY_URL}/party-profiles/simple-registration`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify({
      name:         name.trim(),
      ...(phone_number ? {phone_number: phone_number.trim()} : {}),
      ...(email        ? {email: email.trim().toLowerCase()}  : {}),
      party_type:   {id: 3, name: 'broker'},  // id:3 = BROKER
      entity_type:  'BROKER',
      country:      'Ethiopia',
      ...(region   ? {region}   : {}),
      ...(subcity  ? {subcity}  : {}),
      ...(woreda   ? {woreda}   : {}),
      specialized_in: 'Domestic Worker Placement',
      verification_status: 'VERIFIED',
      created_by:   '_self',
    }),
  });
  const partyData = await parseResponse(partyRes);
  const partyId = partyData?.party_id || partyData?._id;
  if (!partyId) throw new Error('Could not create broker party profile');

  // Step 2 — Register as broker (best-effort — party profile already created)
  fetch(`${PARTY_URL}/brokers`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify({
      party_id:                    partyId,
      company_id:                  partyId,  // fallback until company is set up
      commission_rate:             commission_rate || 10,
      commission_first_month_only: true,
      service_areas:               [region, subcity].filter(Boolean),
      max_workers_capacity:        50,
    }),
  }).catch(() => {});

  return {party_id: partyId, ...partyData};
};

/**
 * Register a party profile for a domestic worker (worker gets their own party_id).
 * Uses individual type (id:1) — worker is a person, not a broker or agency.
 */
export const registerWorkerPartyProfile = async ({name, phone_number, id_number, id_type}) => {
  const h = await headers();
  const body = {
    name:         name.trim(),
    party_type:   {id: 1, name: 'Individual'},
    country:      'Ethiopia',
    ...(phone_number ? {phone_number: phone_number.trim()} : {}),
    ...(id_number    ? {id_number: id_number.trim()}       : {}),
    ...(id_type      ? {id_type: id_type.toLowerCase().replace(/\s+/g, '_')} : {}),
  };
  const res = await fetch(`${PARTY_URL}/party-profiles/simple-registration`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify(body),
  });
  return parseResponse(res);
};

/**
 * Search brokers for household directory.
 * Uses GET /brokers/search — returns only party_type=3 (BROKER) profiles.
 * Falls back to /party-profiles/find-by-parytype/3 if brokers/search unavailable.
 */
export const searchBrokers = async (location = '') => {
  const h = await headers();
  try {
    // Primary: /brokers/search (returns verified brokers)
    const params = new URLSearchParams();
    if (location) params.append('location', location);
    params.append('is_verified', 'true');
    const query = params.toString() ? `?${params.toString()}` : '';

    const res = await fetch(`${PARTY_URL}/brokers/search${query}`, {headers: h});
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      const list = Array.isArray(data) ? data : data?.data || data?.brokers || [];
      if (list.length > 0) return list;
    }
  } catch (_) {}

  // Fallback: /party-profiles/find-by-party-type/3 (broker type)
  try {
    const res = await fetch(
      `${PARTY_URL}/party-profiles/find-by-party-type/3`,
      {headers: h},
    );
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      const list = Array.isArray(data) ? data : data?.data || data?.profiles || [];
      if (location) {
        const loc = location.toLowerCase();
        const filtered = list.filter(b =>
          (b.region||'').toLowerCase().includes(loc) ||
          (b.subcity||'').toLowerCase().includes(loc) ||
          (b.city||'').toLowerCase().includes(loc),
        );
        return filtered.length > 0 ? filtered : list;
      }
      return list;
    }
  } catch (_) {}

  // Last fallback: old agency endpoint
  try {
    const res = await fetch(`${PARTY_URL}/party-profiles/find-by-parytype/agency`, {headers: h});
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json().catch(() => ({}));
    return Array.isArray(data) ? data : data?.data || [];
  } catch (e) {
    throw new Error('Could not load brokers. ' + (e?.message || ''));
  }
};

/**
 * Rank broker workers for a household request using the matching service.
 * POST https://matching.besewonline.com/household-matching/rank-workers
 * Falls back to local scoring if matching service is unavailable.
 */
export const rankWorkersForRequest = async (request, workerPartyIds) => {
  const h = await headers();
  try {
    const res = await fetch(`${MATCHING_URL}/household-matching/rank-workers`, {
      method: 'POST',
      headers: h,
      body: JSON.stringify({
        request: {
          job_type:        request.job_type || '',
          required_services: request.required_services || [],
          employment_type: request.employment_type || request.arrangement || '',
          region:          request.region || '',
          subcity:         request.subcity || '',
          salary_budget:   request.salary_budget || request.offered_salary || 0,
        },
        worker_party_ids: workerPartyIds,
        party_service_url: LOCAL_PARTY_URL, // use staging — has domestic-workers
      }),
    });
    if (res.ok) {
      const data = await parseResponse(res);
      return {success: true, data: Array.isArray(data) ? data : []};
    }
  } catch (_) {}
  return {success: false}; // caller falls back to local scoring
};

export const getCompanyData = async (companyId) => {
  const h = await headers();
  const res = await fetch(`${ACCOUNT_URL}/company-data/${encodeURIComponent(companyId)}`, {headers: h});
  return parseResponse(res);
};

// Alias for backward compatibility
export const getBrokerProfile = getCompanyData;
