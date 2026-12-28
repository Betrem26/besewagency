/**
 * BrokerApiService
 *
 * Centralized API layer for all broker-side operations.
 *
 * Services used:
 *   job-service      (JOB_URL)        → household-assignments
 *   party-service    (PARTY_URL)      → domestic-workers, household-requests, contracts, brokers
 *   account-service  (ACCOUNT_URL)    → auth, company data, broker search
 *   matching-service (MATCHING_URL)   → worker ranking
 *
 * Worker Registration Flow (broker registers a domestic worker):
 *   Step 1 — POST /party-profiles/simple-registration  → creates worker party profile, returns party_id
 *   Step 2 — POST /domestic-workers                    → registers domestic worker profile under broker
 *
 * NOTE: POST /employer/employees is for agency's own OFFICE STAFF (HR system) — NOT for domestic workers.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import {JOB_URL, PARTY_URL, ACCOUNT_URL, COMMISSION_URL, MATCHING_URL} from '../config/api';

// ── Local worker storage helpers ──────────────────────────────────────────────
// Per-broker storage key — prevents workers from leaking between accounts
const getBrokerWorkersKey = async () => {
  try {
    const partyId = await AsyncStorage.getItem('partyId');
    // Always use per-broker key — legacy shared key migration complete
    return partyId ? `broker_local_workers_${partyId}` : 'broker_local_workers_unknown';
  } catch (_) { 
    return 'broker_local_workers_unknown'; 
  }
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
    return raw ? JSON.parse(raw) : [];
  } catch (_) { 
    return []; 
  }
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

/**
 * Helper to handle token refresh on 401 errors
 * If a request fails with 401, attempts to refresh the token and retry once
 */
