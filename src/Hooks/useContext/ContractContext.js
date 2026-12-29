/**
 * ContractContext — digital contracts, e-sign, commission, ratings, disputes
 * Live API: https://party.besewonline.com/contracts/*
 */
import React, {createContext, useState, useCallback, useContext} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {AuthContext} from './AuthContext';
import {PARTY_URL} from '../../config/api';

export const ContractContext = createContext();

const PARTY_BASE = PARTY_URL;

export const CONTRACT_TYPES = [
  {id: 1, name: 'Full-Time Live-In'},
  {id: 2, name: 'Full-Time Live-Out'},
  {id: 3, name: 'Full-Time Nanny / Childcare'},
  {id: 4, name: 'Full-Time Elderly Care'},
  {id: 5, name: 'Full-Time Housemaid / Cook'},
];

export const CONTRACT_STATUS = {
  DRAFT: 'draft',
  PENDING: 'pending_signature',
  ACTIVE: 'active',
  EXPIRED: 'expired',
  TERMINATED: 'terminated',
  DISPUTED: 'disputed',
};

export const generateContractId = () =>
  `CNT-${Date.now().toString(36).toUpperCase()}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;

const normalizeList = data => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.contracts)) return data.contracts;
  if (Array.isArray(data?.items)) return data.items;
  return [];
};

const idOf = c => c?.id || c?._id;

export const ContractProvider = ({children}) => {
  const {userToken} = useContext(AuthContext);
  const [contracts, setContracts] = useState({});
  const [workerContracts, setWorkerContracts] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  const tokenRef = React.useRef(userToken);
  React.useEffect(() => {
    tokenRef.current = userToken;
  }, [userToken]);

  const getToken = useCallback(async () => {
    return tokenRef.current || (await AsyncStorage.getItem('userToken'));
  }, []);

  const authFetch = useCallback(
    async (path, options = {}) => {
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
        return {ok: res.ok, status: res.status, data};
      } catch (e) {
        return {
          ok: false,
          status: 0,
          data: {
            message:
              e?.message === 'Network request failed'
                ? 'No internet on device/emulator. Fix network, then retry.'
                : e?.message || 'Network error',
          },
        };
      }
    },
    [getToken],
  );

  const putContract = useCallback(contract => {
    const id = idOf(contract);
    if (!id) return;
    setContracts(prev => {
      const updated = {...prev, [id]: {...contract, id}};
      AsyncStorage.setItem('all_contracts', JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  }, []);

  const saveContract = useCallback(
    async contract => {
      // Broker create: POST /contracts — households rarely create
      const {ok, data} = await authFetch('/contracts', {
        method: 'POST',
        body: JSON.stringify(contract),
      });
      if (ok) {
        const saved = data?.data || data;
        putContract(saved);
        return idOf(saved);
      }
      throw new Error(data?.message || 'The contract was not created by the server.');
    },
    [authFetch, putContract],
  );

  const getContract = useCallback(id => contracts[id] || null, [contracts]);

  const getWorkerContracts = useCallback(
    workerId => {
      const ids = workerContracts[workerId] || [];
      return ids.map(id => contracts[id]).filter(Boolean);
    },
    [contracts, workerContracts],
  );

  /** GET /contracts/mine */
  const loadContracts = useCallback(async () => {
    setIsLoading(true);
    try {
      const {ok, data} = await authFetch('/contracts/mine');
      if (ok) {
        const list = normalizeList(data);
        const map = {};
        list.forEach(c => {
          const id = idOf(c);
          if (id) map[id] = {...c, id};
        });
        setContracts(map);
        await AsyncStorage.setItem('all_contracts', JSON.stringify(map)).catch(
          () => {},
        );
        return list;
      }
      const raw = await AsyncStorage.getItem('all_contracts');
      if (raw) setContracts(JSON.parse(raw));
      return Object.values(contracts);
    } catch {
      return Object.values(contracts);
    } finally {
      setIsLoading(false);
    }
  }, [authFetch, contracts]);

  /** GET /contracts/:id */
  const fetchContractById = useCallback(
    async contractId => {
      const {ok, data} = await authFetch(
        `/contracts/${encodeURIComponent(contractId)}`,
      );
      if (ok) {
        const c = data?.data || data;
        putContract(c);
        return c;
      }
      return contracts[contractId] || null;
    },
    [authFetch, contracts, putContract],
  );

  const updateContractStatus = useCallback(
    async (contractId, status, extra = {}) => {
      setContracts(prev => {
        const c = prev[contractId];
        if (!c) return prev;
        const updated = {
          ...c,
          status,
          ...extra,
          updated_at: new Date().toISOString(),
        };
        const all = {...prev, [contractId]: updated};
        AsyncStorage.setItem('all_contracts', JSON.stringify(all)).catch(() => {});
        return all;
      });
    },
    [],
  );

  /**
   * POST /contracts/:id/sign
   * Body: { signer: "broker" | "worker" }
   */
  const signContract = useCallback(
    async (contractId, signerType, workerConsentMethod) => {
      // The mobile app is operated by the broker.
      // When signerType is 'household', the broker is countersigning on behalf of the household party,
      // so the API receives 'broker' as the signer value.
      const signer = signerType === 'worker' ? 'worker' : 'broker';
      const body = signer === 'worker'
        ? {signer, worker_consent_method: workerConsentMethod || 'in_person'}
        : {signer};
      const {ok, data} = await authFetch(
        `/contracts/${encodeURIComponent(contractId)}/sign`,
        {method: 'POST', body: JSON.stringify(body)}, 
      );
      if (ok) {
        const c = data?.data || data;
        putContract(c);
        return {success: true, data: c};
      }
      return {success: false, message: data?.message || 'The signature was not recorded by the server.'};
    },
    [authFetch, putContract],
  );

  const submitContractSignature = signContract;

  /** POST /contracts/:id/commission/pay */
  const payCommission = useCallback(
    async (contractId, {provider = 'Telebirr', amount} = {}) => {
      const {ok, data} = await authFetch(
        `/contracts/${encodeURIComponent(contractId)}/commission/pay`,
        {
          method: 'POST',
          body: JSON.stringify({provider, amount}),
        },
      );
      if (ok) {
        const c = data?.data || data;
        putContract(c);
        return {success: true, data: c, payment_ref: c?.payment_ref || data?.payment_ref};
      }
      return {success: false, message: data?.message || 'Payment failed'};
    },
    [authFetch, putContract],
  );

  /** POST /contracts/:id/ratings */
  const submitContractRating = useCallback(
    async (contractId, ratings) => {
      const {ok, data} = await authFetch(
        `/contracts/${encodeURIComponent(contractId)}/ratings`,
        {method: 'POST', body: JSON.stringify(ratings)},
      );
      return ok
        ? {success: true, data}
        : {success: false, message: data?.message || 'Rating failed'};
    },
    [authFetch],
  );

  /** POST /contracts/:id/disputes */
  const terminateContract = useCallback(
    async (contractId, termination) => {
      const {ok, data} = await authFetch(
        `/contracts/${encodeURIComponent(contractId)}/terminate`,
        {method: 'POST', body: JSON.stringify(termination)},
      );
      if (ok) {
        const contract = data?.data || data;
        putContract(contract);
        return {success: true, data: contract};
      }
      return {success: false, message: data?.message || 'Contract termination failed'};
    },
    [authFetch, putContract],
  );

  /** Household records a direct bank/Telebirr/CBE Birr salary payment; this is never a payout instruction. */
  const recordSalaryReceipt = useCallback(
    async (contractId, receipt) => {
      const {ok, data} = await authFetch(
        `/contracts/${encodeURIComponent(contractId)}/salary-receipts`,
        {method: 'POST', body: JSON.stringify(receipt)},
      );
      if (ok) {
        const contract = data?.data || data;
        putContract(contract);
        return {success: true, data: contract};
      }
      return {success: false, message: data?.message || 'Salary receipt could not be recorded'};
    },
    [authFetch, putContract],
  );

  const brokerDisputeAction = useCallback(
    async (contractId, disputeId, action) => {
      const {ok, data} = await authFetch(
        `/contracts/${encodeURIComponent(contractId)}/disputes/${encodeURIComponent(disputeId)}/broker-actions`,
        {method: 'POST', body: JSON.stringify(action)},
      );
      return ok ? {success: true, data: data?.data || data} : {success: false, message: data?.message || 'Broker mediation action failed'};
    },
    [authFetch],
  );

  const householdDisputeDecision = useCallback(
    async (contractId, disputeId, decision) => {
      const {ok, data} = await authFetch(
        `/contracts/${encodeURIComponent(contractId)}/disputes/${encodeURIComponent(disputeId)}/household-decision`,
        {method: 'POST', body: JSON.stringify(decision)},
      );
      return ok ? {success: true, data: data?.data || data} : {success: false, message: data?.message || 'Dispute decision failed'};
    },
    [authFetch],
  );

  const submitContractDispute = useCallback(
    async (contractId, dispute) => {
      const {ok, data} = await authFetch(
        `/contracts/${encodeURIComponent(contractId)}/disputes`,
        {method: 'POST', body: JSON.stringify(dispute)},
      );
      if (ok) {
        await updateContractStatus(contractId, CONTRACT_STATUS.DISPUTED);
        return {success: true, data};
      }
      return {success: false, message: data?.message || 'Dispute failed'};
    },
    [authFetch, updateContractStatus],
  );

  return (
    <ContractContext.Provider
      value={{
        contracts,
        saveContract,
        authFetch,
        getContract,
        getWorkerContracts,
        updateContractStatus,
        signContract,
        submitContractSignature,
        payCommission,
        recordSalaryReceipt,
        brokerDisputeAction,
        householdDisputeDecision,
        terminateContract,
        submitContractRating,
        submitContractDispute,
        fetchContractById,
        loadContracts,
        isLoading,
        CONTRACT_TYPES,
        CONTRACT_STATUS,
      }}>
      {children}
    </ContractContext.Provider>
  );
};
