/**
 * JobRequestContext
 * Manages household job requests through the Agency-Brokerage model.
 * Business Rule: Households NEVER access candidates directly.
 * All matching goes through licensed Agents/Brokers.
 */
import React, {createContext, useState, useCallback} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {JOB_URL} from '../../config/api';

export const JobRequestContext = createContext();

export const REQUEST_STATUS = {
  PENDING:              'pending',
  ASSIGNED:             'assigned_to_agency',
  PROPOSAL_SENT:        'proposal_received',
  MATCH_ACCEPTED:       'match_accepted',
  INTERVIEW_SCHEDULED:  'interview_scheduled',
  CONTRACT_PENDING:     'contract_pending',
  ACTIVE:               'active',
  COMPLETED:            'completed',
  CANCELLED:            'cancelled',
};

export const STATUS_META = {
  [REQUEST_STATUS.PENDING]:             {label:'Pending',             color:'#9E9E9E', bg:'#F5F5F5', icon:'clock-outline',             step:1},
  [REQUEST_STATUS.ASSIGNED]:            {label:'Assigned to Agency',  color:'#FF9800', bg:'#FFF3E0', icon:'briefcase-check-outline',   step:2},
  [REQUEST_STATUS.PROPOSAL_SENT]:       {label:'Proposal Received',   color:'#3680E1', bg:'#E3F2FD', icon:'account-check-outline',     step:3},
  [REQUEST_STATUS.MATCH_ACCEPTED]:      {label:'Match Accepted',      color:'#9C27B0', bg:'#F3E5F5', icon:'handshake-outline',         step:4},
  [REQUEST_STATUS.INTERVIEW_SCHEDULED]: {label:'Interview Scheduled', color:'#00897B', bg:'#E0F2F1', icon:'calendar-check-outline',    step:5},
  [REQUEST_STATUS.CONTRACT_PENDING]:    {label:'Contract Pending',    color:'#E91E63', bg:'#FCE4EC', icon:'file-sign',                 step:6},
  [REQUEST_STATUS.ACTIVE]:              {label:'Active',              color:'#4CAF50', bg:'#E8F5E9', icon:'check-circle-outline',      step:7},
  [REQUEST_STATUS.COMPLETED]:           {label:'Completed',           color:'#607D8B', bg:'#ECEFF1', icon:'flag-checkered',            step:8},
  [REQUEST_STATUS.CANCELLED]:           {label:'Cancelled',           color:'#F44336', bg:'#FFEBEE', icon:'close-circle-outline',      step:0},
};

export const JOB_TYPES = [
  {id: 1, name: 'Housemaid', icon: 'broom'},
  {id: 2, name: 'Nanny', icon: 'baby-face-outline'},
  {id: 3, name: 'Cook', icon: 'chef-hat'},
  {id: 4, name: 'Elderly Care', icon: 'human-cane'},
  {id: 5, name: 'Driver', icon: 'car-outline'},
  {id: 6, name: 'Gardener', icon: 'flower-outline'},
  {id: 7, name: 'Security Guard', icon: 'shield-account-outline'},
  {id: 8, name: 'Cleaner', icon: 'spray-bottle'},
];

export const ARRANGEMENT_TYPES = [
  {id:1, name:'Live-in'},
  {id:2, name:'Live-out (Daily)'},
  {id:3, name:'Part-time'},
  {id:4, name:'Full-time'},
];

export const EXPERIENCE_LEVELS = [
  {id:1, name:'No experience required'},
  {id:2, name:'1 year experience'},
  {id:3, name:'2-3 years experience'},
  {id:4, name:'5+ years experience'},
];

export const LANGUAGE_OPTIONS = [
  {id:1, name:'Amharic'},
  {id:2, name:'English'},
  {id:3, name:'Oromiffa'},
  {id:4, name:'Tigrinya'},
  {id:5, name:'Somali'},
];

export const ADDIS_SUBCITIES = [
  'Addis Ketema', 'Akaky Kaliti', 'Arada', 'Bole', 'Gullele',
  'Kirkos', 'Kolfe Keranio', 'Lideta', 'Nifas Silk-Lafto', 'Yeka',
];

export const ETHIOPIA_REGIONS = [
  'Addis Ababa',
  'Amhara',
  'Oromia',
  'Tigray',
  'Sidama',
  'SNNPR',
  'Somali',
  'Afar',
  'Benishangul-Gumuz',
  'Gambela',
  'Harari',
  'Dire Dawa',
];