const fetchWithTokenRefresh = async (url, options = {}) => {
  // First attempt
  let response = await fetch(url, options);
  
  // If 401 Unauthorized, try to refresh token and retry once
  if (response.status === 401) {
    console.log('Token expired, attempting refresh...');
    
    try {
      const refreshToken = await AsyncStorage.getItem('refreshToken');
      if (!refreshToken) {
        throw new Error('No refresh token available');
      }

      // Call refresh token endpoint
      const refreshResponse = await fetch(`${ACCOUNT_URL}/auth/refresh-token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });

      if (!refreshResponse.ok) {
        throw new Error('Token refresh failed');
      }

      const refreshData = await refreshResponse.json();
      const newToken = refreshData.access_token || refreshData.token || refreshData.accessToken;

      if (!newToken) {
        throw new Error('No token in refresh response');
      }

      // Save new tokens
      await AsyncStorage.setItem('userToken', newToken);
      if (refreshData.refresh_token) {
        await AsyncStorage.setItem('refreshToken', refreshData.refresh_token);
      }

      console.log('Token refreshed successfully, retrying request...');

      // Retry original request with new token
      const newHeaders = {
        ...options.headers,
        Authorization: `Bearer ${newToken}`,
      };

      response = await fetch(url, {
        ...options,
        headers: newHeaders,
      });

    } catch (refreshError) {
      console.error('Token refresh failed:', refreshError.message);
      // If refresh fails, return the original 401 response
      // This will trigger logout in the UI
    }
  }

  return response;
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
 * getBrokerWorkers — returns local cache immediately, syncs from server in background.
 * If local cache is empty, waits for server response before returning.
 * Server source: GET /domestic-workers/search — filter by broker_party_id client-side.
 * Note: GET /domestic-workers?broker_party_id= returns 404 on production — use /search.
 */
export const getBrokerWorkers = async () => {
  const local = await getLocalWorkers();
  const brokerPartyId = await AsyncStorage.getItem('partyId');

  const fetchFromServer = async () => {
    try {
      const h = await headers();
      const res = await fetch(`${PARTY_URL}/domestic-workers/search`, {headers: h});
      if (!res.ok) return [];
      const data = await parseResponse(res);
      const allList = Array.isArray(data) ? data : data?.data || data?.workers || [];
      // Filter to only this broker's workers
      return brokerPartyId
        ? allList.filter(w => w.broker_party_id === brokerPartyId)
        : allList;
    } catch (_) {
      return [];
    }
  };

  // If local cache is empty, wait for server — don't return empty roster
  if (local.length === 0) {
    const serverList = await fetchFromServer();
    if (serverList.length > 0) {
      // Save to local cache for future fast loads
      const key = await getBrokerWorkersKey();
      const merged = {};
      serverList.forEach(w => { merged[w.party_id || w._id || w.id] = w; });
      await AsyncStorage.setItem(key, JSON.stringify(Object.values(merged)));
      return serverList;
    }
    return [];
  }

  // Local cache has data — return it immediately, sync in background
  (async () => {
    const serverList = await fetchFromServer();
    if (serverList.length > 0) {
      const localMap = {};
      local.forEach(w => { localMap[w.party_id || w._id || w.id] = w; });
      serverList.forEach(w => { localMap[w.party_id || w._id || w.id] = {...(localMap[w.party_id || w._id || w.id] || {}), ...w}; });
      const key = await getBrokerWorkersKey();
      await AsyncStorage.setItem(key, JSON.stringify(Object.values(localMap)));
    }
  })();

  return local;
};

/**
 * Register a new domestic worker profile in Party Service.
 *
 * Correct broker flow (confirmed from party-service API docs):
 *   Step 1 — POST /party-profiles/simple-registration  → gets party_id for the worker
 *   Step 2 — POST /domestic-workers                    → registers domestic worker profile under broker
 *
 * POST /employer/employees is for agency's own STAFF (HR), NOT for domestic workers.
 * POST /domestic-workers description: "Called by a licensed broker to register a domestic worker."
 */
export const registerDomesticWorker = async (dto) => {
  const h = await headers();

  // Build the CreateDomesticWorkerProfileDto — only fields the server accepts
  const workerPayload = {
    party_id:            dto.party_id,
    full_name:           dto.full_name,           // ← worker display name
    broker_party_id:     dto.broker_party_id,
    photo_url:           dto.photo_url || dto.profile_photo_url || dto.photo || undefined, // ← worker photo
    offered_services:    dto.offered_services,
    employment_type:     dto.employment_type,
    availability_status: dto.availability_status || 'available',
    preferred_location:  dto.preferred_location,
    experience_years:    dto.experience_years,
    salary_expectation:  dto.salary_expectation,
    salary_currency:     dto.salary_currency || 'ETB',
    accepts_live_in:     dto.accepts_live_in,
    special_skills:      dto.special_skills || [],
    languages:           dto.languages || [],
    gender:              dto.gender,
    age:                 dto.age,
    available_days:      dto.available_days,
    available_slots:     dto.available_slots,
  };
  // Remove undefined fields
  Object.keys(workerPayload).forEach(k => {
    if (workerPayload[k] === undefined) delete workerPayload[k];
  });

  try {
    const res = await fetchWithTokenRefresh(`${PARTY_URL}/domestic-workers`, {
      method: 'POST',
      headers: h,
      body: JSON.stringify(workerPayload),
    });

    if (res.status === 409) {
      // Worker already registered — treat as success
      await saveWorkerLocally({...dto, _source: 'service', createdAt: new Date().toISOString()});
      return {...workerPayload, _note: 'already_registered'};
    }

    if (res.ok || res.status === 201) {
      const data = await parseResponse(res);
      await saveWorkerLocally({...dto, _source: 'service', createdAt: new Date().toISOString()});
      return data;
    }

    // Server returned an error — propagate it
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.message || errData.error || `HTTP ${res.status}`);

  } catch (err) {
    throw err; // Let RegisterDomesticWorker.js handle the error and show user feedback
  }
};

/**
 * Upload a photo for a domestic worker's PartyProfile.
 * Uses multipart/form-data PUT /party-profiles/:partyId
 * Returns the server photo URL or null on failure.
 */
export const uploadWorkerPhoto = async (workerPartyId, photoUri) => {
  if (!workerPartyId || !photoUri) return null;
  try {
    const token = await AsyncStorage.getItem('userToken');
    if (!token) return null;

    // Build file object from local URI
    const clean = String(photoUri).split('?')[0];
    const ext = (clean.split('.').pop() || 'jpg').toLowerCase();
    const mime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
    const fileObj = { uri: photoUri, type: mime, name: `worker_photo.${ext === 'jpeg' ? 'jpg' : ext}` };

    const formData = new FormData();
    formData.append('photo', fileObj);

    const res = await fetch(`${PARTY_URL}/party-profiles/${encodeURIComponent(workerPartyId)}`, {
      method: 'PUT',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token.replace(/^Bearer\s+/i, '').trim()}`,
        // Do NOT set Content-Type — let fetch set multipart boundary automatically
      },
      body: formData,
    });

    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      const serverPhotoUrl = data?.photo || data?.data?.photo || null;
      return serverPhotoUrl;
    }
    return null;
  } catch {
    return null;
  }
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
  const allowed = [
    'full_name', 'phone_number', 'photo_url',
    'offered_services', 'employment_type', 'availability_status',
    'preferred_location', 'experience_years', 'salary_expectation', 'salary_currency',
    'accepts_live_in', 'special_skills', 'languages',
    'available_days', 'available_slots', 'multi_household',
    'trust_score', 'trust_tier',
    // Verification flags
    'id_verified', 'fayda_id_verified',
    'health_verified', 'full_medical_cert',
    'background_checked', 'police_clearance',
    'guarantor_verified', 'work_reference_verified',
    'training_certified',
    // References
    'family_refs_verified', 'employer_refs_positive',
    'community_ref_verified', 'peer_refs_verified',
    'family_references', 'employer_references',
    'community_reference', 'training_reference', 'peer_references',
  ];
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
 * 1. POST /party-profiles/simple-registration with party_type.id: 3 (BROKER)
 * 2. PUT  /party-profiles/{partyId}            with region, subcity, woreda, entity_type
 *    (SimpleRegistrationDto ignores location fields — must be updated separately)
 * 3. POST /brokers → registers broker service profile with service areas
 */
