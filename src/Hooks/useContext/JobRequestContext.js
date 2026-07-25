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

const generateRequestId = () =>
  `JR-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2,5).toUpperCase()}`;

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

    // Save locally
    setHouseholdRequests(prev => {
      const existing = prev[householdId] || [];
      const updated  = [request, ...existing];
      AsyncStorage.setItem(`job_requests_${householdId}`, JSON.stringify(updated)).catch(()=>{});
      return {...prev, [householdId]: updated};
    });

    // Also add to available pool for agents
    setAvailableRequests(prev => {
      const updated = [request, ...prev];
      AsyncStorage.setItem('available_job_requests', JSON.stringify(updated)).catch(()=>{});
      return updated;
    });

    return request;
  }, []);

  // ── Agent: Claim a request ───────────────────────────────────────────────
  const claimRequest = useCallback(async (requestId, agentId, agencyName) => {
    // Server: just mark broker on the request (worker assigned later)
    try {
      const h = await buildHeaders();
      await fetch(
        `${JOB_URL}/worker-requests/${encodeURIComponent(requestId)}/assign`,
        {
          method: 'PATCH',
          headers: h,
          // worker_party_id required by DTO — use broker as placeholder until worker is chosen
          body: JSON.stringify({broker_party_id: agentId, worker_party_id: agentId}),
        },
      );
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

    return {success: true, data: {id: requestId, ...updated}};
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
      const body = {
        worker_party_id:      proposal.worker_party_id || proposal.candidate_party_id || '',
        household_party_id:   proposal.household_party_id || '',
        household_company_id: proposal.household_company_id || proposal.household_party_id || '',
        broker_party_id:      proposal.broker_party_id || '',
        broker_company_id:    proposal.broker_company_id || proposal.broker_party_id || '',
        services:             proposal.services || [],
        employment_type:      proposal.employment_type || 'full-time',
        salary:               proposal.proposed_salary_amount || proposal.salary,
        salary_currency:      'ETB',
        start_date:           proposal.start_date || new Date().toISOString(),
        broker_commission_amount: proposal.broker_commission_amount,
      };
      // Only send if we have the required fields
      if (body.worker_party_id && body.household_party_id && body.broker_party_id) {
        await fetch(`${JOB_URL}/household-assignments`, {
          method: 'POST',
          headers: h,
          body: JSON.stringify(body),
        });
      }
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

  // ── Household: Accept proposal ───────────────────────────────────────────
  const acceptProposal = useCallback(async (requestId, householdId) => {
    const updateRequest = (req) => req.id === requestId
      ? {...req, status: REQUEST_STATUS.MATCH_ACCEPTED, updated_at: new Date().toISOString()}
      : req;

    setHouseholdRequests(prev => {
      const requests = (prev[householdId] || []).map(updateRequest);
      AsyncStorage.setItem(`job_requests_${householdId}`, JSON.stringify(requests)).catch(()=>{});
      return {...prev, [householdId]: requests};
    });
    setAvailableRequests(prev => prev.map(updateRequest));
  }, []);

  // ── Household: Reject proposal ───────────────────────────────────────────
  const rejectProposal = useCallback(async (requestId, householdId) => {
    const updateRequest = (req) => req.id === requestId
      ? {...req, status: REQUEST_STATUS.ASSIGNED,
          proposal: null, updated_at: new Date().toISOString()}
      : req;

    setHouseholdRequests(prev => {
      const requests = (prev[householdId] || []).map(updateRequest);
      AsyncStorage.setItem(`job_requests_${householdId}`, JSON.stringify(requests)).catch(()=>{});
      return {...prev, [householdId]: requests};
    });
    setAvailableRequests(prev => prev.map(updateRequest));
  }, []);

  // ── Update request status (broker: contract_pending, active, etc.) ───────
  const updateRequestStatus = useCallback(async (requestId, status) => {
    const updateRequest = (req) => req.id === requestId
      ? {...req, status, updated_at: new Date().toISOString()}
      : req;

    setAvailableRequests(prev => {
      const updated = prev.map(updateRequest);
      AsyncStorage.setItem('available_job_requests', JSON.stringify(updated)).catch(() => {});
      return updated;
    });
    setHouseholdRequests(prev => {
      const updated = {};
      Object.keys(prev).forEach(hhId => {
        updated[hhId] = prev[hhId].map(updateRequest);
        AsyncStorage.setItem(`job_requests_${hhId}`, JSON.stringify(updated[hhId])).catch(() => {});
      });
      return updated;
    });
  }, []);

  const getBrokerRequests = useCallback(
    (brokerId) => availableRequests.filter(r => r.agency_id === brokerId),
    [availableRequests],
  );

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
   * Valid required_services: cleaning, cooking, childcare, eldercare, driving, gardening, laundry, security
   * Valid employment_type: full-time, part-time, live-in, live-out
   */
  const submitJobRequestServer = useCallback(async (householdId, payload) => {
    // Map UI display values → valid backend enums
    const SERVICE_MAP = {
      'housemaid / general help': 'cleaning',
      'housemaid':                'cleaning',
      'cleaner':                  'cleaning',
      'nanny / childcare':        'childcare',
      'nanny':                    'childcare',
      'childcare':                'childcare',
      'cook / chef':              'cooking',
      'cook':                     'cooking',
      'cooking':                  'cooking',
      'elderly care':             'eldercare',
      'eldercare':                'eldercare',
      'driver':                   'driving',
      'driving':                  'driving',
      'gardener':                 'gardening',
      'gardening':                'gardening',
      'security guard':           'security',
      'security':                 'security',
      'laundry':                  'laundry',
      'cleaning':                 'cleaning',
    };
    const EMPLOYMENT_MAP = {
      'live-in':           'live-in',
      'live-out':          'live-out',
      'live-out (daily)':  'live-out',
      'live-out-(daily)':  'live-out',
      'part-time':         'part-time',
      'full-time':         'full-time',
      'part time':         'part-time',
      'full time':         'full-time',
    };

    const mapService = (s) =>
      SERVICE_MAP[s?.toLowerCase()] || 'cleaning';

    const rawServices = payload.required_services ||
      (payload.job_type ? [payload.job_type] : ['cleaning']);
    const mappedServices = [...new Set(rawServices.map(mapService))];

    const rawEmployment = payload.employment_type ||
      payload.arrangement || 'full-time';
    const mappedEmployment = EMPLOYMENT_MAP[rawEmployment.toLowerCase()] || 'full-time';

    try {
      const h = await buildHeaders();
      const body = JSON.stringify({
        household_party_id:   householdId,
        location:             payload.location_summary || `${payload.subcity || ''}, Addis Ababa`.trim(),
        required_services:    mappedServices,
        employment_type:      mappedEmployment,
        salary_budget:        payload.offered_salary || payload.salary_budget,
        salary_currency:      'ETB',
        preferred_language:   payload.languages?.[0] || undefined,
        schedule:             payload.working_days?.join(', ') || undefined,
        preferred_gender:     payload.preferred_gender || undefined,
        accommodation_provided: payload.accommodation_provided || false,
        meals_provided:       payload.meals_provided || false,
        number_of_children:   payload.number_of_children,
        number_of_elderly:    payload.number_of_elderly,
      });
      const res = await fetch(`${JOB_URL}/worker-requests`, {method: 'POST', headers: h, body});
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return {success: false, message: data?.message || `HTTP ${res.status}`};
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
      // Claim = assign broker to request; worker_party_id uses broker as placeholder
      // (actual worker is assigned when proposal is sent via createHouseholdAssignment)
      const body = JSON.stringify({
        broker_party_id: brokerId,
        worker_party_id: brokerId, // valid non-empty ID, overwritten when worker is matched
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
    // Accept either a string (location) or an object for backward compat
    const resolvedFilters = typeof filters === 'string' ? {location: filters} : filters;
    const result = await fetchBrokerRequestsServer(resolvedFilters);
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

  // Aliases for scheduler/interview (used by ProposalView and test suite)
  const scheduleInterview = useCallback(async (requestId, householdId, details) => {
    const updateFn = (req) =>
      (req.id === requestId || req._id === requestId)
        ? {
            ...req,
            status: REQUEST_STATUS.INTERVIEW_SCHEDULED,
            interview: details || {},
            updated_at: new Date().toISOString(),
          }
        : req;

    setHouseholdRequests(prev => {
      const next = {};
      Object.keys(prev).forEach(hhId => {
        next[hhId] = prev[hhId].map(updateFn);
        AsyncStorage.setItem(`job_requests_${hhId}`, JSON.stringify(next[hhId])).catch(() => {});
      });
      return next;
    });
    setAvailableRequests(prev => prev.map(updateFn));
    return {success: true};
  }, []);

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
