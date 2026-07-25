/**
 * FeedbackContext — Account Service API
 * Docs: https://account.besewonline.com/api-docs#/
 *
 * POST /account-feedback          CreateAccountFeedbackDto
 * GET  /account-feedback/{accountId}
 * GET  /account-feedback/myfeedbacks
 * GET  /account-feedback/trust-rating/{accountId}
 *
 * Household rates a placed worker → feedback targets the broker/agency accountId
 * so the broker can retrieve it with GET /account-feedback/{theirAccountId}.
 */
import React, {createContext, useCallback, useState} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const FeedbackContext = createContext();

const ACCOUNT_BASE =
  'https://account.besewonline.com';
const LOCAL_WORKER_PREFIX = 'feedback_worker_';
const LOCAL_BROKER_INBOX = 'feedback_broker_inbox';

export const calcAverageRating = (feedbacks = []) => {
  if (!feedbacks.length) return 0;
  const sum = feedbacks.reduce(
    (acc, f) =>
      acc + Number(f.overall_rating ?? f.overall ?? f.rating ?? 0),
    0,
  );
  return parseFloat((sum / feedbacks.length).toFixed(1));
};

export const calcTrustImpact = feedback => {
  let delta = 0;
  const r = Number(feedback.overall_rating ?? feedback.overall ?? feedback.rating ?? 0);
  if (r >= 5) delta += 2;
  else if (r >= 4) delta += 1;
  else if (r <= 2) delta -= 2;
  else if (r <= 1) delta -= 3;
  if (feedback.would_recommend === true) delta += 1;
  if (feedback.would_recommend === false) delta -= 2;
  if (feedback.dispute_filed) delta -= 5;
  return delta;
};

const mapApiFeedback = (item = {}) => ({
  id: item.feedbackId || item.id || `fb_${Date.now()}`,
  feedbackId: item.feedbackId,
  account_id: item.accountId,
  party_id: item.partyId,
  household_id: item.partyId,
  household_name: item.badgeName || item.household_name || 'Household',
  worker_name: item.worker_name || null,
  overall_rating: Number(item.rating ?? item.overall_rating ?? 0),
  overall: Number(item.rating ?? item.overall_rating ?? 0),
  rating: Number(item.rating ?? 0),
  written_feedback: item.comment || '',
  comment: item.comment || '',
  feedbackType: item.feedbackType || 'review',
  tags: item.tags || [],
  submitted_at: item.createdAt || item.submitted_at || new Date().toISOString(),
  badge: item.badge,
  badgeName: item.badgeName,
  ethicalPremiumBadgeLevel: item.ethicalPremiumBadgeLevel,
  visible_to_broker: true,
  type: 'household_to_worker',
  source: 'account_api',
});