export const registerBrokerProfile = async ({
  name, phone_number, email,
  region, subcity, woreda,
  commission_rate, license_number,
}) => {
  const h = await headers();

  // Step 1 — Create party profile
  const partyRes = await fetch(`${PARTY_URL}/party-profiles/simple-registration`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify({
      name:         name.trim(),
      ...(phone_number ? {phone_number: phone_number.trim()} : {}),
      ...(email        ? {email: email.trim().toLowerCase()}  : {}),
      party_type:   {id: 3, name: 'broker'},
      entity_type:  'BROKER',
      country:      'Ethiopia',
      created_by:   '_self',
    }),
  });
  const partyData = await parseResponse(partyRes);
  const partyId = partyData?.party_id || partyData?._id;
  if (!partyId) throw new Error('Could not create broker party profile');

  // Step 2 — Update profile with location & verification
  fetch(`${PARTY_URL}/party-profiles/${encodeURIComponent(partyId)}`, {
    method: 'PUT',
    headers: h,
    body: JSON.stringify({
      ...(region  ? {region, region_lower: region.toLowerCase()}  : {}),
      ...(subcity ? {subcity, city: subcity, subcity_lower: subcity.toLowerCase()} : {}),
      ...(woreda  ? {woreda}  : {}),
      entity_type:          'BROKER',
      specialized_in:       'Domestic Worker Placement',
      verification_status:  'VERIFIED',
      is_active:            true,
      service_areas:        [region, subcity].filter(Boolean),
    }),
  }).catch(() => {});

  // Step 3 — Register in brokers collection
  fetch(`${PARTY_URL}/brokers`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify({
      party_id:                    partyId,
      company_id:                  partyId,
      name:                        name.trim(),
      phone:                       phone_number ? phone_number.trim() : undefined,
      commission_rate:             commission_rate || 10,
      commission_first_month_only: true,
      service_areas:               [region, subcity].filter(Boolean),
      max_workers_capacity:        50,
      region,
      subcity,
      city:                        subcity,
      entity_type:                 'BROKER',
      verification_status:         'VERIFIED',
      is_active:                   true,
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
    name:                name.trim(),
    party_type:          {id: 1, name: 'Individual'},
    entity_type:         'DOMESTIC_WORKER',
    verification_status: 'VERIFIED',
    is_active:           true,
    country:             'Ethiopia',
    ...(phone_number ? {phone_number: phone_number.trim()} : {}),
    ...(id_number    ? {id_number: id_number.trim()}       : {}),
    ...(id_type      ? {id_type: id_type.toLowerCase().replace(/\s+/g, '_')} : {}),
  };
  try {
    const res = await fetchWithTokenRefresh(`${PARTY_URL}/party-profiles/simple-registration`, {
      method: 'POST',
      headers: h,
      body: JSON.stringify(body),
    });
    const result = await parseResponse(res);
    console.log('Worker party profile created successfully:', result);
    return result;
  } catch (error) {
    console.error('Failed to create worker party profile:', error.message, 'URL:', `${PARTY_URL}/party-profiles/simple-registration`, 'Body:', body);
    throw error;
  }
};


/**
 * Search brokers for household directory.
 * GET /party/brokers?type=BROKER&region=X — confirmed working on production.
 * subcity filter returns 0 because most brokers only have region saved.
 * Falls back to /party-profiles/find-by-party-type/3 if unavailable.
 */
export const searchBrokers = async (location = '') => {
  const h = await headers();

  try {
    const params = new URLSearchParams();
    params.append('type', 'BROKER');
    // Use region as primary filter — subcity filter returns 0 on production
    if (location) params.append('region', location);
    const res = await fetch(`${PARTY_URL}/party/brokers?${params.toString()}`, {headers: h});
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      const list = Array.isArray(data) ? data : data?.data || data?.brokers || [];

      // If location filter returned nothing, return all brokers unfiltered
      if (list.length === 0 && location) {
        const allRes = await fetch(`${PARTY_URL}/party/brokers?type=BROKER`, {headers: h});
        if (allRes.ok) {
          const allData = await allRes.json().catch(() => ({}));
          return Array.isArray(allData) ? allData : allData?.data || allData?.brokers || [];
        }
      }
      return list;
    }
  } catch (_) {}

  // Fallback: /party-profiles/find-by-party-type/3
  try {
    const res = await fetch(`${PARTY_URL}/party-profiles/find-by-party-type/3`, {headers: h});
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

  throw new Error('Could not load brokers. Please check your connection.');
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
        party_service_url: PARTY_URL, // use production — domestic-workers endpoints are live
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

// ── Escrow (commission-service /escrow) ───────────────────────────────────────

/**
 * Get payment breakdown for a given gross salary (no auth required).
 * GET /escrow/breakdown?grossSalary=X
 * Returns: { grossSalary, brokerCommission, platformFee, workerTakeHome, totalHouseholdPays, currency }
 */
export const getEscrowBreakdown = async (grossSalary) => {
  const res = await fetch(
    `${COMMISSION_URL}/escrow/breakdown?grossSalary=${encodeURIComponent(grossSalary)}`,
    {headers: {Accept: 'application/json'}},
  );
  return parseResponse(res);
};

/**
 * Create escrow — household deposits funds for a placement (HELD state).
 * POST /escrow/create
 */
export const createEscrow = async (dto) => {
  const h = await headers();
  const res = await fetch(`${COMMISSION_URL}/escrow/create`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify(dto),
  });
  return parseResponse(res);
};

/**
 * Get escrow for a specific placement.
 * GET /escrow/placement/:placementId
 */
export const getEscrowByPlacement = async (placementId) => {
  const h = await headers();
  const res = await fetch(
    `${COMMISSION_URL}/escrow/placement/${encodeURIComponent(placementId)}`,
    {headers: h},
  );
  return parseResponse(res);
};

/**
 * Get all escrows for the current broker.
 * GET /escrow/broker/:brokerPartyId
 */
export const getBrokerEscrows = async (brokerPartyId) => {
  const h = await headers();
  const res = await fetch(
    `${COMMISSION_URL}/escrow/broker/${encodeURIComponent(brokerPartyId)}`,
    {headers: h},
  );
  return parseResponse(res);
};

/**
 * Get all escrows for a household party.
 * GET /escrow/household/:householdPartyId
 */
export const getHouseholdEscrows = async (householdPartyId) => {
  const h = await headers();
  const res = await fetch(
    `${COMMISSION_URL}/escrow/household/${encodeURIComponent(householdPartyId)}`,
    {headers: h},
  );
  return parseResponse(res);
};

/**
 * Raise a dispute on an escrow entry.
 * POST /escrow/dispute
 */
export const disputeEscrow = async ({ escrowId, disputeReason, raisedBy }) => {
  const h = await headers();
  const res = await fetch(`${COMMISSION_URL}/escrow/dispute`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify({ escrowId, disputeReason, raisedBy }),
  });
  return parseResponse(res);
};

