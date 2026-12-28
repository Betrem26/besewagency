/**
 * Local enrichment for broker candidates (trust / verification)
 * Party manual register does not return trust_score — we keep it on device
 * keyed by phone/id for list display and matching UI.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'broker_candidate_trust_meta';

const metaKeyOf = c =>
  String(
    c?.phone ||
      c?.loginPhone ||
      c?.id ||
      c?.party_id ||
      c?.employee_id ||
      c?.full_name ||
      '',
  )
    .trim()
    .toLowerCase();

export async function loadCandidateTrustMap() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export async function saveCandidateTrustMeta(candidateKey, meta) {
  const key = String(candidateKey || '')
    .trim()
    .toLowerCase();
  if (!key) return;
  const map = await loadCandidateTrustMap();
  map[key] = {...(map[key] || {}), ...meta, updated_at: new Date().toISOString()};
  await AsyncStorage.setItem(KEY, JSON.stringify(map)).catch(() => {});
}

export function trustOf(candidate, map = {}) {
  const fromApi = Number(
    candidate?.trust_score ?? candidate?.trustScore ?? candidate?.score,
  );
  if (Number.isFinite(fromApi) && fromApi > 0) {
    return {
      score: Math.round(fromApi),
      tier:
        candidate?.trust_tier ||
        candidate?.tier ||
        tierFromScore(fromApi),
      id_verified: !!(candidate?.id_verified ?? candidate?.national_id_verified),
      health_verified: !!(candidate?.health_verified ?? candidate?.medical_verified),
      tb_tested: !!(candidate?.tb_tested ?? candidate?.tb_cleared),
    };
  }
  const local = map[metaKeyOf(candidate)] || {};
  const score = Number(local.trust_score || 0);
  return {
    score: Math.round(score),
    tier: local.trust_tier || tierFromScore(score),
    id_verified: !!local.id_verified,
    health_verified: !!local.health_verified,
    tb_tested: !!local.tb_tested,
  };
}

export function tierFromScore(score) {
  // Must match backend domestic-trust-score.utility.ts thresholds exactly
  const n = Number(score) || 0;
  if (n >= 85) return 'Gold';
  if (n >= 70) return 'Silver';
  if (n >= 55) return 'Bronze';
  return 'Probation';
}

export {metaKeyOf};
