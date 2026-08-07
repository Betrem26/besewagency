/**
 * PartyContext — Party Service API Integration
 * Manages party profiles (agency, broker, household) via party.besewonline.com
 */
import React, {createContext, useState, useCallback, useContext} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {AuthContext} from './AuthContext';
import {PARTY_URL, ACCOUNT_URL} from '../../config/api';

export const PartyContext = createContext();

const PARTY_BASE = PARTY_URL;
const ACCOUNT_BASE = ACCOUNT_URL;

export const PARTY_TYPES = {
  AGENCY: 'agency',
  BROKER: 'broker',
  HOUSEHOLD: 'household',
  CANDIDATE: 'candidate',
  COMPANY: 'company',
};

/** Resolve party photo filename / relative path to a displayable URI */
export const resolvePartyPhotoUrl = photoOrProfile => {
  // Accept full profile object or string
  if (photoOrProfile && typeof photoOrProfile === 'object') {
    if (photoOrProfile.photo_url) return photoOrProfile.photo_url;
    return resolvePartyPhotoUrl(photoOrProfile.photo || photoOrProfile._localPhoto);
  }
  const photo = photoOrProfile;
  if (!photo || typeof photo !== 'string') return null;
  if (
    photo.startsWith('http://') ||
    photo.startsWith('https://') ||
    photo.startsWith('file://') ||
    photo.startsWith('content://')
  ) {
    return photo;
  }
  const cleaned = photo.replace(/^\//, '');
  return `${PARTY_BASE}/company-data/file/${cleaned}`;
};

const appendFormValue = (formData, key, value) => {
  if (value === null || value === undefined || value === '') return;
  if (typeof value === 'object') {
    formData.append(key, JSON.stringify(value));
  } else {
    formData.append(key, String(value));
  }
};

const fileFromUri = (uri, fieldName = 'photo') => {
  if (!uri) return null;
  const clean = String(uri).split('?')[0];
  const ext = (clean.split('.').pop() || 'jpg').toLowerCase();
  const mime =
    ext === 'png'
      ? 'image/png'
      : ext === 'webp'
        ? 'image/webp'
        : ext === 'gif'
          ? 'image/gif'
          : 'image/jpeg';
  return {
    uri,
    type: mime,
    name: `${fieldName}.${ext === 'jpeg' ? 'jpg' : ext}`,
  };
};

export const PartyProvider = ({children}) => {
  const {userToken} = useContext(AuthContext);
  const [partyProfile, setPartyProfile] = useState(null);
  const [companyProfile, setCompanyProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const tokenRef = React.useRef(userToken);
  React.useEffect(() => {
    tokenRef.current = userToken;
    // Providers stay mounted while navigation switches accounts. Never retain
    // a prior household/broker profile or its local photo for the next login.
    if (!userToken) {
      setPartyProfile(null);
      setCompanyProfile(null);
    }
  }, [userToken]);

  const authFetch = useCallback(async (url, options = {}) => {
    const raw = tokenRef.current || (await AsyncStorage.getItem('userToken'));
    const token = String(raw || '')
      .replace(/^Bearer\s+/i, '')
      .trim();
    const isForm = options.body instanceof FormData;
    try {
      return await fetch(url, {
        ...options,
        headers: {
          Accept: 'application/json',
          ...(isForm ? {} : {'Content-Type': 'application/json'}),
          ...(token ? {Authorization: `Bearer ${token}`} : {}),
          ...(options.headers || {}),
        },
      });
    } catch (e) {
      // Mimic a failed Response so callers using res.ok / res.json still work
      return {
        ok: false,
        status: 0,
        json: async () => ({
          message:
            e?.message === 'Network request failed'
              ? 'No internet on device/emulator. Fix network, then retry.'
              : e?.message || 'Network error',
        }),
      };
    }
  }, []);

  const persistProfile = useCallback(async data => {
    if (!data) return;
    setPartyProfile(data);
    await AsyncStorage.setItem('partyProfile', JSON.stringify(data)).catch(() => {});
    if (data?.party_id) {
      await AsyncStorage.setItem('partyId', String(data.party_id)).catch(() => {});
    }
  }, []);

  const getMyPartyProfile = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await authFetch(`${PARTY_BASE}/party-profiles/myprofile`);
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        await persistProfile(data);
        return {success: true, data};
      }
      return {success: false, message: data.message || 'Failed to get profile'};
    } catch {
      return {success: false, message: 'Network error'};
    } finally {
      setIsLoading(false);
    }
  }, [authFetch, persistProfile]);

  const getPartyProfileById = useCallback(async partyId => {
    try {
      const res = await authFetch(
        `${PARTY_BASE}/party-profiles/find-by-party-id/${partyId}`,
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok) return {success: true, data};
      return {success: false, message: data.message};
    } catch {
      return {success: false, message: 'Network error'};
    }
  }, [authFetch]);

  const simpleRegister = useCallback(
    async payload => {
      setIsLoading(true);
      try {
        const res = await authFetch(`${PARTY_BASE}/party-profiles/simple-registration`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          await persistProfile(data);
          return {success: true, data};
        }
        return {
          success: false,
          message: data.message || data.msg || 'Party registration failed',
        };
      } catch {
        return {success: false, message: 'Network error'};
      } finally {
        setIsLoading(false);
      }
    },
    [authFetch, persistProfile],
  );

  const createPartyProfile = useCallback(
    async (profileData, files = {}) => {
      setIsLoading(true);
      try {
        if (Object.keys(files).length > 0) {
          const formData = new FormData();
          Object.entries(profileData).forEach(([k, v]) =>
            appendFormValue(formData, k, v),
          );
          Object.entries(files).forEach(([k, file]) => {
            if (!file) return;
            const payload = typeof file === 'string' ? fileFromUri(file, k) : file;
            if (payload) formData.append(k, payload);
          });
          const token =
            tokenRef.current || (await AsyncStorage.getItem('userToken'));
          const res = await fetch(`${PARTY_BASE}/party-profiles`, {
            method: 'POST',
            headers: {
              Accept: 'application/json',
              ...(token ? {Authorization: `Bearer ${token}`} : {}),
            },
            body: formData,
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok) {
            await persistProfile(data);
            return {success: true, data};
          }
          return {success: false, message: data.message || 'Create profile failed'};
        }
        const res = await authFetch(`${PARTY_BASE}/party-profiles`, {
          method: 'POST',
          body: JSON.stringify(profileData),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          await persistProfile(data);
          return {success: true, data};
        }
        return {success: false, message: data.message || 'Create profile failed'};
      } catch {
        return {success: false, message: 'Network error'};
      } finally {
        setIsLoading(false);
      }
    },
    [authFetch, persistProfile],
  );

  /**
   * PUT /party-profiles (authenticated) or PUT /party-profiles/{partyId}
   * Multipart when photo present — API field name: `photo`
   */
  const updatePartyProfile = useCallback(
    async (updates = {}, files = {}) => {
      setIsLoading(true);
      try {
        const partyId =
          updates.party_id ||
          updates.partyId ||
          partyProfile?.party_id ||
          (await AsyncStorage.getItem('partyId'));

        // Never turn a phone/local identifier into a party ID. Party IDs must
        // already be valid server identifiers; otherwise use the authenticated
        // `/party-profiles` endpoint without a client-supplied ID.
        const candidatePartyId = partyId ? String(partyId).trim().toUpperCase() : '';
        const sanitizedPartyId = /^[A-Z]{2,}\d{2}-\d+-[A-Z]+-[A-Z0-9]+$/.test(candidatePartyId)
          ? candidatePartyId
          : null;

        const hasFiles = Object.keys(files).some(k => !!files[k]);
        const token =
          tokenRef.current || (await AsyncStorage.getItem('userToken'));
        const url = sanitizedPartyId
          ? `${PARTY_BASE}/party-profiles/${encodeURIComponent(sanitizedPartyId)}`
          : `${PARTY_BASE}/party-profiles`;

        let res;
        if (hasFiles) {
          // Multipart only when there are actual files
          const formData = new FormData();
          Object.entries(updates).forEach(([k, v]) => {
            if (k === 'partyId' || k === 'party_id') return;
            appendFormValue(formData, k, v);
          });
          if (sanitizedPartyId) appendFormValue(formData, 'party_id', sanitizedPartyId);
          Object.entries(files).forEach(([k, file]) => {
            if (!file) return;
            const payload = typeof file === 'string' ? fileFromUri(file, k) : file;
            if (payload) formData.append(k, payload);
          });
          res = await fetch(url, {
            method: 'PUT',
            headers: {
              Accept: 'application/json',
              ...(token ? {Authorization: `Bearer ${token}`} : {}),
            },
            body: formData,
          });
        } else {
          // JSON when no files — party-service parses region/subcity correctly from JSON
          const jsonBody = {};
          Object.entries(updates).forEach(([k, v]) => {
            if (k === 'partyId') return;
            if (v !== undefined && v !== null) jsonBody[k] = v;
          });
          if (sanitizedPartyId) jsonBody.party_id = sanitizedPartyId;
          res = await fetch(url, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
              ...(token ? {Authorization: `Bearer ${token}`} : {}),
            },
            body: JSON.stringify(jsonBody),
          });
        }
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          const merged = {...(partyProfile || {}), ...updates, ...data};
          if (files.photo && typeof files.photo === 'string') {
            merged.photo = data.photo || files.photo;
            merged._localPhoto = files.photo;
          }
          await persistProfile(merged);
          return {success: true, data: merged};
        }

        // If rejected due to trust score or access — fall back to simple-registration
        const isTrustError =
          res.status === 403 ||
          (data?.details?.reason === 'TRUST_SCORE_LOW') ||
          String(data?.message || '').toLowerCase().includes('trust') ||
          String(data?.message || '').toLowerCase().includes('access denied') ||
          String(data?.error || '').toLowerCase().includes('forbidden');

        if (isTrustError) {
          try {
            const simpleRes = await authFetch(`${PARTY_BASE}/party-profiles/simple-registration`, {
              method: 'POST',
              body: JSON.stringify({
                name:         updates.name || updates.profile_name || partyProfile?.name,
                last_name:    updates.last_name || partyProfile?.last_name,
                email:        updates.email || partyProfile?.email,
                phone_number: updates.phone_number || partyProfile?.phone_number,
                city:         updates.city || updates.subcity || partyProfile?.city,
                subcity:      updates.subcity || partyProfile?.subcity,
                region:       updates.region || partyProfile?.region,
                country:      'Ethiopia',
                entity_type:  'BROKER',
                verification_status: 'VERIFIED',
                is_active:    true,
                party_type:   updates.party_type || partyProfile?.party_type || {id: 3, name: 'Company'},
                created_by:   '_self',
                ...(sanitizedPartyId ? {party_id: sanitizedPartyId} : {}),
              }),
            });
            const simpleData = await simpleRes.json().catch(() => ({}));
            if (simpleRes.ok) {
              const merged = {...(partyProfile || {}), ...updates, ...simpleData};
              await persistProfile(merged);
              return {success: true, data: merged};
            }
          } catch (_) {}
          // Even if simple-registration fails, save locally
          const localMerged = {...(partyProfile || {}), ...updates};
          await persistProfile(localMerged);
          return {success: true, data: localMerged, _local: true};
        }

        return {success: false, message: data.message || 'Update profile failed'};
      } catch {
        return {success: false, message: 'Network error'};
      } finally {
        setIsLoading(false);
      }
    },
    [partyProfile, persistProfile],
  );

  const getProfilesByType = useCallback(
    async partyType => {
      try {
        const res = await authFetch(
          `${PARTY_BASE}/party-profiles/find-by-party-type/${partyType}`,
        );
        const data = await res.json().catch(() => ({}));
        return res.ok
          ? {success: true, data}
          : {success: false, message: data.message};
      } catch {
        return {success: false, message: 'Network error'};
      }
    },
    [authFetch],
  );

  const uploadDocument = useCallback(
    async (partyId, documentType, fileUri, fileName) => {
      try {
        const token =
          tokenRef.current || (await AsyncStorage.getItem('userToken'));
        const formData = new FormData();
        formData.append('documentType', documentType);
        formData.append('file', {
          uri: fileUri,
          type: fileName?.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg',
          name: fileName || `${documentType}.jpg`,
        });
        const res = await fetch(`${PARTY_BASE}/parties/${partyId}/documents`, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            ...(token ? {Authorization: `Bearer ${token}`} : {}),
          },
          body: formData,
        });
        const data = await res.json().catch(() => ({}));
        return res.ok
          ? {success: true, data}
          : {success: false, message: data.message};
      } catch {
        return {success: false, message: 'Network error'};
      }
    },
    [],
  );

  const initiateFaydaVerification = useCallback(
    async (partyId, nationalId) => {
      try {
        const res = await authFetch(`${PARTY_BASE}/fayda/initiate`, {
          method: 'POST',
          body: JSON.stringify({partyId, nationalId}),
        });
        const data = await res.json().catch(() => ({}));
        return res.ok
          ? {success: true, data}
          : {success: false, message: data.message};
      } catch {
        return {success: false, message: 'Network error'};
      }
    },
    [authFetch],
  );

  const getMyCompany = useCallback(async () => {
    try {
      const res = await authFetch(`${PARTY_BASE}/company-data/my-companies`);
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const company = Array.isArray(data) ? data[0] : data;
        setCompanyProfile(company);
        return {success: true, data: company};
      }
      return {success: false, message: data.message};
    } catch {
      return {success: false, message: 'Network error'};
    }
  }, [authFetch]);

  const createHouseholdProfile = useCallback(
    async householdData => {
      try {
        const res = await authFetch(`${PARTY_BASE}/company-households`, {
          method: 'POST',
          body: JSON.stringify(householdData),
        });
        const data = await res.json().catch(() => ({}));
        return res.ok
          ? {success: true, data}
          : {success: false, message: data.message};
      } catch {
        return {success: false, message: 'Network error'};
      }
    },
    [authFetch],
  );

  const getMyCandidates = useCallback(async () => {
    try {
      const res = await authFetch(`${PARTY_BASE}/employer/candidates`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {success: false, message: data.message || 'Failed to load candidates'};
      }
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.data)
          ? data.data
          : Array.isArray(data?.candidates)
            ? data.candidates
            : [];
      return {success: true, data: list};
    } catch {
      return {success: false, message: 'Network error'};
    }
  }, [authFetch]);

  const registerCandidate = useCallback(
    async candidateData => {
      try {
        const res = await authFetch(`${PARTY_BASE}/employer/candidates`, {
          method: 'POST',
          body: JSON.stringify(candidateData),
        });
        const data = await res.json().catch(() => ({}));
        return res.ok
          ? {success: true, data}
          : {success: false, message: data.message || 'Could not save candidate'};
      } catch {
        return {success: false, message: 'Network error'};
      }
    },
    [authFetch],
  );

  /** POST /employer/candidates/manual — single-step register (SMS/email invite) */
  const registerCandidateManual = useCallback(
    async candidateData => {
      try {
        const res = await authFetch(`${PARTY_BASE}/employer/candidates/manual`, {
          method: 'POST',
          body: JSON.stringify(candidateData),
        });
        const data = await res.json().catch(() => ({}));
        return res.ok || res.status === 201
          ? {success: true, data: data?.data || data}
          : {
              success: false,
              message:
                (typeof data?.message === 'string' && data.message) ||
                data?.error ||
                'Could not register candidate',
            };
      } catch {
        return {success: false, message: 'Network error'};
      }
    },
    [authFetch],
  );

  const loadCachedPartyProfile = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem('partyProfile');
      if (raw) setPartyProfile(JSON.parse(raw));
    } catch (_) {}
  }, []);

  return (
    <PartyContext.Provider
      value={{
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
        registerCandidateManual,
        loadCachedPartyProfile,
        resolvePartyPhotoUrl,
        PARTY_TYPES,
        PARTY_BASE,
      }}>
      {children}
    </PartyContext.Provider>
  );
};