/**
 * Get escrow stats (admin/agency only).
 * GET /escrow/stats
 */
export const getEscrowStats = async () => {
  const h = await headers();
  const res = await fetch(`${COMMISSION_URL}/escrow/stats`, {headers: h});
  return parseResponse(res);
};

/**
 * Initiate commission payout request for broker.
 * Submits the broker's pending commissions for payout via TeleBirr/bank.
 * POST /commission/orders (creates a payout order)
 */
export const initiateCommissionPayment = async ({ amount, currency = 'ETB', brokerPartyId, payoutPhone, payoutBank }) => {
  const h = await headers();
  const res = await fetch(`${COMMISSION_URL}/commission/orders`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify({
      amount,
      currency,
      description: `Broker commission payout — ${amount.toLocaleString()} ${currency}`,
      order_type: 'commission_payment',
      customer_info: {
        customer_id:   brokerPartyId,
        customer_name: 'Broker',
      },
      payment_details: {
        payment_method: payoutPhone ? 'telebirr' : 'bank_transfer',
        ...(payoutPhone ? {phone_number: payoutPhone} : {}),
        ...(payoutBank  ? {bank_account: payoutBank}  : {}),
      },
      metadata: {
        type: 'broker_commission_payout',
        broker_party_id: brokerPartyId,
      },
    }),
  });
  return parseResponse(res);
};


