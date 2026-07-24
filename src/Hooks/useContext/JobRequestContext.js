/**
 * JobRequestContext — Household broker-mediated job requests
 * Live API: https://party.besewonline.com/household-requests/*
 * Households NEVER browse candidates / receive worker PII.
 */
import React, {createContext, useState, useCallback, useContext} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {AuthContext} from './AuthContext';
import {
  normalizeHouseholdRequest,
  normalizeRequestList,
  requestIdOf,
} from '../../utils/householdRequestHelpers';

export const JobRequestContext = createContext();

const PARTY_BASE = 'https://party.besewonline.com';

export const REQUEST_STATUS = {
  PENDING: 'pending',
  ASSIGNED: 'assigned_to_agency',
  PROPOSAL_SENT: 'proposal_received',
  MATCH_ACCEPTED: 'match_accepted',
  INTERVIEW_SCHEDULED: 'interview_scheduled',
  CONTRACT_PENDING: 'contract_pending',
  ACTIVE: 'active',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
};

export const STATUS_META = {
  [REQUEST_STATUS.PENDING]: {
    label: 'Pending', color: '#9E9E9E', bg: '#F5F5F5', icon: 'clock-outline', step: 1,
  },
  [REQUEST_STATUS.ASSIGNED]: {
    label: 'With Agency', color: '#FF9800', bg: '#FFF3E0', icon: 'briefcase-check-outline', step: 2,
  },
  [REQUEST_STATUS.PROPOSAL_SENT]: {
    label: 'Proposal Received', color: '#3680E1', bg: '#E3F2FD', icon: 'account-check-outline', step: 3,
  },
  [REQUEST_STATUS.MATCH_ACCEPTED]: {
    label: 'Match Accepted', color: '#9C27B0', bg: '#F3E5F5', icon: 'handshake-outline', step: 4,
  },
  [REQUEST_STATUS.INTERVIEW_SCHEDULED]: {
    label: 'Interview Scheduled', color: '#00897B', bg: '#E0F2F1', icon: 'calendar-clock', step: 5,
  },
  [REQUEST_STATUS.CONTRACT_PENDING]: {
    label: 'Contract Pending', color: '#E91E63', bg: '#FCE4EC', icon: 'file-document-outline', step: 6,
  },
  [REQUEST_STATUS.ACTIVE]: {
    label: 'Contract Active', color: '#4CAF50', bg: '#E8F5E9', icon: 'check-circle-outline', step: 7,
  },
  [REQUEST_STATUS.COMPLETED]: {
    label: 'Completed', color: '#607D8B', bg: '#ECEFF1', icon: 'flag-checkered', step: 8,
  },
  [REQUEST_STATUS.CANCELLED]: {
    label: 'Cancelled', color: '#F44336', bg: '#FFEBEE', icon: 'close-circle-outline', step: 0,
  },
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
  {id: 1, name: 'Live-in', desc: 'Worker resides at your home'},
  {id: 2, name: 'Live-out (Daily)', desc: 'Commutes daily'},
  {id: 3, name: 'Part-time', desc: 'Fewer than 5 days / week'},
  {id: 4, name: 'Full-time', desc: 'Full working week, live-out'},
];

export const WORKING_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const EXPERIENCE_LEVELS = [
  {id: 1, name: 'No experience required'},
  {id: 2, name: '1 year experience'},
  {id: 3, name: '2-3 years experience'},
  {id: 4, name: '5+ years experience'},
];

export const LANGUAGE_OPTIONS = [
  {id: 1, name: 'Amharic'},
  {id: 2, name: 'English'},
  {id: 3, name: 'Oromiffa'},
  {id: 4, name: 'Tigrinya'},
  {id: 5, name: 'Somali'},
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

const CACHE_KEY = 'household_requests_cache';

const normalizeList = data => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.requests)) return data.requests;
  if (Array.isArray(data?.items)) return data.items;
  return [];
};

