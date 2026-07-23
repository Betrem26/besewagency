/**
 * BrokerContext — Licensed broker operations
 * Commissions (10% first month), dispute mediation, notifications, placement stats
 */
import React, {createContext, useCallback, useContext, useState} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {JobRequestContext, REQUEST_STATUS} from './JobRequestContext';

export const BrokerContext = createContext();

const COMMISSION_RATE = 0.10;

const parseSalary = (salaryStr) => {
  if (!salaryStr) return 0;
  const n = parseInt(String(salaryStr).replace(/[^\d]/g, ''), 10);
  return Number.isFinite(n) ? n : 0;
};

export const BrokerProvider = ({children}) => {
  const {availableRequests, updateRequestStatus} = useContext(JobRequestContext);
  const [commissions, setCommissions] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [disputes, setDisputes] = useState([]);

  const storageKey = (brokerId, type) => `broker_${type}_${brokerId || 'demo'}`;

  const getBrokerRequests = useCallback((brokerId) => {
    return availableRequests.filter(r => r.agency_id === brokerId);
  }, [availableRequests]);

  const getBrokerStats = useCallback((brokerId, candidateCount = 0) => {
    const mine = getBrokerRequests(brokerId);
    const open = availableRequests.filter(r => r.status === REQUEST_STATUS.PENDING).length;
    const pendingProposals = mine.filter(r => r.status === REQUEST_STATUS.PROPOSAL_SENT).length;
    const activePlacements = mine.filter(r =>
      [REQUEST_STATUS.MATCH_ACCEPTED, REQUEST_STATUS.CONTRACT_PENDING, REQUEST_STATUS.ACTIVE].includes(r.status),
    ).length;
    const monthTotal = commissions
      .filter(c => c.broker_id === brokerId && c.status !== 'cancelled')
      .reduce((sum, c) => sum + (c.amount || 0), 0);

    return {
      open_requests: open,
      my_candidates: candidateCount,
      active_placements: activePlacements,
      pending_proposals: pendingProposals,
      commission_month: monthTotal,
    };
  }, [availableRequests, commissions, getBrokerRequests]);

  const loadCommissions = useCallback(async (brokerId) => {
    try {
      const raw = await AsyncStorage.getItem(storageKey(brokerId, 'commissions'));
      if (raw) setCommissions(JSON.parse(raw));
    } catch (_) {}
  }, []);

  const recordCommission = useCallback(async (brokerId, request) => {
    const salary = parseSalary(request?.proposal?.proposed_salary);
    if (!salary) return null;

    const entry = {
      id: `COM-${Date.now().toString(36).toUpperCase()}`,
      broker_id: brokerId,
      request_id: request.id,
      reference_code: request.proposal?.reference_code,
      household_name: request.household_name || 'Household',
      job_type: request.job_type,
      salary,
      amount: Math.round(salary * COMMISSION_RATE),
      rate: '10%',
      status: request.status === REQUEST_STATUS.ACTIVE ? 'paid' : 'pending',
      created_at: new Date().toISOString(),
    };

    setCommissions(prev => {
      const exists = prev.find(c => c.request_id === request.id);
      const updated = exists
        ? prev.map(c => c.request_id === request.id ? {...c, ...entry} : c)
        : [entry, ...prev];
      AsyncStorage.setItem(storageKey(brokerId, 'commissions'), JSON.stringify(updated)).catch(() => {});
      return updated;
    });

    return entry;
  }, []);

  const loadNotifications = useCallback(async (brokerId) => {
    try {
      const raw = await AsyncStorage.getItem(storageKey(brokerId, 'notifications'));
      if (raw) setNotifications(JSON.parse(raw));
    } catch (_) {}
  }, []);

  const addNotification = useCallback(async (brokerId, notification) => {
    const item = {
      id: `NTF-${Date.now().toString(36).toUpperCase()}`,
      read: false,
      created_at: new Date().toISOString(),
      ...notification,
    };
    setNotifications(prev => {
      const updated = [item, ...prev].slice(0, 50);
      AsyncStorage.setItem(storageKey(brokerId, 'notifications'), JSON.stringify(updated)).catch(() => {});
      return updated;
    });
    return item;
  }, []);

  const markNotificationRead = useCallback(async (brokerId, notificationId) => {
    setNotifications(prev => {
      const updated = prev.map(n => n.id === notificationId ? {...n, read: true} : n);
      AsyncStorage.setItem(storageKey(brokerId, 'notifications'), JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  }, []);

  const loadDisputes = useCallback(async () => {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const disputeKeys = keys.filter(k => k.startsWith('dispute_'));
      const items = await AsyncStorage.multiGet(disputeKeys);
      const parsed = items
        .map(([, v]) => { try { return JSON.parse(v); } catch { return null; } })
        .filter(Boolean)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      setDisputes(parsed);
    } catch (_) {}
  }, []);

  const resolveDispute = useCallback(async (disputeId, resolution, brokerNotes) => {
    try {
      const raw = await AsyncStorage.getItem(`dispute_${disputeId}`);
      if (!raw) return {success: false};
      const dispute = JSON.parse(raw);
      const updated = {
        ...dispute,
        status: 'resolved',
        stage: 2,
        resolution,
        broker_notes: brokerNotes,
        resolved_at: new Date().toISOString(),
      };
      await AsyncStorage.setItem(`dispute_${disputeId}`, JSON.stringify(updated));
      setDisputes(prev => prev.map(d => d.id === disputeId ? updated : d));
      return {success: true, data: updated};
    } catch {
      return {success: false};
    }
  }, []);

  const escalateDispute = useCallback(async (disputeId, reason) => {
    try {
      const raw = await AsyncStorage.getItem(`dispute_${disputeId}`);
      if (!raw) return {success: false};
      const dispute = JSON.parse(raw);
      const updated = {
        ...dispute,
        status: 'escalated',
        stage: 3,
        escalation_reason: reason,
        escalated_at: new Date().toISOString(),
      };
      await AsyncStorage.setItem(`dispute_${disputeId}`, JSON.stringify(updated));
      setDisputes(prev => prev.map(d => d.id === disputeId ? updated : d));
      return {success: true, data: updated};
    } catch {
      return {success: false};
    }
  }, []);

  const initiateContract = useCallback(async (requestId) => {
    await updateRequestStatus(requestId, REQUEST_STATUS.CONTRACT_PENDING);
  }, [updateRequestStatus]);

  const markPlacementActive = useCallback(async (brokerId, requestId) => {
    await updateRequestStatus(requestId, REQUEST_STATUS.ACTIVE);
    const request = availableRequests.find(r => r.id === requestId);
    if (request) await recordCommission(brokerId, {...request, status: REQUEST_STATUS.ACTIVE});
  }, [updateRequestStatus, availableRequests, recordCommission]);

  const getCommissionsForBroker = useCallback(
    (brokerId) => commissions.filter(c => c.broker_id === brokerId),
    [commissions],
  );

  const getOpenDisputes = useCallback(
    () => disputes.filter(d => d.status === 'open' || d.status === 'mediation'),
    [disputes],
  );

  return (
    <BrokerContext.Provider value={{
      COMMISSION_RATE,
      getBrokerRequests,
      getBrokerStats,
      loadCommissions,
      recordCommission,
      getCommissionsForBroker,
      commissions,
      loadNotifications,
      addNotification,
      markNotificationRead,
      notifications,
      loadDisputes,
      resolveDispute,
      escalateDispute,
      disputes,
      getOpenDisputes,
      initiateContract,
      markPlacementActive,
      parseSalary,
    }}>
      {children}
    </BrokerContext.Provider>
  );
};