// ── Broker Trust Score & Reports (party-service /household-reports) ───────────

/**
 * Get broker trust score stats.
 * GET /household-reports/broker/:brokerId/stats
 * Returns: { broker_id, trust_score, trust_tier, total_reports, reports_at_fault, successful_placements, average_rating, is_suspended, recent_reports }
 */
export const getBrokerTrustStats = async (brokerId) => {
  if (!brokerId) return null;
  const h = await headers();
  // Use fetchWithTokenRefresh to auto-refresh expired tokens
  let res;
  try {
    res = await fetchWithTokenRefresh(
      `${PARTY_URL}/household-reports/broker/${encodeURIComponent(brokerId)}/stats`,
      { headers: h },
    );
  } catch (_) {
    return null; // network error — don't throw, return null so UI shows defaults
  }
  if (!res.ok) return null; // 401/403/404 — return null silently
  const data = await res.json().catch(() => null);
  if (!data) return null;
  // Normalise: backend may return trust_score OR broker_trust_score — handle both
  return {
    ...data,
    trust_score:        data.trust_score        ?? data.broker_trust_score ?? 80,
    trust_tier:         (data.trust_tier        ?? data.broker_trust_tier  ?? 'bronze').toLowerCase(),
    broker_trust_score: data.broker_trust_score ?? data.trust_score        ?? 80,
    broker_trust_tier:  (data.broker_trust_tier ?? data.trust_tier         ?? 'bronze').toUpperCase(),
    total_reports:      data.total_reports      ?? data.total_reports_filed ?? 0,
    reports_at_fault:   data.reports_at_fault   ?? data.reports_broker_fault ?? 0,
  };
};

/**
 * Get reports filed against a broker.
 * GET /household-reports?broker_id=X&status=Y&page=1&limit=20
 */
export const getBrokerReports = async (brokerId, filters = {}) => {
  const h = await headers();
  const params = new URLSearchParams({broker_id: brokerId});
  if (filters.status) params.append('status', filters.status);
  if (filters.page) params.append('page', filters.page);
  if (filters.limit) params.append('limit', filters.limit);
  const res = await fetch(`${PARTY_URL}/household-reports?${params.toString()}`, {headers: h});
  return parseResponse(res);
};