export const WORKING_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const CACHE_KEY = 'household_requests_cache';

const normalizeList = data => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.data?.data)) return data.data.data;
  if (Array.isArray(data?.data?.requests)) return data.data.requests;
  if (Array.isArray(data?.requests)) return data.requests;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.results)) return data.results;
  return [];
};

export const JobRequestProvider = ({children}) => {
  // household requests: { [householdId]: JobRequest[] }
  const [householdRequests, setHouseholdRequests] = useState({});
  // available requests for agents: JobRequest[]
  const [availableRequests, setAvailableRequests] = useState([]);

  // ── Household: Post new job request ─────────────────────────────────────
  const postJobRequest = useCallback(async (householdId, requestData) => {
    const request = {
      id:            generateRequestId(),
      household_id:  householdId,
      ...requestData,
      status:        REQUEST_STATUS.PENDING,
      created_at:    new Date().toISOString(),
      updated_at:    new Date().toISOString(),
      agency_id:     null,
      agency_name:   null,
      proposal:      null,   // anonymized worker profile from agent — NO direct contact
    };

  const getToken = useCallback(async () => {
    const raw =
      tokenRef.current || (await AsyncStorage.getItem('userToken')) || '';
    return String(raw)
      .replace(/^Bearer\s+/i, '')
      .trim();
  }, []);

  const authFetch = useCallback(
    async (path, options = {}, retried = false) => {
      try {
        const token = await getToken();
        const headers = {
          Accept: 'application/json',
          ...(options.body && !(options.body instanceof FormData)
            ? {'Content-Type': 'application/json'}
            : {}),
          ...(token ? {Authorization: `Bearer ${token}`} : {}),
          ...(options.headers || {}),
        };
        const res = await fetch(`${PARTY_BASE}${path}`, {...options, headers});
        const data = await res.json().catch(() => ({}));

        const msg = String(
          data?.message || data?.msg || data?.error || '',
        ).toLowerCase();
        const authFailed =
          res.status === 401 ||
          msg.includes('invalid or expired token') ||
          msg.includes('jwt expired') ||
          msg.includes('unauthorized');

        if (authFailed && !retried && typeof refreshAccessToken === 'function') {
          const refreshed = await refreshAccessToken();
          if (refreshed?.success) {
            return authFetch(path, options, true);
          }
          return {
            ok: false,
            status: 401,
            data: {
              ...data,
              message:
                refreshed?.message ||
                data?.message ||
                'Invalid or expired token. Please log out and log in again.',
            },
          };
        }

        return {ok: res.ok, status: res.status, data};
      } catch (e) {
        return {
          ok: false,
          status: 0,
          data: {
            message:
              e?.message === 'Network request failed'
                ? 'No internet on device/emulator. Check emulator network (Cold Boot / network speed full), then retry.'
                : e?.message || 'Network error. Request was not sent.',
          },
        };
      }
    },
    [getToken, refreshAccessToken],
  );

  const cacheMine = useCallback(async (list, householdId) => {
    const normalized = normalizeRequestList(list);
    setMyRequests(normalized);
    if (householdId) {
      setHouseholdRequests(prev => ({...prev, [householdId]: normalized}));
      await AsyncStorage.setItem(
        `job_requests_${householdId}`,
        JSON.stringify(normalized),
      ).catch(() => {});
    }
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(normalized)).catch(
      () => {},
    );
  }, []);

  const upsertLocal = useCallback((householdId, request) => {
    const normalized = normalizeHouseholdRequest(request);
    const id = requestIdOf(normalized);
    setMyRequests(prev => {
      const next = [normalized, ...prev.filter(r => requestIdOf(r) !== id)];
      AsyncStorage.setItem(CACHE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });

    // Also add to available pool for agents
    setAvailableRequests(prev => {
      const updated = [request, ...prev];
      AsyncStorage.setItem('available_job_requests', JSON.stringify(updated)).catch(()=>{});
      return updated;
    });

    return request;
  }, []);

  /** POST /household-requests — must succeed on Party API for brokers to see it */
  const postJobRequest = useCallback(
    async (householdId, requestData) => {
      setIsLoading(true);
      try {
        const payload = {
          job_type: requestData.job_type,
          arrangement: requestData.arrangement,
          working_days: requestData.working_days,
          offered_salary: Number(requestData.offered_salary),
          currency: requestData.currency || 'ETB',
          location_summary:
            requestData.location_summary ||
            [requestData.region, requestData.subcity, requestData.woreda]
              .filter(Boolean)
              .join(' · '),
          ...(requestData.languages ? {languages: requestData.languages} : {}),
          ...(requestData.experience_level
            ? {experience_level: requestData.experience_level}
            : {}),
          ...(requestData.notes ? {notes: requestData.notes} : {}),
          ...(requestData.region ? {region: requestData.region} : {}),
          ...(requestData.subcity ? {subcity: requestData.subcity} : {}),
          ...(requestData.woreda ? {woreda: requestData.woreda} : {}),
          // Party CreateHouseholdRequestDto optional multi-need fields
          ...(Array.isArray(requestData.roles) && requestData.roles.length
            ? {roles: requestData.roles}
            : {}),
          ...(Array.isArray(requestData.job_types) && requestData.job_types.length
            ? {job_types: requestData.job_types}
            : {}),
        };
        if (
          !payload.job_type ||
          !payload.arrangement ||
          !Array.isArray(payload.working_days) ||
          !payload.working_days.length ||
          !Number.isFinite(payload.offered_salary)
        ) {
          return {
            success: false,
            message:
              'Missing required fields: job_type, arrangement, working_days, offered_salary.',
            status: 400,
          };
        }
        const {ok, data, status} = await authFetch('/household-requests', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        // Party returns 201 Created for successful submit
        if (ok || status === 201) {
          const request = normalizeHouseholdRequest(data?.data || data);
          upsertLocal(householdId, request);
          return {success: true, data: request, status: status || 201};
        }
        const message =
          (typeof data?.message === 'string' && data.message) ||
          data?.error ||
          (Array.isArray(data?.message) ? data.message.join(', ') : null) ||
          (status === 401
            ? 'Invalid or expired token. Log out and log in again, then submit.'
            : status === 400 || status === 500
              ? 'Invalid request body. Need job_type, arrangement, working_days, offered_salary.'
              : 'Could not create request on server.');
        // Do NOT invent a local "success" — brokers only see Party API records
        return {success: false, message, status, data};
      } catch (e) {
        return {
          success: false,
          message: e?.message || 'Network error. Request was not sent to brokers.',
        };
      } finally {
        setIsLoading(false);
      }
    },
    [authFetch, upsertLocal],
  );

  const submitJobRequest = useCallback(
    async (householdId, requestData) => {
      const result = await postJobRequest(householdId, requestData);
      if (result?.success) return result.data;
      const err = new Error(result?.message || 'Submit failed');
      err.result = result;
      throw err;
    },
    [postJobRequest],
  );

  /** GET /household-requests/mine */
  const fetchHouseholdRequests = useCallback(
    async householdId => {
      setIsLoading(true);
      try {
        const {ok, data, status} = await authFetch('/household-requests/mine');
        if (ok) {
          const list = normalizeRequestList(normalizeList(data));
          await cacheMine(list, householdId);
          return list;
        }
        // Do not keep showing fake local-only requests when API is reachable but denied
        if (status === 401 || status === 403) {
          await cacheMine([], householdId);
          return [];
        }
        // Offline: prefer cache but drop _local items (never reached brokers)
        const raw =
          (householdId &&
            (await AsyncStorage.getItem(`job_requests_${householdId}`))) ||
          (await AsyncStorage.getItem(CACHE_KEY));
        if (raw) {
          const parsed = normalizeRequestList(JSON.parse(raw)).filter(
            r => !r._local,
          );
          await cacheMine(parsed, householdId);
          return parsed;
        }
        return [];
      } catch {
        return myRequests.filter(r => !r._local);
      } finally {
        setIsLoading(false);
      }
    },
    [authFetch, cacheMine, myRequests],
  );

  const loadRequests = fetchHouseholdRequests;

  /** GET /household-requests/:requestId */
  const fetchRequestById = useCallback(
    async requestId => {
      const {ok, data} = await authFetch(
        `/household-requests/${encodeURIComponent(requestId)}`,
      );
      if (ok) {
        const request = data?.data || data;
        upsertLocal(request.household_id, request);
        return request;
      }
      return null;
    },
    [authFetch, upsertLocal],
  );

  /** POST /household-requests/:id/accept-proposal */
  const acceptProposal = useCallback(
    async (requestId, householdId) => {
      const {ok, data} = await authFetch(
        `/household-requests/${encodeURIComponent(requestId)}/accept-proposal`,
        {method: 'POST', body: JSON.stringify({})},
      );
      if (ok) {
        const request = data?.data || data;
        if (request?.id || request?._id) {
          upsertLocal(householdId, request);
          return {success: true, data: request};
        }
        await fetchHouseholdRequests(householdId);
        return {success: true, data};
      }
      // Optimistic local update if API unavailable
      const patch = req =>
        requestIdOf(req) === requestId
          ? {
              ...req,
              status: REQUEST_STATUS.MATCH_ACCEPTED,
              updated_at: new Date().toISOString(),
            }
          : req;
      setMyRequests(prev => prev.map(patch));
      if (householdId) {
        setHouseholdRequests(prev => ({
          ...prev,
          [householdId]: (prev[householdId] || []).map(patch),
        }));
      }
      return {success: false, message: data?.message || 'Accept failed', local: true};
    },
    [authFetch, fetchHouseholdRequests, upsertLocal],
  );

  /** POST /household-requests/:id/reject-proposal */
  const rejectProposal = useCallback(
    async (requestId, householdId) => {
      const {ok, data} = await authFetch(
        `/household-requests/${encodeURIComponent(requestId)}/reject-proposal`,
        {method: 'POST', body: JSON.stringify({})},
      );
      if (ok) {
        const request = data?.data || data;
        if (request?.id || request?._id) upsertLocal(householdId, request);
        else await fetchHouseholdRequests(householdId);
        return {success: true, data};
      }
      const patch = req =>
        requestIdOf(req) === requestId
          ? {
              ...req,
              status: REQUEST_STATUS.ASSIGNED,
              proposal: null,
              updated_at: new Date().toISOString(),
            }
          : req;
      setMyRequests(prev => prev.map(patch));
      if (householdId) {
        setHouseholdRequests(prev => ({
          ...prev,
          [householdId]: (prev[householdId] || []).map(patch),
        }));
      }
      return {success: false, message: data?.message || 'Reject failed', local: true};
    },
    [authFetch, fetchHouseholdRequests, upsertLocal],
  );

  /** POST /household-requests/:id/schedule-interview */
  const scheduleInterview = useCallback(
    async (requestId, householdId, interview) => {
      const payload = {
        scheduled_at: interview?.scheduled_at || new Date().toISOString(),
        location: interview?.location || 'Coordinated by your broker',
        note:
          interview?.note ||
          'Interview requested after proposal acceptance',
      };
      const {ok, data} = await authFetch(
        `/household-requests/${encodeURIComponent(requestId)}/schedule-interview`,
        {method: 'POST', body: JSON.stringify(payload)},
      );
      if (ok) {
        const request = data?.data || data;
        if (request?.id || request?._id) upsertLocal(householdId, request);
        else await fetchHouseholdRequests(householdId);
        return {success: true, data: request || data};
      }
      const patch = req =>
        requestIdOf(req) === requestId
          ? {
              ...req,
              status: REQUEST_STATUS.INTERVIEW_SCHEDULED,
              interview: payload,
              updated_at: new Date().toISOString(),
            }
          : req;
      setMyRequests(prev => prev.map(patch));
      if (householdId) {
        setHouseholdRequests(prev => ({
          ...prev,
          [householdId]: (prev[householdId] || []).map(patch),
        }));
      }
      return {success: false, message: data?.message, local: true};
    },
    [authFetch, fetchHouseholdRequests, upsertLocal],
  );

  /**
   * Broker: GET /household-requests/available
   * Optional status filter: pending | claimed | mine
   * Only the unfiltered / pending feed updates `availableRequests` state.
   */
  const fetchAvailableRequests = useCallback(async (statusFilter) => {
    const qs =
      statusFilter != null && statusFilter !== ''
        ? `?status=${encodeURIComponent(statusFilter)}`
        : '';
    const {ok, data, status} = await authFetch(
      `/household-requests/available${qs}`,
    );
    if (ok) {
      const list = normalizeRequestList(normalizeList(data));
      if (!statusFilter || statusFilter === 'pending') {
        setAvailableRequests(list);
      }
      return {ok: true, list, status};
    }
    if (!statusFilter || statusFilter === 'pending') {
      setAvailableRequests([]);
    }
    return {
      ok: false,
      list: [],
      status,
      message:
        status === 401
          ? 'Session expired or JWT rejected by Party. Log out and log in again as broker (or agency).'
          : status === 403
            ? 'This account cannot access /available. Login role must be broker or agency.'
            : data?.message || 'Could not load available requests.',
    };
  }, [authFetch]);

  /**
   * GET /household-requests/auth-check
   * Debug: role, app_role, party_id, can_access_available, pending_count
   */
  const fetchHouseholdAuthCheck = useCallback(async () => {
    const {ok, data, status} = await authFetch(
      '/household-requests/auth-check',
    );
    if (ok) {
      const payload = data?.data || data || {};
      return {ok: true, status, ...payload};
    }
    return {
      ok: false,
      status,
      message:
        status === 401
          ? 'Party rejected token (401). Re-login after Account deploy; JWT_SECRET must match.'
          : data?.message || 'auth-check failed',
    };
  }, [authFetch]);

  /** Broker: GET /household-requests/claimed */
  const fetchClaimedRequests = useCallback(async () => {
    const tryPath = async path => {
      const {ok, data} = await authFetch(path);
      if (!ok) return null;
      return normalizeRequestList(normalizeList(data));
    };
    const primary = await tryPath('/household-requests/claimed');
    if (primary) {
      setClaimedRequests(primary);
      return primary;
    }
    const viaFilter =
      (await tryPath('/household-requests/available?status=claimed')) ||
      (await tryPath('/household-requests/available?status=mine'));
    if (viaFilter) {
      setClaimedRequests(viaFilter);
      return viaFilter;
    }
    return [];
  }, [authFetch]);

  /** Broker: load open + claimed + auth-check diagnostics */
  const loadBrokerRequests = useCallback(async () => {
    setIsLoading(true);
    try {
      const h = await buildHeaders();
      const res = await fetch(
        `${JOB_URL}/worker-requests/${encodeURIComponent(requestId)}/assign`,
        {
          method: 'PATCH',
          headers: h,
          body: JSON.stringify({broker_party_id: agentId, worker_party_id: 'pending'}),
        },
      );
      const data = await res.json().catch(() => null);
      if (res.ok) serverData = data;
    } catch (_) {}

    const updated = {
      status: REQUEST_STATUS.ASSIGNED,
      agency_id: agentId,
      agency_name: agencyName,
      updated_at: new Date().toISOString(),
    };
    const updateFn = (req) =>
      (req.id === requestId || req._id === requestId)
        ? {...req, ...updated}
        : req;

    setAvailableRequests(prev => prev.map(updateFn));
    setHouseholdRequests(prev => {
      const next = {};
      Object.keys(prev).forEach(hhId => {
        next[hhId] = prev[hhId].map(updateFn);
        AsyncStorage.setItem(`job_requests_${hhId}`, JSON.stringify(next[hhId])).catch(() => {});
      });
      return next;
    });

    return {success: true, data: serverData || {id: requestId, ...updated}};
  }, []);

  // ── Agent: Send anonymized proposal to household ─────────────────────────
  const sendProposal = useCallback(async (requestId, proposal) => {
    const safeProposal = {
      reference_code:         proposal.reference_code,
      job_type:               proposal.job_type,
      experience_summary:     proposal.experience_summary,
      trust_score:            proposal.trust_score,
      trust_tier:             proposal.trust_tier,
      id_verified:            proposal.id_verified,
      health_verified:        proposal.health_verified,
      tb_tested:              proposal.tb_tested,
      languages:              proposal.languages,
      employer_rating:        proposal.employer_rating,
      proposed_salary:        proposal.proposed_salary,
      proposed_salary_amount: proposal.proposed_salary_amount,
      proposed_start_date:    proposal.proposed_start_date,
      agent_note:             proposal.agent_note,
      sent_at:                new Date().toISOString(),
    };

    // Best-effort server persist
    try {
      const h = await buildHeaders();
      await fetch(`${JOB_URL}/household-assignments`, {
        method: 'POST',
        headers: h,
        body: JSON.stringify({
          worker_party_id:    proposal.candidate_party_id || proposal.worker_party_id,
          household_party_id: proposal.household_party_id,
          broker_party_id:    proposal.broker_party_id,
          services:           proposal.services || [],
          salary:             proposal.proposed_salary_amount,
          start_date:         new Date().toISOString(),
        }),
      });
    } catch (_) {}

    const updateFn = (req) =>
      (req.id === requestId || req._id === requestId)
        ? {...req, status: REQUEST_STATUS.PROPOSAL_SENT,
            proposal: safeProposal, updated_at: new Date().toISOString()}
        : req;

    setAvailableRequests(prev => prev.map(updateFn));
    setHouseholdRequests(prev => {
      const next = {};
      Object.keys(prev).forEach(hhId => {
        next[hhId] = prev[hhId].map(updateFn);
        AsyncStorage.setItem(`job_requests_${hhId}`, JSON.stringify(next[hhId])).catch(() => {});
      });
      return next;
    });

    return {success: true, data: safeProposal};
  }, []);

  // --------------------- Server-backed API wrappers ---------------------
  // All server calls use the job-service (JOB_URL = http://192.168.0.111:1203)
  // See BrokerApiService.js for full API documentation

  const buildHeaders = async () => {
    const token = await AsyncStorage.getItem('userToken');
    return {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(token ? {Authorization: `Bearer ${token}`} : {}),
    };
  };

  /**
   * Household: submit a worker request to the job-service
   * POST /worker-requests
   */
  const submitJobRequestServer = useCallback(async (householdId, payload) => {
    try {
      const h = await buildHeaders();
      const body = JSON.stringify({
        household_party_id: householdId,
        location: payload.location_summary || `${payload.subcity || ''}, Addis Ababa`,
        required_services: payload.required_services ||
          (payload.job_type ? [payload.job_type.toLowerCase().replace(/\s+\/\s+.+/, '').trim()] : []),
        employment_type: payload.employment_type || payload.arrangement?.toLowerCase().replace(/\s+/g, '-') || 'full-time',
        salary_budget: payload.offered_salary || payload.salary_budget,
        salary_currency: 'ETB',
        preferred_language: payload.languages?.[0] || undefined,
        schedule: payload.working_days?.join(', ') || undefined,
        preferred_gender: payload.preferred_gender || undefined,
      });
      const res = await fetch(`${JOB_URL}/worker-requests`, {method: 'POST', headers: h, body});
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return {success: false, message: data?.message || 'Server error'};
      return {success: true, data};
    } catch (e) {
      return {success: false, message: 'Network error'};
    }
  }, []);

  /**
   * Household: fetch their own requests
   * GET /worker-requests/my-requests  (JWT sub used server-side)
   */
  const fetchHouseholdRequestsServer = useCallback(async (_householdId) => {
    try {
      const h = await buildHeaders();
      const res = await fetch(`${JOB_URL}/worker-requests/my-requests`, {headers: h});
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return {success: false, message: data?.message || 'Server error'};
      const requests = Array.isArray(data) ? data : data?.requests || data?.data || [];
      return {success: true, data: requests};
    } catch {
      return {success: false, message: 'Network error'};
    }
  }, []);

  /**
   * Broker: fetch all open worker requests (feed)
   * GET /worker-requests?location=...&service=...&employment_type=...
   */
  const fetchBrokerRequestsServer = useCallback(async (filters = {}) => {
    try {
      const h = await buildHeaders();
      const params = new URLSearchParams();
      if (filters.location) params.append('location', filters.location);
      if (filters.service) params.append('service', filters.service);
      if (filters.employment_type) params.append('employment_type', filters.employment_type);
      const query = params.toString() ? `?${params.toString()}` : '';
      const res = await fetch(`${JOB_URL}/worker-requests${query}`, {headers: h});
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return {success: false, message: data?.message || 'Server error'};
      const requests = Array.isArray(data) ? data : data?.requests || data?.data || [];
      return {success: true, data: requests};
    } catch {
      return {success: false, message: 'Network error'};
    }
  }, []);

  /**
   * Broker: assign a worker to a request
   * PATCH /worker-requests/:id/assign
   * Changes request status: open → assigned
   */
  const claimRequestServer = useCallback(async (requestId, brokerId, _brokerName) => {
    try {
      const h = await buildHeaders();
      // "Claim" on the job-service means assigning — but we don't have a worker yet
      // so we just mark with broker_party_id; actual worker assignment happens in AssignWorker
      const body = JSON.stringify({
        broker_party_id: brokerId,
        worker_party_id: 'pending', // placeholder — real assignment done separately
      });
      const res = await fetch(`${JOB_URL}/worker-requests/${encodeURIComponent(requestId)}/assign`, {
        method: 'PATCH', headers: h, body,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return {success: false, message: data?.message || 'Server error'};
      return {success: true, data};
    } catch {
      return {success: false, message: 'Network error'};
    }
  }, []);

  /**
   * Broker: create a household assignment (formal placement record)
   * POST /household-assignments
   * Called after assigning worker to request — creates the traceable assignment
   */
  const sendProposalServer = useCallback(async (requestId, proposal) => {
    try {
      const h = await buildHeaders();
      // Create a formal household assignment record in the job-service
      const body = JSON.stringify({
        worker_party_id:       proposal.worker_party_id,
        household_party_id:    proposal.household_party_id,
        household_company_id:  proposal.household_company_id || proposal.household_party_id,
        broker_party_id:       proposal.broker_party_id,
        broker_company_id:     proposal.broker_company_id || proposal.broker_party_id,
        services:              proposal.services || [],
        employment_type:       proposal.employment_type || 'full-time',
        salary:                proposal.salary,
        salary_currency:       'ETB',
        schedule:              proposal.schedule,
        start_date:            proposal.start_date || new Date().toISOString(),
        broker_commission_amount: proposal.broker_commission_amount,
        accommodation_provided: proposal.accommodation_provided || false,
        meals_provided:         proposal.meals_provided || false,
        // also store the request reference
        worker_request_id:     requestId,
      });
      const res = await fetch(`${JOB_URL}/household-assignments`, {method: 'POST', headers: h, body});
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return {success: false, message: data?.message || 'Server error'};
      return {success: true, data};
    } catch {
      return {success: false, message: 'Network error'};
    }
  }, []);

  // ── Load from storage ────────────────────────────────────────────────────
  const loadRequests = useCallback(async (householdId) => {
    try {
      const raw = await AsyncStorage.getItem(`job_requests_${householdId}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        setHouseholdRequests(prev => ({...prev, [householdId]: parsed}));
      }
      const avail = await AsyncStorage.getItem('available_job_requests');
      if (avail) setAvailableRequests(JSON.parse(avail));
    } catch (_) {}
  }, []);

  const getHouseholdRequests = useCallback(
    (householdId) => householdRequests[householdId] || [],
    [householdRequests],
  );

  /**
   * Household: fetch requests from server then merge into local state
   * Screens should call this; falls back to local AsyncStorage on error.
   */
  const fetchHouseholdRequests = useCallback(async (householdId) => {
    // First load from local storage
    try {
      const raw = await AsyncStorage.getItem(`job_requests_${householdId}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        setHouseholdRequests(prev => ({...prev, [householdId]: parsed}));
      }
    } catch (_) {}
    // Then try server
    const result = await fetchHouseholdRequestsServer(householdId);
    if (result.success && result.data?.length > 0) {
      // Normalize server fields to match local shape
      const normalized = result.data.map(r => ({
        id: r._id || r.id,
        household_id: r.household_party_id || householdId,
        job_type: (r.required_services?.[0]) || r.job_type || 'Worker Request',
        arrangement: r.employment_type || r.arrangement || '—',
        offered_salary: r.salary_budget || r.offered_salary,
        salary_range: r.salary_budget ? `${r.salary_budget} ${r.salary_currency || 'ETB'}` : r.salary_range || '—',
        status: r.status === 'open' ? REQUEST_STATUS.PENDING :
                r.status === 'assigned' ? REQUEST_STATUS.ASSIGNED :
                r.status === 'closed' ? REQUEST_STATUS.COMPLETED : r.status || REQUEST_STATUS.PENDING,
        location_summary: r.location || r.location_summary,
        subcity: r.subcity,
        region: r.region || 'Addis Ababa',
        created_at: r.created_at || r.createdAt || new Date().toISOString(),
        updated_at: r.updated_at || r.updatedAt || new Date().toISOString(),
        required_services: r.required_services || [],
        agency_id: r.broker_party_id || r.agency_id || null,
        agency_name: r.agency_name || null,
        proposal: r.proposal || null,
      }));
      setHouseholdRequests(prev => {
        // Merge: server data takes priority, keep local-only entries that aren't on server
        const serverIds = new Set(normalized.map(r => r.id));
        const localOnly = (prev[householdId] || []).filter(r => !serverIds.has(r.id));
        const merged = [...normalized, ...localOnly];
        AsyncStorage.setItem(`job_requests_${householdId}`, JSON.stringify(merged)).catch(()=>{});
        return {...prev, [householdId]: merged};
      });
    }
  }, [fetchHouseholdRequestsServer]);

  /**
   * Broker: fetch open requests from server then set into availableRequests
   * BrokerRequestFeed calls this instead of loadRequests
   */
  const fetchBrokerRequests = useCallback(async (filters = {}) => {
    const result = await fetchBrokerRequestsServer(filters);
    if (result.success && result.data?.length > 0) {
      const normalized = result.data.map(r => ({
        id: r._id || r.id,
        household_id: r.household_party_id,
        household_name: r.household_name || null,
        job_type: (r.required_services?.[0]) || 'Worker Request',
        arrangement: r.employment_type || '—',
        salary_range: r.salary_budget ? `${r.salary_budget} ${r.salary_currency || 'ETB'}` : '—',
        region: r.location || 'Addis Ababa',
        experience_level: r.experience_level || '—',
        status: r.status === 'open' ? REQUEST_STATUS.PENDING :
                r.status === 'assigned' ? REQUEST_STATUS.ASSIGNED :
                r.status === 'closed' ? REQUEST_STATUS.COMPLETED : r.status || REQUEST_STATUS.PENDING,
        required_services: r.required_services || [],
        employment_type: r.employment_type,
        salary_budget: r.salary_budget,
        salary_currency: r.salary_currency,
        preferred_gender: r.preferred_gender,
        preferred_language: r.preferred_language,
        schedule: r.schedule,
        accommodation_provided: r.accommodation_provided,
        meals_provided: r.meals_provided,
        agency_id: r.broker_party_id || r.agency_id || null,
        agency_name: r.agency_name || null,
        created_at: r.created_at || r.createdAt || new Date().toISOString(),
        updated_at: r.updated_at || r.updatedAt || new Date().toISOString(),
      }));
      setAvailableRequests(normalized);
      AsyncStorage.setItem('available_job_requests', JSON.stringify(normalized)).catch(()=>{});
    } else {
      // Fall back to local storage
      try {
        const avail = await AsyncStorage.getItem('available_job_requests');
        if (avail) setAvailableRequests(JSON.parse(avail));
      } catch (_) {}
    }
    return result;
  }, [fetchBrokerRequestsServer]);

  /**
   * submitJobRequest — called by PostJobRequest screen
   * Tries server first, falls back to local-only on error
   */
  const submitJobRequest = useCallback(async (householdId, payload) => {
    const result = await submitJobRequestServer(householdId, payload);
    if (result.success) {
      // Store server response locally too
      const request = {
        id: result.data?._id || result.data?.id || generateRequestId(),
        household_id: householdId,
        ...payload,
        status: REQUEST_STATUS.PENDING,
        created_at: result.data?.created_at || result.data?.createdAt || new Date().toISOString(),
        updated_at: new Date().toISOString(),
        agency_id: null,
        agency_name: null,
        proposal: null,
      };
      setHouseholdRequests(prev => {
        const existing = prev[householdId] || [];
        const updated = [request, ...existing];
        AsyncStorage.setItem(`job_requests_${householdId}`, JSON.stringify(updated)).catch(()=>{});
        return {...prev, [householdId]: updated};
      });
      return request;
    }
    // Server failed — fall back to local-only
    return postJobRequest(householdId, payload);
  }, [submitJobRequestServer, postJobRequest]);

  const getRequestById = useCallback((householdId, requestId) => {
    return (householdRequests[householdId] || []).find(r => r.id === requestId) || null;
  }, [householdRequests]);

  return (
    <JobRequestContext.Provider
      value={{
        postJobRequest,
        submitJobRequest,
        claimRequest,
        sendProposal,
        submitJobRequestServer,
        fetchHouseholdRequestsServer,
        fetchBrokerRequestsServer,
        claimRequestServer,
        sendProposalServer,
        fetchHouseholdRequests,
        fetchBrokerRequests,
        loadBrokerRequests: fetchBrokerRequests,
        acceptProposal,
        rejectProposal,
        scheduleInterview,
        updateRequestStatus,
        getBrokerRequests,
        getRequestById,
        loadRequests,
        getHouseholdRequests,
        availableRequests,
        claimedRequests: availableRequests.filter(
          r => r.status !== REQUEST_STATUS.PENDING,
        ),
        REQUEST_STATUS,
        STATUS_META,
        JOB_TYPES,
        ARRANGEMENT_TYPES,
        EXPERIENCE_LEVELS,
        LANGUAGE_OPTIONS,
        ADDIS_SUBCITIES,
        ETHIOPIA_REGIONS,
        WORKING_DAYS,
      }}>
      {children}
    </JobRequestContext.Provider>
  );
};
