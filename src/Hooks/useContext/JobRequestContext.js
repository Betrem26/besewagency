/**
 * JobRequestContext
 * Manages household job requests through the Agency-Brokerage model.
 * Business Rule: Households NEVER access candidates directly.
 * All matching goes through licensed Agents/Brokers.
 */
import React, {createContext, useState, useCallback} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const JobRequestContext = createContext();

export const REQUEST_STATUS = {
  PENDING:          'pending',           // Waiting for agency to pick up
  ASSIGNED:         'assigned_to_agency', // Agency claimed this request
  PROPOSAL_SENT:    'proposal_received',  // Agency sent anonymized worker proposal
  MATCH_ACCEPTED:   'match_accepted',     // Household approved proposal
  INTERVIEW_SCHEDULED: 'interview_scheduled', // Household requested an interview
  CONTRACT_PENDING: 'contract_pending',   // Awaiting contract signing
  ACTIVE:           'active',            // Worker placed, contract signed
  COMPLETED:        'completed',
  CANCELLED:        'cancelled',
};

export const STATUS_META = {
  [REQUEST_STATUS.PENDING]:          {label:'Pending',             color:'#9E9E9E', bg:'#F5F5F5', icon:'clock-outline',             step:1},
  [REQUEST_STATUS.ASSIGNED]:         {label:'Assigned to Agency',  color:'#FF9800', bg:'#FFF3E0', icon:'briefcase-check-outline',   step:2},
  [REQUEST_STATUS.PROPOSAL_SENT]:    {label:'Proposal Received',   color:'#3680E1', bg:'#E3F2FD', icon:'account-check-outline',     step:3},
  [REQUEST_STATUS.MATCH_ACCEPTED]:   {label:'Match Accepted',      color:'#9C27B0', bg:'#F3E5F5', icon:'handshake-outline',         step:4},
  [REQUEST_STATUS.INTERVIEW_SCHEDULED]: {label:'Interview Scheduled', color:'#FF9800', bg:'#FFF3E0', icon:'calendar-clock',         step:5},
  [REQUEST_STATUS.CONTRACT_PENDING]: {label:'Contract Pending',    color:'#E91E63', bg:'#FCE4EC', icon:'file-sign',                 step:6},
  [REQUEST_STATUS.ACTIVE]:           {label:'Active',              color:'#4CAF50', bg:'#E8F5E9', icon:'check-circle-outline',      step:6},
  [REQUEST_STATUS.COMPLETED]:        {label:'Completed',           color:'#607D8B', bg:'#ECEFF1', icon:'flag-checkered',            step:7},
  [REQUEST_STATUS.CANCELLED]:        {label:'Cancelled',           color:'#F44336', bg:'#FFEBEE', icon:'close-circle-outline',      step:0},
};