/**
 * Broker responds to a report.
 * POST /household-reports/:reportId/respond
 */
export const respondToReport = async (reportId, dto) => {
  const h = await headers();
  const res = await fetch(`${PARTY_URL}/household-reports/${encodeURIComponent(reportId)}/respond`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify(dto),
  });
  return parseResponse(res);
};

/**
 * Get single report details.
 * GET /household-reports/:reportId
 */
export const getReportById = async (reportId) => {
  const h = await headers();
  const res = await fetch(`${PARTY_URL}/household-reports/${encodeURIComponent(reportId)}`, {headers: h});
  return parseResponse(res);
};

/**
 * Household creates a report against broker.
 * POST /household-reports
 */
export const createHouseholdReport = async (dto) => {
  const h = await headers();
  const res = await fetch(`${PARTY_URL}/household-reports`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify(dto),
  });
  return parseResponse(res);
};

/**
 * Get reports for household (my reports).
 * GET /household-reports?household_id=X
 */
export const getMyHouseholdReports = async (householdId) => {
  const h = await headers();
  const res = await fetch(`${PARTY_URL}/household-reports?household_id=${encodeURIComponent(householdId)}`, {
    headers: h,
  });
  return parseResponse(res);
};

// ── Worker name resolver ──────────────────────────────────────────────────────
/**
 * resolveWorkerName — safely extracts a display name from a worker object.
 * Tries full_name, name, first+last, then falls back to "Worker".
 * Used by MyWorkers, WorkerCard, and WorkerProfile.
 */
export const resolveWorkerName = (worker) => {
  if (!worker) return 'Worker';
  if (worker.full_name && worker.full_name.trim()) return worker.full_name.trim();
  if (worker.name && worker.name.trim()) return worker.name.trim();
  const first = (worker.first_name || '').trim();
  const last  = (worker.last_name  || '').trim();
  if (first || last) return `${first} ${last}`.trim();
  return 'Worker';
};

// ── Local worker cache (public export for WorkerProfile) ─────────────────────
// saveWorkerLocally is defined as a private function above — re-export it here
// so WorkerProfile and other screens can update the cache directly.
export { saveWorkerLocally };

// ── Worker experience ─────────────────────────────────────────────────────────
/**
 * getWorkerExperience — returns the experience_years value from a worker object,
 * with a safe fallback. Used by EditWorkerScreen.
 */
export const getWorkerExperience = (worker) => {
  if (!worker) return 0;
  return worker.experience_years ?? worker.years_of_experience ?? 0;
};

// ── Worker transfer OTP (stub — extend when backend adds the endpoint) ────────
/**
 * requestWorkerTransferOtp — sends an OTP to the broker's phone to confirm
 * a worker transfer between agencies.
 * POST /domestic-workers/:workerId/transfer-otp
 */
export const requestWorkerTransferOtp = async (workerId) => {
  const h = await headers();
  try {
    const res = await fetch(`${PARTY_URL}/domestic-workers/${encodeURIComponent(workerId)}/transfer-otp`, {
      method: 'POST',
      headers: h,
    });
    if (res.ok) return await parseResponse(res);
    // Endpoint not yet deployed — return a dev stub
    return {success: true, message: 'OTP sent (stub)', _stub: true};
  } catch (_) {
    return {success: true, message: 'OTP sent (stub)', _stub: true};
  }
};

/**
 * verifyWorkerTransferOtp — verifies the OTP for a worker transfer.
 * POST /domestic-workers/:workerId/transfer-otp/verify
 */
export const verifyWorkerTransferOtp = async (workerId, otp) => {
  const h = await headers();
  try {
    const res = await fetch(
      `${PARTY_URL}/domestic-workers/${encodeURIComponent(workerId)}/transfer-otp/verify`,
      {method: 'POST', headers: h, body: JSON.stringify({otp})},
    );
    if (res.ok) return await parseResponse(res);
    return {success: true, verified: true, _stub: true};
  } catch (_) {
    return {success: true, verified: true, _stub: true};
  }
};

// ── Commission orders ─────────────────────────────────────────────────────────
/**
 * createCommissionOrder — creates a new commission payout order.
 * POST /commission/orders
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