export const JobRequestProvider = ({children}) => {
  const {userToken, refreshAccessToken} = useContext(AuthContext);
  const [householdRequests, setHouseholdRequests] = useState({});
  const [availableRequests, setAvailableRequests] = useState([]);
  const [claimedRequests, setClaimedRequests] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const tokenRef = React.useRef(userToken);
  React.useEffect(() => {
    tokenRef.current = userToken;
  }, [userToken]);

  const getToken = useCallback(async () => {
    const raw =
      tokenRef.current || (await AsyncStorage.getItem('userToken')) || '';
    return String(raw)
      .replace(/^Bearer\s+/i, '')
      .trim();
  }, []);

  const authFetch = useCallback(
    async (path, options = {}, retried = false) => {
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
    if (householdId) {
      setHouseholdRequests(prev => {
        const list = prev[householdId] || [];
        const updated = [
          normalized,
          ...list.filter(r => requestIdOf(r) !== id),
        ];
        AsyncStorage.setItem(
          `job_requests_${householdId}`,
          JSON.stringify(updated),
        ).catch(() => {});
        return {...prev, [householdId]: updated};
      });
    }
    // Keep broker lists in sync when claim/proposal responses arrive
    setAvailableRequests(prev => {
      const next = [normalized, ...prev.filter(r => requestIdOf(r) !== id)];
      return next;
    });
    setClaimedRequests(prev => {
      const next = [normalized, ...prev.filter(r => requestIdOf(r) !== id)];
      return next;
    });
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
        if (ok) {
          const request = normalizeHouseholdRequest(data?.data || data);
          upsertLocal(householdId, request);
          return {success: true, data: request};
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
      const [availRes, claimedList, authCheck] = await Promise.all([
        fetchAvailableRequests(),
        fetchClaimedRequests(),
        fetchHouseholdAuthCheck(),
      ]);
      const openList = availRes?.list || [];
      if (__DEV__) {
        console.log('[broker] available', openList.length, availRes);
        console.log('[broker] claimed', claimedList?.length ?? 0);
        console.log('[broker] auth-check', authCheck);
      }
      return {
        available: openList,
        claimed: claimedList,
        authCheck,
        availableMeta: availRes,
      };
    } finally {
      setIsLoading(false);
    }
  }, [fetchAvailableRequests, fetchClaimedRequests, fetchHouseholdAuthCheck]);

  /** Broker: POST /household-requests/:id/claim */
  const claimRequest = useCallback(
    async (requestId, agentId, agencyName) => {
      const {ok, data} = await authFetch(
        `/household-requests/${encodeURIComponent(requestId)}/claim`,
        {
          method: 'POST',
          body: JSON.stringify({
            agency_id: agentId,
            agency_name: agencyName,
          }),
        },
      );
      if (ok) {
        const request = normalizeHouseholdRequest(data?.data || data);
        if (requestIdOf(request)) {
          upsertLocal(request.household_id, request);
        }
        await loadBrokerRequests();
        return {success: true, data: request || data};
      }
      return {success: false, message: data?.message || 'Claim failed'};
    },
    [authFetch, loadBrokerRequests, upsertLocal],
  );

  /** Broker: POST /household-requests/:id/proposals — requires candidate_party_id */
  const sendProposal = useCallback(
    async (requestId, proposal) => {
      const candidate_party_id =
        proposal?.candidate_party_id ||
        proposal?.party_id ||
        proposal?.worker_id;
      if (!candidate_party_id) {
        return {
          success: false,
          message: 'candidate_party_id is required',
        };
      }
      const languages = Array.isArray(proposal.languages)
        ? proposal.languages
        : typeof proposal.languages === 'string'
          ? proposal.languages
              .split(/[,|/]/)
              .map(s => s.trim())
              .filter(Boolean)
          : [];
      const amount =
        proposal.proposed_salary_amount != null
          ? Number(proposal.proposed_salary_amount)
          : Number(
              String(proposal.proposed_salary || '')
                .replace(/[^\d.]/g, ''),
            ) || undefined;
      const payload = {
        candidate_party_id: String(candidate_party_id),
        reference_code: proposal.reference_code || proposal.ref_code || proposal.ref,
        job_type: proposal.job_type,
        experience_summary: proposal.experience_summary || proposal.experience,
        trust_score: proposal.trust_score,
        trust_tier: proposal.trust_tier || proposal.tier,
        id_verified: !!proposal.id_verified,
        health_verified: !!proposal.health_verified,
        tb_tested: !!proposal.tb_tested,
        languages,
        employer_rating: proposal.employer_rating,
        proposed_salary:
          proposal.proposed_salary ||
          (amount != null ? `${amount} ETB` : undefined),
        proposed_salary_amount: amount,
        proposed_start_date: proposal.proposed_start_date,
        agent_note: proposal.agent_note || proposal.note,
      };
      const {ok, data} = await authFetch(
        `/household-requests/${encodeURIComponent(requestId)}/proposals`,
        {method: 'POST', body: JSON.stringify(payload)},
      );
      if (ok) {
        const request = normalizeHouseholdRequest(data?.data || data);
        if (requestIdOf(request)) {
          upsertLocal(request.household_id, request);
        }
        await loadBrokerRequests();
        return {success: true, data: request || data};
      }
      return {success: false, message: data?.message || 'Proposal failed'};
    },
    [authFetch, loadBrokerRequests, upsertLocal],
  );

  const updateRequestStatus = useCallback(
    async (requestId, status, extra = {}) => {
      const patch = req =>
        requestIdOf(req) === requestId
          ? {...req, status, ...extra, updated_at: new Date().toISOString()}
          : req;
      setMyRequests(prev => prev.map(patch));
      setHouseholdRequests(prev => {
        const next = {};
        Object.keys(prev).forEach(hhId => {
          next[hhId] = (prev[hhId] || []).map(patch);
        });
        return next;
      });
    },
    [],
  );

  const getHouseholdRequests = useCallback(
    householdId => {
      if (householdId && householdRequests[householdId]?.length) {
        return householdRequests[householdId];
      }
      return myRequests;
    },
    [householdRequests, myRequests],
  );

  const getRequestById = useCallback(
    (householdId, requestId) => {
      const list = getHouseholdRequests(householdId);
      return list.find(r => requestIdOf(r) === requestId) || null;
    },
    [getHouseholdRequests],
  );

  // ── GET /broker/commissions ───────────────────────────────────────────────
  const fetchBrokerCommissions = useCallback(async () => {
    const {ok, data, status} = await authFetch('/broker/commissions');
    if (ok) {
      const list = Array.isArray(data) ? data :
                   Array.isArray(data?.data) ? data.data :
                   Array.isArray(data?.commissions) ? data.commissions : [];
      return {success: true, data: list};
    }
    return {
      success: false,
      message: status === 401 ? 'Session expired. Please log in again.' :
               data?.message || 'Could not load commissions.',
      data: [],
    };
  }, [authFetch]);

  // ── POST /contracts/:id/sign ──────────────────────────────────────────────
  const signContractAPI = useCallback(async (contractId, signerType = 'household') => {
    const {ok, data, status} = await authFetch(
      `/contracts/${encodeURIComponent(contractId)}/sign`,
      {method: 'POST', body: JSON.stringify({signer_type: signerType})},
    );
    if (ok) return {success: true, data: data?.data || data};
    return {
      success: false,
      message: status === 401 ? 'Session expired.' :
               status === 404 ? 'Contract not found.' :
               data?.message || 'Could not sign contract.',
    };
  }, [authFetch]);

  return (
    <JobRequestContext.Provider
      value={{
        postJobRequest,
        submitJobRequest,
        claimRequest,
        sendProposal,
        acceptProposal,
        rejectProposal,
        updateRequestStatus,
        scheduleInterview,
        loadRequests,
        loadBrokerRequests,
        fetchHouseholdRequests,
        fetchRequestById,
        fetchAvailableRequests,
        fetchClaimedRequests,
        fetchHouseholdAuthCheck,
        getHouseholdRequests,
        getRequestById,
        fetchBrokerCommissions,
        signContractAPI,
        availableRequests,
        claimedRequests,
        myRequests,
        isLoading,
        REQUEST_STATUS,
        STATUS_META,
        JOB_TYPES,
        ARRANGEMENT_TYPES,
        WORKING_DAYS,
        EXPERIENCE_LEVELS,
        LANGUAGE_OPTIONS,
        ADDIS_SUBCITIES,
        ETHIOPIA_REGIONS,
      }}>
      {children}
    </JobRequestContext.Provider>
  );
};