export const JOB_TYPES = [
  {id:1, name:'Housemaid / General Help'},
  {id:2, name:'Nanny / Childcare'},
  {id:3, name:'Cook / Chef'},
  {id:4, name:'Elderly Care'},
  {id:5, name:'Driver'},
  {id:6, name:'Gardener'},
  {id:7, name:'Security Guard'},
  {id:8, name:'Cleaner'},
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

const generateRequestId = () =>
  `JR-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2,5).toUpperCase()}`;

export const JobRequestProvider = ({children}) => {
  // household requests: { [householdId]: JobRequest[] }
  const [householdRequests, setHouseholdRequests] = useState({});
  // available requests for agents: JobRequest[]
  const [availableRequests, setAvailableRequests] = useState([]);

  const syncHouseholdRequests = useCallback((householdId, requests) => {
    setHouseholdRequests(prev => {
      const updated = {...prev, [householdId]: requests};
      AsyncStorage.setItem(`job_requests_${householdId}`, JSON.stringify(requests)).catch(() => {});
      return updated;
    });
  }, []);

  const syncAvailableRequests = useCallback((requests) => {
    setAvailableRequests(requests);
    AsyncStorage.setItem('available_job_requests', JSON.stringify(requests)).catch(() => {});
  }, []);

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
    const updateRequest = (req) => req.id === requestId
      ? {...req, status: REQUEST_STATUS.ASSIGNED, agency_id: agentId,
          agency_name: agencyName, updated_at: new Date().toISOString()}
      : req;

    setAvailableRequests(prev => prev.map(updateRequest));
    setHouseholdRequests(prev => {
      const updated = {};
      Object.keys(prev).forEach(hhId => {
        updated[hhId] = prev[hhId].map(updateRequest);
        AsyncStorage.setItem(`job_requests_${hhId}`, JSON.stringify(updated[hhId])).catch(()=>{});
      });
      return updated;
    });
  }, []);

  // ── Agent: Send anonymized proposal to household ─────────────────────────
  // IMPORTANT: proposal contains NO direct contact info — only Trust Score,
  // verification status, experience summary, and a reference code.
  const sendProposal = useCallback(async (requestId, proposal) => {
    const safeProposal = {
      reference_code:       proposal.reference_code,       // e.g. "CAND-AB123"
      job_type:             proposal.job_type,
      experience_summary:   proposal.experience_summary,   // "3 years housekeeping"
      trust_score:          proposal.trust_score,
      trust_tier:           proposal.trust_tier,
      id_verified:          proposal.id_verified,
      health_verified:      proposal.health_verified,
      tb_tested:            proposal.tb_tested,
      languages:            proposal.languages,
      // ⛔ NO: name, phone, address, photo — these are agent-only
      proposed_salary:      proposal.proposed_salary,
      proposed_start_date:  proposal.proposed_start_date,
      agent_note:           proposal.agent_note,
      sent_at:              new Date().toISOString(),
    };

    const updateRequest = (req) => req.id === requestId
      ? {...req, status: REQUEST_STATUS.PROPOSAL_SENT,
          proposal: safeProposal, updated_at: new Date().toISOString()}
      : req;

    setAvailableRequests(prev => prev.map(updateRequest));
    setHouseholdRequests(prev => {
      const updated = {};
      Object.keys(prev).forEach(hhId => {
        updated[hhId] = prev[hhId].map(updateRequest);
        AsyncStorage.setItem(`job_requests_${hhId}`, JSON.stringify(updated[hhId])).catch(()=>{});
      });
      return updated;
    });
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

  // ── Household: Schedule interview after acceptance ─────────────────────
  const scheduleInterview = useCallback(async (requestId, householdId, interview) => {
    const updateRequest = (req) => req.id === requestId
      ? {...req, status: REQUEST_STATUS.INTERVIEW_SCHEDULED, interview, updated_at: new Date().toISOString()}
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

  const getRequestById = useCallback((householdId, requestId) => {
    const list = householdRequests[householdId] || [];
    return list.find(req => req.id === requestId) || null;
  }, [householdRequests]);

  const fetchHouseholdRequests = useCallback(async (householdId) => {
    try {
      const raw = await AsyncStorage.getItem(`job_requests_${householdId}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        syncHouseholdRequests(householdId, parsed);
      }
    } catch (_) {}
  }, [syncHouseholdRequests]);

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

  return (
    <JobRequestContext.Provider value={{
      postJobRequest,
      claimRequest,
      sendProposal,
      acceptProposal,
      rejectProposal,
      updateRequestStatus,
      getBrokerRequests,
      loadRequests,
      getHouseholdRequests,
      getRequestById,
      fetchHouseholdRequests,
      scheduleInterview,
      availableRequests,
      REQUEST_STATUS,
      STATUS_META,
      JOB_TYPES,
      ARRANGEMENT_TYPES,
      EXPERIENCE_LEVELS,
      LANGUAGE_OPTIONS,
    }}>
      {children}
    </JobRequestContext.Provider>
  );
};
