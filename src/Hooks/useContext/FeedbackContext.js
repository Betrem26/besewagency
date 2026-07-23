/**
 * FeedbackContext
 * Manages all feedback/rating data for workers and households.
 * Stored locally in AsyncStorage, designed to sync with backend.
 */
import React, {createContext, useState, useCallback} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const FeedbackContext = createContext();

// ── Helpers ─────────────────────────────────────────────────────────────────

export const calcAverageRating = (feedbacks = []) => {
  if (!feedbacks.length) return 0;
  const sum = feedbacks.reduce((acc, f) => acc + (f.overall_rating || 0), 0);
  return parseFloat((sum / feedbacks.length).toFixed(1));
};

export const calcTrustImpact = (feedback) => {
  let delta = 0;
  const r = feedback.overall_rating || 0;
  if (r >= 5)       delta += 2;
  else if (r >= 4)  delta += 1;
  else if (r <= 2)  delta -= 2;
  else if (r <= 1)  delta -= 3;
  if (feedback.would_recommend === true)  delta += 1;
  if (feedback.would_recommend === false) delta -= 2;
  if (feedback.dispute_filed)             delta -= 5;
  return delta;
};

export const FeedbackProvider = ({children}) => {
  // { [workerId]: HouseholdFeedback[] }
  const [workerFeedbacks, setWorkerFeedbacks]       = useState({});
  // { [householdId]: WorkerFeedback[] }
  const [householdFeedbacks, setHouseholdFeedbacks] = useState({});

  // ── Load from storage ───────────────────────────────────────────────────
  const loadFeedbacks = useCallback(async (id, type = 'worker') => {
    try {
      const key = `feedback_${type}_${id}`;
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

  // ── Submit household rating for a worker ───────────────────────────────
  const submitHouseholdFeedback = useCallback(async (workerId, feedback) => {
    const entry = {
      ...feedback,
      id: Date.now().toString(),
      submitted_at: new Date().toISOString(),
      type: 'household_to_worker',
    };
    setWorkerFeedbacks(prev => {
      const existing = prev[workerId] || [];
      const updated  = [...existing, entry];
      AsyncStorage.setItem(
        `feedback_worker_${workerId}`,
        JSON.stringify(updated),
      ).catch(() => {});
      return {...prev, [workerId]: updated};
    });
    return entry;
  }, []);

  // ── Submit worker rating for a household ───────────────────────────────
  const submitWorkerFeedback = useCallback(async (householdId, feedback) => {
    const entry = {
      ...feedback,
      id: Date.now().toString(),
      submitted_at: new Date().toISOString(),
      type: 'worker_to_household',
    };
    setHouseholdFeedbacks(prev => {
      const existing = prev[householdId] || [];
      const updated  = [...existing, entry];
      AsyncStorage.setItem(
        `feedback_household_${householdId}`,
        JSON.stringify(updated),
      ).catch(() => {});
      return {...prev, [householdId]: updated};
    });
    return entry;
  }, []);

  // ── Getters ─────────────────────────────────────────────────────────────
  const getWorkerFeedbacks   = useCallback(id => workerFeedbacks[id]   || [], [workerFeedbacks]);
  const getHouseholdFeedbacks = useCallback(id => householdFeedbacks[id] || [], [householdFeedbacks]);

  const getWorkerStats = useCallback(id => {
    const list = workerFeedbacks[id] || [];
    if (!list.length) return {avg: 0, total: 0, recommend: 0};
    const avg       = calcAverageRating(list);
    const recommend = list.filter(f => f.would_recommend === true).length;
    return {avg, total: list.length, recommend};
  }, [workerFeedbacks]);

  return (
    <FeedbackContext.Provider value={{
      submitHouseholdFeedback,
      submitWorkerFeedback,
      getWorkerFeedbacks,
      getHouseholdFeedbacks,
      getWorkerStats,
      loadFeedbacks,
      calcTrustImpact,
    }}>
      {children}
    </FeedbackContext.Provider>
  );
};
