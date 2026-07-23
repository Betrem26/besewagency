/**
 * JobRequestContext
 * Agency-Brokerage model: Households NEVER browse candidates directly.
 */
import React, {createContext, useState, useCallback} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const JobRequestContext = createContext();

export const REQUEST_STATUS = {
  PENDING:            'pending',
  ASSIGNED:           'assigned_to_agency',
  PROPOSAL_SENT:      'proposal_received',
  MATCH_ACCEPTED:     'match_accepted',
  INTERVIEW_SCHEDULED:'interview_scheduled',
  CONTRACT_PENDING:   'contract_pending',
  ACTIVE:             'active',
  COMPLETED:          'completed',
  CANCELLED:          'cancelled',
};

export const STATUS_META = {
  [REQUEST_STATUS.PENDING]:             {label:'Pending',            color:'#9E9E9E', bg:'#F5F5F5', icon:'clock-outline',           step:1},
  [REQUEST_STATUS.ASSIGNED]:            {label:'With Agency',        color:'#FF9800', bg:'#FFF3E0', icon:'briefcase-check-outline', step:2},
  [REQUEST_STATUS.PROPOSAL_SENT]:       {label:'Proposal Received',  color:'#3680E1', bg:'#E3F2FD', icon:'account-check-outline',   step:3},
  [REQUEST_STATUS.MATCH_ACCEPTED]:      {label:'Match Accepted',     color:'#9C27B0', bg:'#F3E5F5', icon:'handshake-outline',       step:4},
  [REQUEST_STATUS.INTERVIEW_SCHEDULED]: {label:'Interview Scheduled',color:'#00897B', bg:'#E0F2F1', icon:'calendar-clock',          step:5},
  [REQUEST_STATUS.CONTRACT_PENDING]:    {label:'Contract Pending',   color:'#E91E63', bg:'#FCE4EC', icon:'file-document-outline',   step:6},
  [REQUEST_STATUS.ACTIVE]:              {label:'Contract Active',    color:'#4CAF50', bg:'#E8F5E9', icon:'check-circle-outline',    step:7},
  [REQUEST_STATUS.COMPLETED]:           {label:'Completed',          color:'#607D8B', bg:'#ECEFF1', icon:'flag-checkered',          step:8},
  [REQUEST_STATUS.CANCELLED]:           {label:'Cancelled',          color:'#F44336', bg:'#FFEBEE', icon:'close-circle-outline',    step:0},
};

/** Primary roles for Ethiopian household market */
export const JOB_TYPES = [
  {id:1, name:'Housemaid',        icon:'broom'},
  {id:2, name:'Nanny',            icon:'baby-face-outline'},
  {id:3, name:'Cook',             icon:'chef-hat'},
  {id:4, name:'Elderly Care',     icon:'human-cane'},
  {id:5, name:'Driver',           icon:'car-outline'},
  {id:6, name:'Gardener',         icon:'flower-outline'},
  {id:7, name:'Security Guard',   icon:'shield-account-outline'},
  {id:8, name:'Cleaner',          icon:'spray-bottle'},
];

export const ARRANGEMENT_TYPES = [
  {id:1, name:'Live-in',          desc:'Worker resides at your home'},
  {id:2, name:'Live-out (Daily)', desc:'Commutes daily'},
  {id:3, name:'Part-time',        desc:'Fewer than 5 days / week'},
  {id:4, name:'Full-time',        desc:'Full working week, live-out'},
];

export const WORKING_DAYS = [
  'Mon','Tue','Wed','Thu','Fri','Sat','Sun',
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
  'Addis Ketema','Akaky Kaliti','Arada','Bole','Gullele',
  'Kirkos','Kolfe Keranio','Lideta','Nifas Silk-Lafto','Yeka',
];

const generateRequestId = () =>
  `JR-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2,5).toUpperCase()}`;

const persistHh = (hhId, list) =>
  AsyncStorage.setItem(`job_requests_${hhId}`, JSON.stringify(list)).catch(() => {});

const persistAvail = (list) =>
  AsyncStorage.setItem('available_job_requests', JSON.stringify(list)).catch(() => {});

