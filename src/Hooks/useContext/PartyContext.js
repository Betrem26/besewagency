/**
 * PartyContext — Party Service API Integration
 * Manages party profiles (agency, broker, household) via party.besewonline.com
 * Differentiates accounts by partyId, partyType, and party profile data
 */
import React, {createContext, useState, useCallback, useContext} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {AuthContext} from './AuthContext';

export const PartyContext = createContext();

const PARTY_BASE = 'https://party.besewonline.com';

// Party types per API
export const PARTY_TYPES = {
  AGENCY:    'agency',
  BROKER:    'broker',
  HOUSEHOLD: 'household',
  CANDIDATE: 'candidate',
  COMPANY:   'company',
};

export const PartyProvider = ({children}) => {
  const {userToken} = useContext(AuthContext);
  const [partyProfile, setPartyProfile] = useState(null);
  const [companyProfile, setCompanyProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Use a ref to always have the latest token without causing re-renders
  const tokenRef = React.useRef(userToken);
  React.useEffect(() => { tokenRef.current = userToken; }, [userToken]);

  // ── Helper: authenticated fetch ──────────────────────────────────────────
  const authFetch = useCallback(async (url, options = {}) => {
    const token = tokenRef.current || await AsyncStorage.getItem('userToken');
    return fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(token ? {Authorization: `Bearer ${token}`} : {}),
        ...(options.headers || {}),
      },
    });
  }, []); // stable — uses ref, no deps

  // ── Get my party profile ─────────────────────────────────────────────────
  const getMyPartyProfile = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await authFetch(`${PARTY_BASE}/party-profiles/myprofile`);
      const data = await res.json();
      if (res.ok) {
        setPartyProfile(data);
        await AsyncStorage.setItem('partyProfile', JSON.stringify(data));
        return {success: true, data};
      }
      return {success: false, message: data.message || 'Failed to get profile'};
    } catch (err) {
      return {success: false, message: 'Network error'};
    } finally { setIsLoading(false); }
  }, [authFetch]);

  // ── Get party profile by partyId ─────────────────────────────────────────
  const getPartyProfileById = useCallback(async (partyId) => {
    try {
      const res = await authFetch(`${PARTY_BASE}/party-profiles/find-by-party-id/${partyId}`);
      const data = await res.json();
      if (res.ok) return {success: true, data};
      return {success: false, message: data.message};
    } catch { return {success: false, message: 'Network error'}; }
  }, [authFetch]);

  // ── Simplified registration (Party Service) after Account auth ───────────
  const simpleRegister = useCallback(async (payload) => {
    setIsLoading(true);
    try {
      const res = await authFetch(`${PARTY_BASE}/party-profiles/simple-registration`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        setPartyProfile(data);
        if (data?.party_id) {
          await AsyncStorage.setItem('partyId', String(data.party_id));
        }
        await AsyncStorage.setItem('partyProfile', JSON.stringify(data));
        return {success: true, data};
      }
      return {success: false, message: data.message || data.msg || 'Party registration failed'};
    } catch {
      return {success: false, message: 'Network error'};
    } finally {
      setIsLoading(false);
    }
  }, [authFetch]);

  // ── Create party profile after registration ──────────────────────────────
  const createPartyProfile = useCallback(async (profileData, files = {}) => {
    setIsLoading(true);
    try {
      // Use multipart if files provided, else JSON
      if (Object.keys(files).length > 0) {
        const formData = new FormData();
        Object.entries(profileData).forEach(([k, v]) => {
          if (v !== null && v !== undefined) formData.append(k, String(v));
        });
        Object.entries(files).forEach(([k, file]) => {
          if (file) formData.append(k, {uri: file.uri, type: file.type || 'image/jpeg', name: file.name || `${k}.jpg`});
        });
        const token = userToken || await AsyncStorage.getItem('userToken');
        const res = await fetch(`${PARTY_BASE}/party-profiles`, {
          method: 'POST',
          headers: {Accept: 'application/json', ...(token ? {Authorization: `Bearer ${token}`} : {})},
          body: formData,
        });
        const data = await res.json();
        if (res.ok) { setPartyProfile(data); return {success: true, data}; }
        return {success: false, message: data.message};
      } else {
        const res = await authFetch(`${PARTY_BASE}/party-profiles`, {
          method: 'POST', body: JSON.stringify(profileData),
        });
        const data = await res.json();
        if (res.ok) { setPartyProfile(data); return {success: true, data}; }
        return {success: false, message: data.message};
      }
    } catch { return {success: false, message: 'Network error'}; }
    finally { setIsLoading(false); }
  }, [authFetch, userToken]);

  // ── Update party profile ─────────────────────────────────────────────────
  const updatePartyProfile = useCallback(async (updates) => {
    try {
      const res = await authFetch(`${PARTY_BASE}/party-profiles`, {
        method: 'PUT', body: JSON.stringify(updates),
      });
      const data = await res.json();
      if (res.ok) {
        setPartyProfile(prev => ({...prev, ...data}));
        return {success: true, data};
      }
      return {success: false, message: data.message};
    } catch { return {success: false, message: 'Network error'}; }
  }, [authFetch]);

  // ── Get profiles by party type ────────────────────────────────────────────
  const getProfilesByType = useCallback(async (partyType) => {
    try {
      const res = await authFetch(`${PARTY_BASE}/party-profiles/find-by-party-type/${partyType}`);
      const data = await res.json();
      return res.ok ? {success: true, data} : {success: false, message: data.message};
    } catch { return {success: false, message: 'Network error'}; }
  }, [authFetch]);

  // ── Upload document for party ─────────────────────────────────────────────
  const uploadDocument = useCallback(async (partyId, documentType, fileUri, fileName) => {
    try {
      const token = userToken || await AsyncStorage.getItem('userToken');
      const formData = new FormData();
      formData.append('documentType', documentType);
      formData.append('file', {
        uri: fileUri,
        type: fileName?.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg',
        name: fileName || `${documentType}.jpg`,
      });
      const res = await fetch(`${PARTY_BASE}/parties/${partyId}/documents`, {
        method: 'POST',
        headers: {Accept: 'application/json', ...(token ? {Authorization: `Bearer ${token}`} : {})},
        body: formData,
      });
      const data = await res.json();
      return res.ok ? {success: true, data} : {success: false, message: data.message};
    } catch { return {success: false, message: 'Network error'}; }
  }, [userToken]);

  // ── Initiate Fayda (National ID) verification ─────────────────────────────
  const initiateFaydaVerification = useCallback(async (partyId, nationalId) => {
    try {
      const res = await authFetch(`${PARTY_BASE}/fayda/initiate`, {
        method: 'POST',
        body: JSON.stringify({partyId, nationalId}),
      });
      const data = await res.json();
      return res.ok ? {success: true, data} : {success: false, message: data.message};
    } catch { return {success: false, message: 'Network error'}; }
  }, [authFetch]);

  // ── Get my company (for agency/broker) ───────────────────────────────────
  const getMyCompany = useCallback(async () => {
    try {
      const res = await authFetch(`${PARTY_BASE}/company-data/my-companies`);
      const data = await res.json();
      if (res.ok) {
        const company = Array.isArray(data) ? data[0] : data;
        setCompanyProfile(company);
        return {success: true, data: company};
      }
      return {success: false, message: data.message};
    } catch { return {success: false, message: 'Network error'}; }
  }, [authFetch]);

  // ── Create household profile ──────────────────────────────────────────────
  const createHouseholdProfile = useCallback(async (householdData) => {
    try {
      const res = await authFetch(`${PARTY_BASE}/company-households`, {
        method: 'POST', body: JSON.stringify(householdData),
      });
      const data = await res.json();
      return res.ok ? {success: true, data} : {success: false, message: data.message};
    } catch { return {success: false, message: 'Network error'}; }
  }, [authFetch]);

  // ── Get my candidates (broker/agency) ────────────────────────────────────
  const getMyCandidates = useCallback(async () => {
    try {
      const res = await authFetch(`${PARTY_BASE}/employer/candidates`);
      const data = await res.json();
      return res.ok ? {success: true, data} : {success: false, message: data.message};
    } catch { return {success: false, message: 'Network error'}; }
  }, [authFetch]);

  // ── Register candidate via Party API ─────────────────────────────────────
  const registerCandidate = useCallback(async (candidateData) => {
    try {
      const res = await authFetch(`${PARTY_BASE}/employer/candidates`, {
        method: 'POST', body: JSON.stringify(candidateData),
      });
      const data = await res.json();
      return res.ok ? {success: true, data} : {success: false, message: data.message};
    } catch { return {success: false, message: 'Network error'}; }
  }, [authFetch]);

  // ── Load party profile from storage on boot ───────────────────────────────
  const loadCachedPartyProfile = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem('partyProfile');
      if (raw) setPartyProfile(JSON.parse(raw));
    } catch (_) {}
  }, []);

  return (
    <PartyContext.Provider value={{
      partyProfile,
      companyProfile,
      isLoading,
      getMyPartyProfile,
      getPartyProfileById,
      simpleRegister,
      createPartyProfile,
      updatePartyProfile,
      getProfilesByType,
      uploadDocument,
      initiateFaydaVerification,
      getMyCompany,
      createHouseholdProfile,
      getMyCandidates,
      registerCandidate,
      loadCachedPartyProfile,
      PARTY_TYPES,
    }}>
      {children}
    </PartyContext.Provider>
  );
};
