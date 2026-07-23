/**
 * ContractContext
 * Manages digital employment contracts compliant with Ethiopian Labor Law.
 */
import React, {createContext, useState, useCallback} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const ContractContext = createContext();

export const CONTRACT_TYPES = [
  {id: 1, name: 'Full-time Domestic Worker'},
  {id: 2, name: 'Part-time / Gig Worker'},
  {id: 3, name: 'Live-in Worker'},
  {id: 4, name: 'Live-out Worker'},
  {id: 5, name: 'Nanny / Childcare'},
  {id: 6, name: 'Elderly Care'},
  {id: 7, name: 'Cook / Catering'},
];

export const CONTRACT_STATUS = {
  DRAFT:     'draft',
  PENDING:   'pending_signature',
  ACTIVE:    'active',
  EXPIRED:   'expired',
  TERMINATED:'terminated',
  DISPUTED:  'disputed',
};

export const generateContractId = () =>
  `CNT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2,6).toUpperCase()}`;

export const ContractProvider = ({children}) => {
  const [contracts, setContracts] = useState({});   // { contractId: contract }
  const [workerContracts, setWorkerContracts] = useState({});  // { workerId: contractId[] }

  const saveContract = useCallback(async (contract) => {
    const id = contract.id || generateContractId();
    const full = {...contract, id, updated_at: new Date().toISOString()};
    setContracts(prev => {
      const updated = {...prev, [id]: full};
      AsyncStorage.setItem('all_contracts', JSON.stringify(updated)).catch(() => {});
      return updated;
    });
    if (contract.worker_id) {
      setWorkerContracts(prev => {
        const existing = prev[contract.worker_id] || [];
        const ids = [...new Set([...existing, id])];
        AsyncStorage.setItem(`contracts_worker_${contract.worker_id}`, JSON.stringify(ids)).catch(() => {});
        return {...prev, [contract.worker_id]: ids};
      });
    }
    return id;
  }, []);

  const getContract = useCallback(id => contracts[id] || null, [contracts]);

  const getWorkerContracts = useCallback(workerId => {
    const ids = workerContracts[workerId] || [];
    return ids.map(id => contracts[id]).filter(Boolean);
  }, [contracts, workerContracts]);

  const updateContractStatus = useCallback(async (contractId, status, extra = {}) => {
    setContracts(prev => {
      const c = prev[contractId];
      if (!c) return prev;
      const updated = {...c, status, ...extra, updated_at: new Date().toISOString()};
      const all = {...prev, [contractId]: updated};
      AsyncStorage.setItem('all_contracts', JSON.stringify(all)).catch(() => {});
      return all;
    });
  }, []);

  const signContract = useCallback(async (contractId, signerType) => {
    setContracts(prev => {
      const c = prev[contractId];
      if (!c) return prev;
      const signatures = {...(c.signatures || {})};
      signatures[signerType] = {signed_at: new Date().toISOString(), signed: true};
      const allSigned = signatures.worker?.signed && signatures.household?.signed;
      const updated = {
        ...c,
        signatures,
        status: allSigned ? CONTRACT_STATUS.ACTIVE : CONTRACT_STATUS.PENDING,
        updated_at: new Date().toISOString(),
      };
      const all = {...prev, [contractId]: updated};
      AsyncStorage.setItem('all_contracts', JSON.stringify(all)).catch(() => {});
      return all;
    });
  }, []);

  const loadContracts = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem('all_contracts');
      if (raw) setContracts(JSON.parse(raw));
    } catch (_) {}
  }, []);

  return (
    <ContractContext.Provider value={{
      contracts,
      saveContract,
      getContract,
      getWorkerContracts,
      updateContractStatus,
      signContract,
      /** POST /contracts/:id/sign — household or worker e-signature */
      submitContractSignature: signContract,
      loadContracts,
      CONTRACT_TYPES,
      CONTRACT_STATUS,
    }}>
      {children}
    </ContractContext.Provider>
  );
};