export const JobRequestProvider = ({children}) => {
  const [householdRequests, setHouseholdRequests] = useState({});
  const [availableRequests, setAvailableRequests] = useState([]);

  const mapAll = useCallback((updater) => {
    setAvailableRequests(prev => {
      const updated = prev.map(updater);
      persistAvail(updated);
      return updated;
    });
    setHouseholdRequests(prev => {
      const next = {};
      Object.keys(prev).forEach(hhId => {
        next[hhId] = prev[hhId].map(updater);
        persistHh(hhId, next[hhId]);
      });
      return next;
    });
  }, []);

  /** POST /household-requests */
  const postJobRequest = useCallback(async (householdId, requestData) => {
    const request = {
      id: generateRequestId(),
      household_id: householdId,
      ...requestData,
      status: REQUEST_STATUS.PENDING,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      agency_id: null,
      agency_name: null,
      proposal: null,
      interview: null,
    };

    setHouseholdRequests(prev => {
      const existing = prev[householdId] || [];
      const updated = [request, ...existing];
      persistHh(householdId, updated);
      return {...prev, [householdId]: updated};
    });
    setAvailableRequests(prev => {
      const updated = [request, ...prev];
      persistAvail(updated);
      return updated;
    });
    return request;
  }, []);

  const submitJobRequest = postJobRequest;

  const claimRequest = useCallback(async (requestId, agentId, agencyName) => {
    mapAll(req =>
      req.id === requestId
        ? {
            ...req,
            status: REQUEST_STATUS.ASSIGNED,
            agency_id: agentId,
            agency_name: agencyName,
            updated_at: new Date().toISOString(),
          }
        : req,
    );
  }, [mapAll]);

  const sendProposal = useCallback(async (requestId, proposal) => {
    const safeProposal = {
      id: proposal.id || `PROP-${Date.now().toString(36).toUpperCase()}`,
      reference_code: proposal.reference_code,
      job_type: proposal.job_type,
      experience_summary: proposal.experience_summary,
      trust_score: proposal.trust_score || 0,
      trust_tier: proposal.trust_tier || 'Bronze',
      id_verified: !!proposal.id_verified,
      health_verified: !!proposal.health_verified,
      tb_tested: !!proposal.tb_tested,
      languages: proposal.languages || [],
      employer_rating: proposal.employer_rating || 0,
      proposed_salary: proposal.proposed_salary,
      proposed_start_date: proposal.proposed_start_date,
      agent_note: proposal.agent_note || '',
      sent_at: new Date().toISOString(),
      // NO name, phone, address, photo
    };
    mapAll(req =>
      req.id === requestId
        ? {
            ...req,
            status: REQUEST_STATUS.PROPOSAL_SENT,
            proposal: safeProposal,
            updated_at: new Date().toISOString(),
          }
        : req,
    );
  }, [mapAll]);

  /** POST /household-requests/:id/accept-proposal */
  const acceptProposal = useCallback(async (requestId, householdId) => {
    setHouseholdRequests(prev => {
      const requests = (prev[householdId] || []).map(req =>
        req.id === requestId
          ? {...req, status: REQUEST_STATUS.MATCH_ACCEPTED, updated_at: new Date().toISOString()}
          : req,
      );
      persistHh(householdId, requests);
      return {...prev, [householdId]: requests};
    });
    setAvailableRequests(prev => {
      const updated = prev.map(req =>
        req.id === requestId
          ? {...req, status: REQUEST_STATUS.MATCH_ACCEPTED, updated_at: new Date().toISOString()}
          : req,
      );
      persistAvail(updated);
      return updated;
    });
  }, []);

  const rejectProposal = useCallback(async (requestId, householdId) => {
    setHouseholdRequests(prev => {
      const requests = (prev[householdId] || []).map(req =>
        req.id === requestId
          ? {
              ...req,
              status: REQUEST_STATUS.ASSIGNED,
              proposal: null,
              updated_at: new Date().toISOString(),
            }
          : req,
      );
      persistHh(householdId, requests);
      return {...prev, [householdId]: requests};
    });
    setAvailableRequests(prev => {
      const updated = prev.map(req =>
        req.id === requestId
          ? {
              ...req,
              status: REQUEST_STATUS.ASSIGNED,
              proposal: null,
              updated_at: new Date().toISOString(),
            }
          : req,
      );
      persistAvail(updated);
      return updated;
    });
  }, []);

  /** Update a single request status across household + available pools */
  const updateRequestStatus = useCallback(async (requestId, status, extra = {}) => {
    mapAll(req =>
      req.id === requestId
        ? {...req, status, ...extra, updated_at: new Date().toISOString()}
        : req,
    );
  }, [mapAll]);

  const scheduleInterview = useCallback(async (requestId, householdId, interview) => {
    const payload = {
      scheduled_at: interview?.scheduled_at || new Date().toISOString(),
      location: interview?.location || 'Via licensed broker',
      note: interview?.note || 'Broker will coordinate the meeting.',
    };
    setHouseholdRequests(prev => {
      const requests = (prev[householdId] || []).map(req =>
        req.id === requestId
          ? {
              ...req,
              status: REQUEST_STATUS.INTERVIEW_SCHEDULED,
              interview: payload,
              updated_at: new Date().toISOString(),
            }
          : req,
      );
      persistHh(householdId, requests);
      return {...prev, [householdId]: requests};
    });
    setAvailableRequests(prev => {
      const updated = prev.map(req =>
        req.id === requestId
          ? {
              ...req,
              status: REQUEST_STATUS.INTERVIEW_SCHEDULED,
              interview: payload,
              updated_at: new Date().toISOString(),
            }
          : req,
      );
      persistAvail(updated);
      return updated;
    });
  }, []);

  /** GET /household-requests/:household_id */
  const fetchHouseholdRequests = useCallback(async (householdId) => {
    try {
      const raw = await AsyncStorage.getItem(`job_requests_${householdId}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        setHouseholdRequests(prev => ({...prev, [householdId]: parsed}));
        return parsed;
      }
      const avail = await AsyncStorage.getItem('available_job_requests');
      if (avail) setAvailableRequests(JSON.parse(avail));
      return [];
    } catch {
      return [];
    }
  }, []);

  const loadRequests = fetchHouseholdRequests;

  const getHouseholdRequests = useCallback(
    (householdId) => householdRequests[householdId] || [],
    [householdRequests],
  );

  const getRequestById = useCallback(
    (householdId, requestId) =>
      (householdRequests[householdId] || []).find(r => r.id === requestId) || null,
    [householdRequests],
  );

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
        fetchHouseholdRequests,
        getHouseholdRequests,
        getRequestById,
        availableRequests,
        REQUEST_STATUS,
        STATUS_META,
        JOB_TYPES,
        ARRANGEMENT_TYPES,
        WORKING_DAYS,
        EXPERIENCE_LEVELS,
        LANGUAGE_OPTIONS,
        ADDIS_SUBCITIES,
      }}>
      {children}
    </JobRequestContext.Provider>
  );
};
