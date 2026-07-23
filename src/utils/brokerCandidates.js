/**
 * Demo broker candidate pool — used when Party API returns no candidates
 */
export const DEMO_BROKER_CANDIDATES = [
  {id:'bc1',ref:'CAND-TK001',name:'Tigist Bekele',  trust_score:88,tier:'Gold',
   experience:'3 yrs housekeeping',languages:'Amharic, English',
   id_verified:true, health_verified:true, tb_tested:true,
   job_types:['Housemaid / General Help','Cleaner','Elderly Care'],min_salary:3000},
  {id:'bc2',ref:'CAND-AH002',name:'Almaz Hailu',    trust_score:74,tier:'Silver',
   experience:'2 yrs nanny/childcare',languages:'Amharic',
   id_verified:true, health_verified:true, tb_tested:true,
   job_types:['Nanny / Childcare','Housemaid / General Help'],min_salary:3500},
  {id:'bc3',ref:'CAND-BT003',name:'Birke Tadesse',  trust_score:91,tier:'Gold',
   experience:'5 yrs elderly care',languages:'Amharic, Oromiffa',
   id_verified:true, health_verified:true, tb_tested:true,
   job_types:['Elderly Care','Housemaid / General Help'],min_salary:4500},
  {id:'bc4',ref:'CAND-HG004',name:'Hana Girma',     trust_score:62,tier:'Bronze',
   experience:'1 yr cook',languages:'Amharic',
   id_verified:true, health_verified:false, tb_tested:true,
   job_types:['Cook / Chef'],min_salary:2800},
  {id:'bc5',ref:'CAND-MT005',name:'Meron Tesfaye',  trust_score:79,tier:'Silver',
   experience:'2 yrs cleaning',languages:'Amharic, English',
   id_verified:true, health_verified:true, tb_tested:true,
   job_types:['Cleaner','Housemaid / General Help'],min_salary:3000},
];

export const TIER_COLORS = {Gold:'#FFD700',Silver:'#A8A9AD',Bronze:'#CD7F32', Probation:'#9E9E9E'};

/** Normalize Party API candidate → broker match format */
export function normalizeCandidate(raw, index = 0) {
  const ref = raw.reference_code || raw.ref || raw.candidate_ref ||
    `CAND-${String(index + 1).padStart(3, '0')}`;
  const jobTypes = raw.job_types || raw.skills ||
    (raw.job_type ? [raw.job_type] : ['Housemaid / General Help']);
  const score = raw.trust_score ?? raw.trustScore ?? 65;
  const tier = raw.trust_tier || raw.tier ||
    (score >= 85 ? 'Gold' : score >= 70 ? 'Silver' : score >= 55 ? 'Bronze' : 'Probation');

  return {
    id: raw.id || raw._id || ref,
    ref,
    name: raw.name || raw.full_name || ref,
    trust_score: score,
    tier,
    experience: raw.experience || raw.experience_summary || 'Verified worker',
    languages: raw.languages || 'Amharic',
    id_verified: raw.id_verified ?? raw.national_id_verified ?? true,
    health_verified: raw.health_verified ?? raw.medical_cert_valid ?? false,
    tb_tested: raw.tb_tested ?? raw.tb_test_negative ?? false,
    job_types: Array.isArray(jobTypes) ? jobTypes : [jobTypes],
    min_salary: raw.min_salary || raw.expected_salary || 3000,
  };
}

export async function loadBrokerCandidates(getMyCandidates) {
  try {
    const res = await getMyCandidates();
    const list = Array.isArray(res?.data) ? res.data :
      Array.isArray(res?.data?.candidates) ? res.data.candidates : [];
    if (res?.success && list.length > 0) {
      return list.map(normalizeCandidate);
    }
  } catch (_) {}
  return DEMO_BROKER_CANDIDATES;
}
