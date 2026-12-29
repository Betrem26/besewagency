/**
 * JobRequestContext
 * Manages household job requests through the Agency-Brokerage model.
 * Business Rule: Households NEVER access candidates directly.
 * All matching goes through licensed Agents/Brokers.
 * 
 * Storage keys are prefixed with "broker_" to clarify this app stores
 * broker-owned cached data ABOUT households they serve, not household user data.
 */
import React, {createContext, useState, useCallback} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {PARTY_URL} from '../../config/api';
import {updateWorkerAvailability} from '../../services/BrokerApiService';

// The Party Service is the sole source of truth for the household placement lifecycle.
const HH_URL = PARTY_URL;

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
  TERMINATED:           'terminated',
  CANCELLED:            'cancelled',
};

export const STATUS_META = {
  [REQUEST_STATUS.PENDING]:             {label:'Pending',             color:'#9E9E9E', bg:'#F5F5F5', icon:'clock-outline',             step:1},
  [REQUEST_STATUS.ASSIGNED]:            {label:'Assigned to Agency',  color:'#FF9800', bg:'#FFF3E0', icon:'briefcase-check-outline',   step:2},
  [REQUEST_STATUS.PROPOSAL_SENT]:       {label:'Proposal Sent',       color:'#3680E1', bg:'#E3F2FD', icon:'account-check-outline',     step:3},
  [REQUEST_STATUS.MATCH_ACCEPTED]:      {label:'Match Accepted',      color:'#9C27B0', bg:'#F3E5F5', icon:'handshake-outline',         step:4},
  [REQUEST_STATUS.INTERVIEW_SCHEDULED]: {label:'Interview Scheduled', color:'#00897B', bg:'#E0F2F1', icon:'calendar-check-outline',    step:5},
  [REQUEST_STATUS.CONTRACT_PENDING]:    {label:'Contract Pending',    color:'#E91E63', bg:'#FCE4EC', icon:'file-sign',                 step:6},
  [REQUEST_STATUS.ACTIVE]:              {label:'Active',              color:'#4CAF50', bg:'#E8F5E9', icon:'check-circle-outline',      step:7},
  [REQUEST_STATUS.COMPLETED]:           {label:'Completed',           color:'#607D8B', bg:'#ECEFF1', icon:'flag-checkered',            step:8},
  [REQUEST_STATUS.TERMINATED]:          {label:'Terminated',          color:'#F44336', bg:'#FFEBEE', icon:'cancel',                    step:0},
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
      AsyncStorage.setItem(`broker_hh_requests_${householdId}`, JSON.stringify(updated)).catch(()=>{});
      return {...prev, [householdId]: updated};
    });

    // Also add to available pool for agents
    setAvailableRequests(prev => {
      const updated = [request, ...prev];
      AsyncStorage.setItem('broker_available_requests', JSON.stringify(updated)).catch(()=>{});
      return updated;
    });

    return request;
  }, []);

  const updateCachedRequest = useCallback((requestId, updates) => {
    const updateFn = req =>
      (req.id === requestId || req._id === requestId)
        ? {...req, ...updates, updated_at: new Date().toISOString()}
        : req;

    setAvailableRequests(prev => {
      const next = prev.map(updateFn);
      AsyncStorage.setItem('broker_available_requests', JSON.stringify(next)).catch(() => {});
      return next;
    });
    setHouseholdRequests(prev => {
      const next = {};
      Object.keys(prev).forEach(householdId => {
        next[householdId] = prev[householdId].map(updateFn);
        AsyncStorage.setItem(`broker_hh_requests_${householdId}`, JSON.stringify(next[householdId])).catch(() => {});
      });
      return next;
    });
  }, []);

  // ── Agent: Claim a request ───────────────────────────────────────────────
  const claimRequest = useCallback(async (requestId, agentId, agencyName) => {
    const h = await buildHeaders();
    try {
      const res = await fetch(
        `${HH_URL}/household-requests/${encodeURIComponent(requestId)}/claim`,
        {
          method: 'POST',
          headers: h,
          body: JSON.stringify({agency_id: agentId, agency_name: agencyName}),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {success: false, message: data?.message || `HTTP ${res.status}`};
      }

      const updated = {
        status: REQUEST_STATUS.ASSIGNED,
        agency_id: data?.agency_id || agentId,
        agency_name: data?.agency_name || agencyName,
      };
      updateCachedRequest(requestId, updated);
      return {success: true, data: data?.data || data};
    } catch {
      return {success: false, message: 'Network error'};
    }
  }, [updateCachedRequest]);

  // ── Agent: Send anonymized proposal to household ─────────────────────────
  const sendProposal = useCallback(async (requestId, proposal) => {
    const candidatePartyId = proposal.worker_party_id || proposal.candidate_party_id;
    if (!candidatePartyId) {
      return {success: false, message: 'A verified worker is required to send a proposal.'};
    }

    const existingRequest = availableRequests.find(r => r.id === requestId || r._id === requestId);
    const ownerAgencyId = proposal.broker_party_id || proposal.agency_id || proposal.brokerId || proposal.agentId || existingRequest?.agency_id || existingRequest?.broker_party_id || null;
    const ownerAgencyName = proposal.broker_name || proposal.agency_name || proposal.brokerName || existingRequest?.agency_name || null;

    const safeProposal = {
      broker_party_id:        ownerAgencyId,
      agency_id:             ownerAgencyId,
      broker_name:           ownerAgencyName,
      agency_name:           ownerAgencyName,
      reference_code:        proposal.reference_code,
      worker_id:             proposal.worker_id || proposal.candidate_party_id || proposal.worker_party_id || proposal.reference_code,
      worker_party_id:       proposal.worker_party_id || proposal.candidate_party_id || proposal.reference_code,
      job_type:               proposal.job_type,
      // worker display fields — shown to broker on proposals tab
      worker_name:            proposal.worker_name || 'Worker',
      worker_age:             proposal.worker_age,
      worker_location:        proposal.worker_location,
      experience_summary:     proposal.experience_summary,
      trust_score:            proposal.trust_score,
      trust_tier:             proposal.trust_tier,
      id_verified:            proposal.id_verified,
      health_verified:        proposal.health_verified,
      tb_tested:              proposal.tb_tested,
      languages:              Array.isArray(proposal.languages)
                                ? proposal.languages
                                : typeof proposal.languages === 'string'
                                  ? proposal.languages.split(',').map(s => s.trim()).filter(Boolean)
                                  : ['Amharic'],
      employer_rating:        proposal.employer_rating,
      proposed_salary:        proposal.proposed_salary,
      proposed_salary_amount: proposal.proposed_salary_amount,
      proposed_start_date:    proposal.proposed_start_date,
      agent_note:             proposal.agent_note,
      work_history:           Array.isArray(proposal.work_history) ? proposal.work_history : [],
      sent_at:                new Date().toISOString(),
    };

    try {
      const h = await buildHeaders();
      const res = await fetch(
        `${HH_URL}/household-requests/${encodeURIComponent(requestId)}/proposals`,
        {
          method: 'POST',
          headers: h,
          body: JSON.stringify({
            candidate_party_id: candidatePartyId,
            ...safeProposal,
          }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {success: false, message: data?.message || `HTTP ${res.status}`};
      }

      const serverProposal = data?.proposal || data?.data?.proposal || {};
      const finalProposal  = {...safeProposal, ...serverProposal};
      const now            = new Date().toISOString();

      // Update both broker feed cache and household cache so the proposal state survives later refreshes.
      setAvailableRequests(prev => {
        const next = prev.map(req => {
          if (req.id !== requestId && req._id !== requestId) return req;
          const existing = Array.isArray(req.proposals) ? req.proposals : (req.proposal ? [req.proposal] : []);
          const deduped = existing.filter(p => p.reference_code !== finalProposal.reference_code);
          return {
            ...req,
            status:             REQUEST_STATUS.PROPOSAL_SENT,
            agency_id:          ownerAgencyId || req.agency_id || null,
            agency_name:        ownerAgencyName || req.agency_name || null,
            proposals:          [...deduped, finalProposal],
            proposal:           finalProposal,
            updated_at:         now,
          };
        });
        AsyncStorage.setItem('broker_available_requests', JSON.stringify(next)).catch(() => {});
        return next;
      });

      setHouseholdRequests(prev => {
        const next = {};
        Object.keys(prev).forEach(householdId => {
          next[householdId] = prev[householdId].map(req => {
            if (req.id !== requestId && req._id !== requestId) return req;
            const existing = Array.isArray(req.proposals) ? req.proposals : (req.proposal ? [req.proposal] : []);
            const deduped = existing.filter(p => p.reference_code !== finalProposal.reference_code);
            return {
              ...req,
              status:             REQUEST_STATUS.PROPOSAL_SENT,
              agency_id:          ownerAgencyId || req.agency_id || null,
              agency_name:        ownerAgencyName || req.agency_name || null,
              proposals:          [...deduped, finalProposal],
              proposal:           finalProposal,
              updated_at:         now,
            };
          });
          AsyncStorage.setItem(`broker_hh_requests_${householdId}`, JSON.stringify(next[householdId])).catch(() => {});
        });
        return next;
      });

      return {success: true, data: data?.data || data};
    } catch {
      return {success: false, message: 'Network error'};
    }
  }, [availableRequests]);

  const mutateHouseholdRequest = useCallback(async (requestId, action, body = {}) => {
    try {
      const h = await buildHeaders();
      const res = await fetch(
        `${HH_URL}/household-requests/${encodeURIComponent(requestId)}/${action}`,
        {method: 'POST', headers: h, body: JSON.stringify(body)},
      );
      const data = await res.json().catch(() => ({}));
      return res.ok
        ? {success: true, data: data?.data || data}
        : {success: false, message: data?.message || `HTTP ${res.status}`};
    } catch {
      return {success: false, message: 'Network error'};
    }
  }, []);

  // ── Household: Accept proposal ───────────────────────────────────────────
  const acceptProposal = useCallback(async (requestId, responseNote = '') => {
    const note = typeof responseNote === 'string' && responseNote ? responseNote : 'Household accepted proposal and requested interview.';
    const result = await mutateHouseholdRequest(requestId, 'accept-proposal', {
      response_note: note,
    });
    if (result.success) {
      updateCachedRequest(requestId, {
        status: REQUEST_STATUS.MATCH_ACCEPTED,
        household_response_note: note,
        accepted_at: new Date().toISOString(),
      });
      // Set the accepted worker to 'assigned', release others back to 'available'
      const req = availableRequests.find(r => r.id === requestId || r._id === requestId);
      if (req) {
        const allProposals = Array.isArray(req.proposals) ? req.proposals : (req.proposal ? [req.proposal] : []);
        
        allProposals.forEach(p => {
          const wid = p.reference_code || p.candidate_party_id;
          if (wid) updateWorkerAvailability(wid, 'assigned').catch(() => {});
        });
      }
    }
    return result;
  }, [mutateHouseholdRequest, updateCachedRequest, availableRequests]);

  // ── Household: Reject proposal ───────────────────────────────────────────
  const rejectProposal = useCallback(async (requestId, rejectionReason = '') => {
    const reason = typeof rejectionReason === 'string' && rejectionReason ? rejectionReason : 'Household requested a different candidate match.';
    const result = await mutateHouseholdRequest(requestId, 'reject-proposal', {
      rejection_reason: reason,
    });
    if (result.success) {
      updateCachedRequest(requestId, {
        status: REQUEST_STATUS.ASSIGNED,
        proposal: null,
        household_rejection_reason: reason,
        rejected_at: new Date().toISOString(),
      });
      // Release all proposed workers back to available
      const req = availableRequests.find(r => r.id === requestId || r._id === requestId);
      if (req) {
        const allProposals = Array.isArray(req.proposals) ? req.proposals : (req.proposal ? [req.proposal] : []);
        
        allProposals.forEach(p => {
          const wid = p.reference_code || p.candidate_party_id;
          if (wid) updateWorkerAvailability(wid, 'available').catch(() => {});
        });
      }
    }
    return result;
  }, [mutateHouseholdRequest, updateCachedRequest, availableRequests]);

  // ── Update request status (broker: contract_pending, active, etc.) ───────
  const updateRequestStatus = useCallback(async (requestId, status) => {
    const updateRequest = (req) => req.id === requestId
      ? {...req, status, updated_at: new Date().toISOString()}
      : req;

    setAvailableRequests(prev => {
      const updated = prev.map(updateRequest);
      AsyncStorage.setItem('broker_available_requests', JSON.stringify(updated)).catch(() => {});
      return updated;
    });
    setHouseholdRequests(prev => {
      const updated = {};
      Object.keys(prev).forEach(hhId => {
        updated[hhId] = prev[hhId].map(updateRequest);
        AsyncStorage.setItem(`broker_hh_requests_${hhId}`, JSON.stringify(updated[hhId])).catch(() => {});
      });
      return updated;
    });
  }, []);

  const getBrokerRequests = useCallback(
    (brokerId) => availableRequests.filter(r => r.agency_id === brokerId),
    [availableRequests],
  );

  // --------------------- Server-backed API wrappers ---------------------
  // API routing: all household placement operations use the Party Service.

  const buildHeaders = async () => {
    const token = await AsyncStorage.getItem('userToken');
    return {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(token ? {Authorization: `Bearer ${token}`} : {}),
    };
  };

  /**
   * Household: submit a worker request to the Party Service
   * POST /household-requests
   * Valid required_services: cleaning, cooking, childcare, eldercare, driving, gardening, laundry, security
   * Valid employment_type: full-time, part-time, live-in, live-out
   */
  const submitJobRequestServer = useCallback(async (householdId, payload) => {
    // Map app UI values → exact party-service enum values
    const JOB_TYPE_MAP = {
      'housemaid / general help': 'Housemaid',
      'housemaid':                'Housemaid',
      'nanny / childcare':        'Nanny',
      'nanny':                    'Nanny',
      'childcare':                'Nanny',
      'cook / chef':              'Cook',
      'cook':                     'Cook',
      'cooking':                  'Cook',
      'elderly care':             'Elderly Care',
      'eldercare':                'Elderly Care',
      'driver':                   'Driver',
      'driving':                  'Driver',
      'gardener':                 'Gardener',
      'gardening':                'Gardener',
      'security guard':           'Security Guard',
      'security':                 'Security Guard',
      'cleaner':                  'Cleaner',
      'cleaning':                 'Cleaner',
      'laundry':                  'Housemaid',
    };

    const ARRANGEMENT_MAP = {
      'live-in':           'Live-in',
      'live-out':          'Live-out (Daily)',
      'live-out (daily)':  'Live-out (Daily)',
      'live-out-(daily)':  'Live-out (Daily)',
      'part-time':         'Part-time',
      'part time':         'Part-time',
      'full-time':         'Full-time',
      'full time':         'Full-time',
    };

    const rawJobType = (payload.job_type || payload.roles?.[0] || 'Housemaid').toLowerCase();
    const mappedJobType = JOB_TYPE_MAP[rawJobType] || 'Housemaid';

    const rawArrangement = (payload.arrangement || payload.employment_type || 'Full-time').toLowerCase();
    const mappedArrangement = ARRANGEMENT_MAP[rawArrangement] || 'Full-time';

    try {
      const h = await buildHeaders();
      const body = JSON.stringify({
        job_type:         mappedJobType,
        arrangement:      mappedArrangement,
        working_days:     payload.working_days || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
        offered_salary:   Number(payload.offered_salary || payload.salary_budget || 0),
        currency:         'ETB',
        languages:        payload.languages || [],
        experience_level: payload.experience_level || '',
        notes:            payload.notes || '',
        region:           payload.region || '',
        subcity:          payload.subcity || '',
        woreda:           payload.woreda || '',
        location_summary: payload.location_summary || '',
        roles:            payload.roles || [mappedJobType],
        job_types:        payload.roles || [mappedJobType],
        // Pre-selected broker — send both field names so party-service accepts either
        ...(payload.broker_party_id ? {
          agency_id:        payload.broker_party_id,
          broker_party_id:  payload.broker_party_id,
        } : {}),
        ...(payload.agency_id ? {
          agency_id:        payload.agency_id,
          broker_party_id:  payload.agency_id,
        } : {}),
      });
      const res = await fetch(`${HH_URL}/household-requests`, {method: 'POST', headers: h, body});
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return {success: false, message: data?.message || `HTTP ${res.status}`};
      return {success: true, data};
    } catch (e) {
      return {success: false, message: 'Network error'};
    }
  }, []);

  /**
   * Household: fetch their own requests
   * GET /household-requests/mine (JWT sub used server-side)
   */
  const fetchHouseholdRequestsServer = useCallback(async (_householdId) => {
    try {
      const h = await buildHeaders();
      // GET /household-requests/mine — party-service uses JWT sub, no partyId needed
      const res = await fetch(`${HH_URL}/household-requests/mine`, {headers: h});
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return {success: false, message: data?.message || 'Server error'};
      const requests = Array.isArray(data) ? data : data?.requests || data?.data || [];
      return {success: true, data: requests};
    } catch {
      return {success: false, message: 'Network error'};
    }
  }, []);

  /**
   * Broker: fetch all available household requests from Party Service.
   */
  const fetchBrokerRequestsServer = useCallback(async (filters = {}) => {
    try {
      const h = await buildHeaders();
      const params = new URLSearchParams();
      if (filters.location) params.append('location', filters.location);
      if (filters.service)  params.append('service', filters.service);
      const query = params.toString() ? `?${params.toString()}` : '';

      // Fetch available (open), claimed, and all household-requests (to include accepted/active requests)
      const [availRes, claimedRes, allRes] = await Promise.allSettled([
        fetch(`${HH_URL}/household-requests/available${query}`, {headers: h}),
        fetch(`${HH_URL}/household-requests/claimed`, {headers: h}),
        fetch(`${HH_URL}/household-requests`, {headers: h}),
      ]);

      let requests = [];

      if (availRes.status === 'fulfilled' && availRes.value.ok) {
        const data = await availRes.value.json().catch(() => ({}));
        const list = Array.isArray(data) ? data : data?.requests || data?.data || [];
        requests = [...requests, ...list];
      }

      if (claimedRes.status === 'fulfilled' && claimedRes.value.ok) {
        const data = await claimedRes.value.json().catch(() => ({}));
        const list = Array.isArray(data) ? data : data?.requests || data?.data || [];
        const existingIds = new Set(requests.map(r => String(r._id || r.id || '')));
        list.forEach(r => { if (!existingIds.has(String(r._id || r.id || ''))) requests.push(r); });
      }

      if (allRes.status === 'fulfilled' && allRes.value.ok) {
        const data = await allRes.value.json().catch(() => ({}));
        const list = Array.isArray(data) ? data : data?.requests || data?.data || [];
        const existingIds = new Set(requests.map(r => String(r._id || r.id || '')));
        list.forEach(r => { if (!existingIds.has(String(r._id || r.id || ''))) requests.push(r); });
      }

      if (requests.length === 0 && availRes.status === 'rejected') {
        return {success: false, message: 'Network error'};
      }

      return {success: true, data: requests};
    } catch {
      return {success: false, message: 'Network error'};
    }
  }, []);

  /**
   * Broker: claim a Party Service household request.
   */
  const claimRequestServer = useCallback(async (requestId, brokerId, _brokerName) => {
    try {
      const h = await buildHeaders();
      // POST /household-requests/:id/claim — party-service
      const res = await fetch(`${HH_URL}/household-requests/${encodeURIComponent(requestId)}/claim`, {
        method: 'POST', headers: h, body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return {success: false, message: data?.message || 'Server error'};
      return {success: true, data};
    } catch {
      return {success: false, message: 'Network error'};
    }
  }, []);

  /**
   * Broker: send an anonymized Party Service proposal. The household must accept before a contract can be created.
   */
  const sendProposalServer = useCallback(async (requestId, proposal) => {
    try {
      const h = await buildHeaders();

      // Step 1: POST /household-requests/:id/proposals → party-service (anonymized proposal)
      // Required: candidate_party_id
      const proposalBody = JSON.stringify({
        candidate_party_id:   proposal.worker_party_id || proposal.candidate_party_id || '',
        reference_code:       proposal.reference_code  || proposal.worker_party_id || '',
        job_type:             proposal.job_type         || '',
        experience_summary:   proposal.experience_summary || '',
        trust_score:          proposal.trust_score      || 0,
        trust_tier:           proposal.trust_tier       || 'probation',
        id_verified:          proposal.id_verified      || false,
        health_verified:      proposal.health_verified  || false,
        tb_tested:            proposal.tb_tested        || false,
        languages:            Array.isArray(proposal.languages)
                                ? proposal.languages
                                : typeof proposal.languages === 'string'
                                  ? proposal.languages.split(/[,|/]/).map(s => s.trim()).filter(Boolean)
                                  : ['Amharic'],
        employer_rating:      proposal.employer_rating  || 0,
        proposed_salary:      proposal.proposed_salary  || '',
        proposed_salary_amount: proposal.proposed_salary_amount || proposal.salary || 0,
        proposed_start_date:  proposal.proposed_start_date || 'Within 7 days',
        agent_note:           proposal.agent_note       || '',
      });

      const propRes = await fetch(
        `${HH_URL}/household-requests/${encodeURIComponent(requestId)}/proposals`,
        {method: 'POST', headers: h, body: proposalBody},
      );
      const propData = await propRes.json().catch(() => ({}));
      if (!propRes.ok) return {success: false, message: propData?.message || 'Proposal error'};

      // Proposal is the only action here. Assignment/activation happens through
      // the Party Service contract flow after household acceptance.

      return {success: true, data: propData};
    } catch {
      return {success: false, message: 'Network error'};
    }
  }, []);

  // ── Load from storage ────────────────────────────────────────────────────
  const loadRequests = useCallback(async (householdId) => {
    try {
      const raw = await AsyncStorage.getItem(`broker_hh_requests_${householdId}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        setHouseholdRequests(prev => ({...prev, [householdId]: parsed}));
      }
      const avail = await AsyncStorage.getItem('broker_available_requests');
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
    try {
      const raw = await AsyncStorage.getItem(`broker_hh_requests_${householdId}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        setHouseholdRequests(prev => ({...prev, [householdId]: parsed}));
      }
    } catch (_) {}

    const result = await fetchHouseholdRequestsServer(householdId);
    if (result.success && Array.isArray(result.data)) {
      const serverNormalized = result.data.map(r => ({
        id:               r._id || r.id,
        household_id:     r.household_id || householdId,
        job_type:         r.job_type || (r.required_services?.[0]) || 'Worker Request',
        arrangement:      r.employment_type || r.arrangement || '—',
        offered_salary:   r.salary_budget || r.offered_salary,
        salary_range:     r.salary_budget
                            ? `${r.salary_budget} ${r.currency || 'ETB'}`
                            : r.salary_range || '—',
        status:           (() => {
                            const s = String(r.status || '').toLowerCase().trim();
                            if (s === 'pending') return REQUEST_STATUS.PENDING;
                            if (s === 'claimed' || s === 'assigned_to_agency' || s === 'assigned') return REQUEST_STATUS.ASSIGNED;
                            if (s === 'proposal_received' || s === 'proposal_sent') return REQUEST_STATUS.PROPOSAL_SENT;
                            if (s === 'proposal_accepted' || s === 'proposal accepted' || s === 'match_accepted' || s === 'accepted') return REQUEST_STATUS.MATCH_ACCEPTED;
                            if (s === 'interview_scheduled') return REQUEST_STATUS.INTERVIEW_SCHEDULED;
                            if (s === 'active') return REQUEST_STATUS.ACTIVE;
                            if (s === 'completed') return REQUEST_STATUS.COMPLETED;
                            return REQUEST_STATUS.PENDING;
                          })(),
        location_summary: r.location_summary || r.subcity || r.region,
        subcity:          r.subcity,
        region:           r.region || 'Addis Ababa',
        woreda:           r.woreda,
        created_at:       r.created_at || r.createdAt || new Date().toISOString(),
        updated_at:       r.updated_at || r.updatedAt || new Date().toISOString(),
        required_services: r.job_types || r.required_services || [],
        agency_id:        r.agency_id || null,
        agency_name:      r.agency_name || null,
        proposal:         r.proposal || null,
        interview:        r.interview || null,
      }));
      setHouseholdRequests(prev => {
        const existingLocal = prev[householdId] || [];
        const serverIds = new Set(serverNormalized.map(r => r.id));
        const localOnly = existingLocal.filter(r => !serverIds.has(r.id));
        const merged = serverNormalized.length > 0
          ? [...serverNormalized, ...localOnly]
          : existingLocal;
        AsyncStorage.setItem(`broker_hh_requests_${householdId}`, JSON.stringify(merged)).catch(()=>{});
        return {...prev, [householdId]: merged};
      });
    }
  }, [fetchHouseholdRequestsServer]);

  /**
   * Broker: fetch open requests from server then set into availableRequests
   * BrokerRequestFeed calls this instead of loadRequests
   */
  const fetchBrokerRequests = useCallback(async (filters = {}) => {
    const resolvedFilters = typeof filters === 'string' ? {location: filters} : filters;
    const result = await fetchBrokerRequestsServer(resolvedFilters);
    if (result.success) {
      // Normalize party-service /household-requests/available response.
      // Preserve any broker-side local proposal state already cached in AsyncStorage,
      // otherwise a later refresh can clear the visible "Proposal Sent" badge.
      const cachedRaw = await AsyncStorage.getItem('broker_available_requests');
      const cached = cachedRaw ? JSON.parse(cachedRaw) : [];

      const normalized = result.data.map(r => {
        const serverId = r._id || r.id;
        const localMatch = cached.find(item => (item.id === serverId || item._id === serverId));
        const normalizedReq = {
          id:               serverId,
          household_id:     r.household_id,
          household_name:   r.household_name || null,
          job_type:         r.job_type || (r.required_services?.[0]) || 'Worker Request',
          arrangement:      r.employment_type || r.arrangement || '—',
          salary_range:     r.salary_budget
                              ? `${r.salary_budget} ${r.currency || 'ETB'}`
                              : r.salary_range || '—',
          salary_budget:    r.salary_budget,
          salary_currency:  r.currency || 'ETB',
          region:           r.location_summary || r.subcity || r.region || 'Addis Ababa',
          subcity:          r.subcity,
          woreda:           r.woreda,
          location_summary: r.location_summary,
          experience_level: r.experience_level || '—',
          preferred_language: r.preferred_language || r.languages?.[0],
          schedule:         r.working_days?.join(', ') || r.schedule,
          accommodation_provided: r.accommodation_provided || false,
          meals_provided:   r.meals_provided || false,
          notes:            r.notes || r.special_instructions || '',
          required_services: r.job_types || r.required_services || [r.job_type].filter(Boolean),
          employment_type:  r.employment_type || r.arrangement,
          status:           (() => {
                              const s = String(r.status || '').toLowerCase().trim();
                              if (s === 'pending') return REQUEST_STATUS.PENDING;
                              if (s === 'assigned_to_agency' || s === 'claimed' || s === 'assigned') return REQUEST_STATUS.ASSIGNED;
                              if (s === 'proposal_received' || s === 'proposal_sent') return REQUEST_STATUS.PROPOSAL_SENT;
                              if (s === 'proposal_accepted' || s === 'proposal accepted' || s === 'match_accepted' || s === 'accepted') return REQUEST_STATUS.MATCH_ACCEPTED;
                              if (s === 'active') return REQUEST_STATUS.ACTIVE;
                              if (s === 'completed') return REQUEST_STATUS.COMPLETED;
                              return REQUEST_STATUS.PENDING;
                            })(),
          agency_id:        r.agency_id || r.broker_party_id || null,
          agency_name:      r.agency_name || null,
          created_at:       r.created_at || r.createdAt || new Date().toISOString(),
          updated_at:       r.updated_at || r.updatedAt || new Date().toISOString(),
        };

        if (!localMatch) return normalizedReq;

        const keepLocalState = [
          REQUEST_STATUS.ASSIGNED,
          REQUEST_STATUS.PROPOSAL_SENT,
          REQUEST_STATUS.MATCH_ACCEPTED,
          REQUEST_STATUS.INTERVIEW_SCHEDULED,
          REQUEST_STATUS.CONTRACT_PENDING,
          REQUEST_STATUS.ACTIVE,
          REQUEST_STATUS.COMPLETED,
        ].includes(localMatch.status);

        return {
          ...normalizedReq,
          ...localMatch,
          id: normalizedReq.id,
          household_id: normalizedReq.household_id || localMatch.household_id,
          household_name: normalizedReq.household_name || localMatch.household_name,
          job_type: normalizedReq.job_type || localMatch.job_type,
          arrangement: normalizedReq.arrangement || localMatch.arrangement,
          salary_range: normalizedReq.salary_range || localMatch.salary_range,
          salary_budget: normalizedReq.salary_budget ?? localMatch.salary_budget,
          salary_currency: normalizedReq.salary_currency || localMatch.salary_currency,
          region: normalizedReq.region || localMatch.region,
          subcity: normalizedReq.subcity || localMatch.subcity,
          woreda: normalizedReq.woreda || localMatch.woreda,
          location_summary: normalizedReq.location_summary || localMatch.location_summary,
          experience_level: normalizedReq.experience_level || localMatch.experience_level,
          preferred_language: normalizedReq.preferred_language || localMatch.preferred_language,
          schedule: normalizedReq.schedule || localMatch.schedule,
          accommodation_provided: normalizedReq.accommodation_provided ?? localMatch.accommodation_provided,
          meals_provided: normalizedReq.meals_provided ?? localMatch.meals_provided,
          notes: normalizedReq.notes || localMatch.notes,
          required_services: normalizedReq.required_services || localMatch.required_services,
          employment_type: normalizedReq.employment_type || localMatch.employment_type,
          // Server status always wins if it's more advanced than local
          // This ensures: household accepts → app immediately shows MATCH_ACCEPTED
          status: (() => {
            const STATUS_ORDER = [
              REQUEST_STATUS.PENDING,
              REQUEST_STATUS.ASSIGNED,
              REQUEST_STATUS.PROPOSAL_SENT,
              REQUEST_STATUS.MATCH_ACCEPTED,
              REQUEST_STATUS.INTERVIEW_SCHEDULED,
              REQUEST_STATUS.CONTRACT_PENDING,
              REQUEST_STATUS.ACTIVE,
              REQUEST_STATUS.COMPLETED,
            ];
            const serverStep = STATUS_ORDER.indexOf(normalizedReq.status);
            const localStep  = STATUS_ORDER.indexOf(localMatch.status);
            // Use whichever is more advanced
            return serverStep >= localStep ? normalizedReq.status : localMatch.status;
          })(),
          agency_id: localMatch.agency_id ?? normalizedReq.agency_id,
          agency_name: localMatch.agency_name ?? normalizedReq.agency_name,
          created_at: localMatch.created_at || normalizedReq.created_at,
          updated_at: localMatch.updated_at || normalizedReq.updated_at,
          proposals: Array.isArray(localMatch.proposals) && localMatch.proposals.length > 0
            ? localMatch.proposals
            : (Array.isArray(normalizedReq.proposals) && normalizedReq.proposals.length > 0
              ? normalizedReq.proposals
              : (normalizedReq.proposal ? [normalizedReq.proposal] : [])),
          proposal: localMatch.proposal || normalizedReq.proposal || null,
        };
      });
      setAvailableRequests(normalized);
      AsyncStorage.setItem('broker_available_requests', JSON.stringify(normalized)).catch(()=>{});
    } else {
      // Server failed — clear stale cache so broker doesn't see old requests
      // Only use cache if it's a network error (offline), not a server error (502)
      if (result.message === 'Network error') {
        try {
          const avail = await AsyncStorage.getItem('broker_available_requests');
          if (avail) setAvailableRequests(JSON.parse(avail));
        } catch (_) {}
      } else {
        // Server error (502, 401, etc.) — clear cache and show empty
        setAvailableRequests([]);
        AsyncStorage.removeItem('broker_available_requests').catch(() => {});
      }
    }
    return result;
  }, [fetchBrokerRequestsServer]);

  /** Submit a request only after Party Service confirms it. */
  const submitJobRequest = useCallback(async (householdId, payload) => {
    const result = await submitJobRequestServer(householdId, payload);
    if (result.success) {
      const r = result.data || {};
      const request = {
        id:            r._id || r.id || generateRequestId(),
        household_id:  householdId,
        job_type:      r.job_type || payload.job_type,
        arrangement:   r.employment_type || r.arrangement || payload.arrangement,
        offered_salary: r.salary_budget || r.offered_salary || payload.offered_salary,
        salary_range:  r.salary_budget ? `${r.salary_budget} ${r.currency || 'ETB'}` : '—',
        status:        REQUEST_STATUS.PENDING,
        location_summary: r.location_summary || payload.location_summary,
        subcity:       r.subcity || payload.subcity,
        region:        r.region || payload.region,
        woreda:        r.woreda || payload.woreda,
        required_services: r.job_types || r.required_services || [payload.job_type].filter(Boolean),
        created_at:    r.created_at || r.createdAt || new Date().toISOString(),
        updated_at:    new Date().toISOString(),
        agency_id:     null,
        agency_name:   null,
        proposal:      null,
      };
      setHouseholdRequests(prev => {
        const existing = prev[householdId] || [];
        const updated  = [request, ...existing];
        AsyncStorage.setItem(`broker_hh_requests_${householdId}`, JSON.stringify(updated)).catch(()=>{});
        return {...prev, [householdId]: updated};
      });
      return request;
    }
    throw new Error(result.message || 'The request was not sent to brokers.');
  }, [submitJobRequestServer]);

  const getRequestById = useCallback((householdId, requestId) => {
    return (householdRequests[householdId] || []).find(r => r.id === requestId) || null;
  }, [householdRequests]);

  // Household: request an interview after accepting a proposal.
  const scheduleInterview = useCallback(async (requestId, _householdId, details = {}) => {
    const scheduledAt = details.scheduled_at || details.scheduledAt;
    if (!scheduledAt) {
      return {success: false, message: 'Select an interview date and time.'};
    }
    const result = await mutateHouseholdRequest(requestId, 'schedule-interview', {
      scheduled_at: scheduledAt,
      location: details.location || '',
      note: details.note || '',
    });
    if (result.success) {
      updateCachedRequest(requestId, {
        status: REQUEST_STATUS.INTERVIEW_SCHEDULED,
        interview: {scheduled_at: scheduledAt, location: details.location || '', note: details.note || ''},
      });
    }
    return result;
  }, [mutateHouseholdRequest, updateCachedRequest]);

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