export const FeedbackProvider = ({children}) => {
  const [workerFeedbacks, setWorkerFeedbacks] = useState({});
  const [householdFeedbacks, setHouseholdFeedbacks] = useState({});
  const [brokerInbox, setBrokerInbox] = useState([]);

  const getToken = async () =>
    (await AsyncStorage.getItem('userToken')) || null;

  const authFetch = useCallback(async (path, options = {}) => {
    const token = await getToken();
    if (!token) {
      return {
        ok: false,
        status: 401,
        data: {message: 'Sign in required to sync feedback with Account API.'},
      };
    }
    try {
      const res = await fetch(`${ACCOUNT_BASE}${path}`, {
        ...options,
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          ...(options.headers || {}),
        },
      });
      let data = {};
      try {
        data = await res.json();
      } catch {
        data = {};
      }
      return {ok: res.ok, status: res.status, data};
    } catch (e) {
      return {
        ok: false,
        status: 0,
        data: {message: e?.message || 'Network error'},
      };
    }
  }, []);

  const cacheLocalWorker = async (workerId, entry) => {
    const key = `${LOCAL_WORKER_PREFIX}${workerId}`;
    try {
      const raw = await AsyncStorage.getItem(key);
      const list = raw ? JSON.parse(raw) : [];
      const updated = [...(Array.isArray(list) ? list : []), entry];
      await AsyncStorage.setItem(key, JSON.stringify(updated));
      setWorkerFeedbacks(p => ({...p, [workerId]: updated}));
      return updated;
    } catch {
      setWorkerFeedbacks(p => {
        const existing = p[workerId] || [];
        return {...p, [workerId]: [...existing, entry]};
      });
      return [entry];
    }
  };

  const cacheLocalInbox = async entry => {
    try {
      const raw = await AsyncStorage.getItem(LOCAL_BROKER_INBOX);
      const list = raw ? JSON.parse(raw) : [];
      const updated = [...(Array.isArray(list) ? list : []), entry];
      await AsyncStorage.setItem(LOCAL_BROKER_INBOX, JSON.stringify(updated));
      setBrokerInbox(updated);
      return updated;
    } catch {
      setBrokerInbox(p => [...p, entry]);
      return [entry];
    }
  };

  const loadFeedbacks = useCallback(async (id, type = 'worker') => {
    try {
      const key =
        type === 'worker'
          ? `${LOCAL_WORKER_PREFIX}${id}`
          : `feedback_household_${id}`;
      const raw = await AsyncStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (type === 'worker') {
          setWorkerFeedbacks(p => ({...p, [id]: parsed}));
        } else {
          setHouseholdFeedbacks(p => ({...p, [id]: parsed}));
        }
      }
    } catch (_) {}
  }, []);

  /**
   * Load feedback received by a broker/agency account.
   * GET /account-feedback/{accountId}
   */
  const loadBrokerInbox = useCallback(
    async brokerAccountId => {
      if (brokerAccountId) {
        const {ok, data} = await authFetch(
          `/account-feedback/${encodeURIComponent(brokerAccountId)}`,
        );
        if (ok) {
          const list = Array.isArray(data)
            ? data.map(mapApiFeedback)
            : Array.isArray(data?.data)
              ? data.data.map(mapApiFeedback)
              : [];
          setBrokerInbox(list);
          await AsyncStorage.setItem(
            LOCAL_BROKER_INBOX,
            JSON.stringify(list),
          ).catch(() => {});
          return list;
        }
      }
      // Fallback local cache
      try {
        const raw = await AsyncStorage.getItem(LOCAL_BROKER_INBOX);
        const list = raw ? JSON.parse(raw) : [];
        const arr = Array.isArray(list) ? list : [];
        setBrokerInbox(arr);
        return arr;
      } catch {
        setBrokerInbox([]);
        return [];
      }
    },
    [authFetch],
  );

  /** GET /account-feedback/myfeedbacks */
  const loadMyFeedbacks = useCallback(async () => {
    const {ok, data} = await authFetch('/account-feedback/myfeedbacks');
    if (!ok) {
      return {
        success: false,
        message: data?.message || 'Could not load your feedbacks',
        data: [],
      };
    }
    const list = Array.isArray(data)
      ? data.map(mapApiFeedback)
      : Array.isArray(data?.data)
        ? data.data.map(mapApiFeedback)
        : [];
    return {success: true, data: list};
  }, [authFetch]);

  /** GET /account-feedback/trust-rating/{accountId} */
  const getTrustRating = useCallback(
    async accountId => {
      if (!accountId) {
        return {success: false, message: 'accountId required'};
      }
      const {ok, data} = await authFetch(
        `/account-feedback/trust-rating/${encodeURIComponent(accountId)}`,
      );
      return ok
        ? {success: true, data}
        : {success: false, message: data?.message || 'Trust rating failed', data};
    },
    [authFetch],
  );

  /**
   * Household rates placed worker → POST /account-feedback
   * Targets broker/agency accountId (CreateAccountFeedbackDto.accountId).
   */
  const submitHouseholdFeedback = useCallback(
    async (workerId, feedback = {}) => {
      const wid = workerId || feedback.worker_id || 'matched_worker';
      const overall = Number(
        feedback.overall_rating ?? feedback.overall ?? feedback.rating ?? 0,
      );
      const rating = Math.min(5, Math.max(1, Math.round(overall) || 1));

      const brokerAccountId =
        feedback.broker_account_id ||
        feedback.agency_account_id ||
        feedback.accountId ||
        feedback.broker_id ||
        feedback.agency_id ||
        null;

      const partyId =
        feedback.party_id ||
        feedback.household_id ||
        (await AsyncStorage.getItem('partyId')) ||
        null;

      const tags = [
        ...(Array.isArray(feedback.tags) ? feedback.tags : []),
        feedback.quality_of_work
          ? `quality:${feedback.quality_of_work}`
          : null,
        feedback.reliability ? `reliability:${feedback.reliability}` : null,
        feedback.honesty ? `honesty:${feedback.honesty}` : null,
        feedback.communication
          ? `communication:${feedback.communication}`
          : null,
        feedback.punctuality ? `punctuality:${feedback.punctuality}` : null,
        feedback.work_quality ? `work_quality:${feedback.work_quality}` : null,
        feedback.would_recommend === true ? 'recommend:yes' : null,
        feedback.would_recommend === false ? 'recommend:no' : null,
        feedback.worker_name ? `worker:${feedback.worker_name}` : null,
      ].filter(Boolean);

      const commentParts = [
        feedback.written_feedback || feedback.comment || '',
        feedback.worker_name
          ? `Worker: ${feedback.worker_name}`
          : wid
            ? `Worker ref: ${wid}`
            : '',
        feedback.month
          ? `Period: ${feedback.month} ${feedback.year || ''}`.trim()
          : '',
        feedback.contract_id ? `Contract: ${feedback.contract_id}` : '',
      ].filter(Boolean);

      const localEntry = {
        ...feedback,
        id: `fb_${Date.now()}`,
        worker_id: wid,
        worker_name: feedback.worker_name || 'Worker',
        household_id: partyId,
        household_name: feedback.household_name || 'Household',
        broker_id: brokerAccountId,
        agency_id: brokerAccountId,
        account_id: brokerAccountId,
        overall_rating: overall || rating,
        overall: overall || rating,
        rating,
        written_feedback: commentParts.join('\n'),
        comment: commentParts.join('\n'),
        tags,
        submitted_at: new Date().toISOString(),
        type: 'household_to_worker',
        visible_to_broker: true,
        source: 'local',
      };

      await cacheLocalWorker(wid, localEntry);
      await cacheLocalInbox(localEntry);

      if (!brokerAccountId) {
        return {
          success: true,
          synced: false,
          data: localEntry,
          message:
            'Saved on device. Broker account id missing — feedback not sent to Account API yet.',
        };
      }

      // CreateAccountFeedbackDto — https://account.besewonline.com/api-docs
      const body = {
        accountId: String(brokerAccountId),
        feedbackType: feedback.feedbackType || 'review',
        partyId: partyId ? String(partyId) : undefined,
        vacancyId: feedback.request_id || feedback.vacancyId || undefined,
        comment: commentParts.join('\n') || 'Household performance review',
        rating,
        tags,
        icons: feedback.icons || undefined,
        profilePicture: feedback.profilePicture || undefined,
        templateId: feedback.templateId || undefined,
        feedbackId: feedback.feedbackId || undefined,
      };
      Object.keys(body).forEach(k => {
        if (body[k] === undefined) delete body[k];
      });

      const {ok, status, data} = await authFetch('/account-feedback', {
        method: 'POST',
        body: JSON.stringify(body),
      });

      if (!ok) {
        return {
          success: true,
          synced: false,
          data: localEntry,
          status,
          message:
            data?.message ||
            data?.msg ||
            `Saved locally. Account API returned HTTP ${status || 'error'}.`,
        };
      }

      const apiMapped = mapApiFeedback({
        ...data,
        rating,
        comment: body.comment,
        accountId: brokerAccountId,
        partyId,
        worker_name: feedback.worker_name,
      });

      return {
        success: true,
        synced: true,
        data: {...localEntry, ...apiMapped, source: 'account_api'},
        message: 'Feedback sent to broker via Account API.',
      };
    },
    [authFetch],
  );

  const submitWorkerFeedback = useCallback(async (householdId, feedback) => {
    const entry = {
      ...feedback,
      id: Date.now().toString(),
      submitted_at: new Date().toISOString(),
      type: 'worker_to_household',
    };
    setHouseholdFeedbacks(prev => {
      const existing = prev[householdId] || [];
      const updated = [...existing, entry];
      AsyncStorage.setItem(
        `feedback_household_${householdId}`,
        JSON.stringify(updated),
      ).catch(() => {});
      return {...prev, [householdId]: updated};
    });
    return entry;
  }, []);

  const getWorkerFeedbacks = useCallback(
    id => workerFeedbacks[id] || [],
    [workerFeedbacks],
  );
  const getHouseholdFeedbacks = useCallback(
    id => householdFeedbacks[id] || [],
    [householdFeedbacks],
  );
  const getBrokerInbox = useCallback(
    brokerId => {
      if (!brokerId) return brokerInbox;
      return brokerInbox.filter(
        f =>
          !f.account_id ||
          String(f.account_id) === String(brokerId) ||
          String(f.broker_id) === String(brokerId) ||
          String(f.agency_id) === String(brokerId),
      );
    },
    [brokerInbox],
  );

  const getWorkerStats = useCallback(
    id => {
      const list = workerFeedbacks[id] || [];
      if (!list.length) return {avg: 0, total: 0, recommend: 0};
      const avg = calcAverageRating(list);
      const recommend = list.filter(f => f.would_recommend === true).length;
      return {avg, total: list.length, recommend};
    },
    [workerFeedbacks],
  );

  return (
    <FeedbackContext.Provider
      value={{
        submitHouseholdFeedback,
        submitWorkerFeedback,
        getWorkerFeedbacks,
        getHouseholdFeedbacks,
        getBrokerInbox,
        getWorkerStats,
        loadFeedbacks,
        loadBrokerInbox,
        loadMyFeedbacks,
        getTrustRating,
        calcTrustImpact,
      }}>
      {children}
    </FeedbackContext.Provider>
  );
};
