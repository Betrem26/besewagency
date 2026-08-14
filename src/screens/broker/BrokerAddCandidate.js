/**
 * BrokerAddCandidate — 5-step domestic worker registration
 *
 * Step 0: Personal        — name, phone, gender, age, location, emergency contact
 * Step 1: Services        — service type, arrangement, experience, salary, skills
 * Step 2: ID Verify       — ID type/number/photos, guarantor
 * Step 3: Health Docs     — medical cert, TB, HIV, first aid
 * Step 4: Review          — anonymized preview + trust score + submit
 *
 * Submit flow (two API calls in sequence):
 *   1. POST /employer/candidates/manual  — creates account, sends SMS invite
 *   2. POST /domestic-workers            — creates domestic worker profile with services/skills
 *
 * The candidate.manual endpoint returns { employee_id, roster_status }
 * We use the party_id from the broker's JWT as broker_party_id in step 2.
 */
import React, {useContext, useMemo, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {launchImageLibrary, launchCamera} from 'react-native-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {PartyContext} from '../../Hooks/useContext/PartyContext';
import {calculateTrustScore, tierFromScore, badgeFromScore} from '../../utils/trustScoreCalculator';
import {hh, hhShadow} from '../../styles/householdTheme';
import {saveCandidateTrustMeta} from '../../utils/brokerCandidateTrust';
import {PARTY_URL} from '../../config/api';

// ── Design tokens ─────────────────────────────────────────────────────────────
const t = {
  bg: hh.bg,
  surface: hh.card,
  border: hh.line,
  borderSoft: hh.lineSoft,
  text: hh.ink,
  textMuted: hh.muted,
  textSoft: hh.faint,
  primary: hh.primary,
  primarySoft: hh.primarySoft,
  success: hh.success,
  successSoft: hh.successSoft,
  warning: hh.warning,
  warningSoft: hh.warningSoft,
  danger: hh.danger,
  dangerSoft: hh.dangerSoft,
  radius: hh.rLg,
  radiusSm: hh.rSm,
  shadow: hhShadow.card,
};

// ── Step definitions ───────────────────────────────────────────────────────────
const STEPS = [
  {key: 'personal',  label: 'Personal',  icon: 'account-outline'},
  {key: 'services',  label: 'Services',  icon: 'briefcase-outline'},
  {key: 'id',        label: 'ID Verify', icon: 'card-account-details-outline'},
  {key: 'health',    label: 'Health',    icon: 'heart-pulse'},
  {key: 'review',    label: 'Review',    icon: 'check-circle-outline'},
];

// ── Option lists ───────────────────────────────────────────────────────────────
const GENDERS = [
  {id: 'female', label: 'Female'},
  {id: 'male',   label: 'Male'},
  {id: 'other',  label: 'Other'},
];

const SERVICE_OPTIONS = [
  {id: 'cleaning',  label: 'Housemaid / Cleaning', icon: 'broom'},
  {id: 'childcare', label: 'Nanny / Childcare',    icon: 'baby-face-outline'},
  {id: 'cooking',   label: 'Cook',                 icon: 'chef-hat'},
  {id: 'eldercare', label: 'Elderly Care',          icon: 'human-cane'},
  {id: 'driving',   label: 'Driver',               icon: 'car-outline'},
  {id: 'gardening', label: 'Gardener',             icon: 'flower-outline'},
  {id: 'laundry',   label: 'Laundry',              icon: 'washing-machine'},
  {id: 'security',  label: 'Security Guard',       icon: 'shield-account-outline'},
];

const ARRANGEMENT_OPTIONS = [
  {id: 'live-in',   label: 'Live-in'},
  {id: 'live-out',  label: 'Live-out (Daily)'},
  {id: 'part-time', label: 'Part-time'},
  {id: 'full-time', label: 'Full-time'},
];

const SKILL_OPTIONS = [
  'Cooking',
  'First Aid',
  'Cleaning',
  'Machine Operation',
  'Childcare',
  'Elderly Care',
  'Driving',
  'CPR',
  'Ironing',
  'Pet Care',
];

const WORKING_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const ID_TYPES = ['National ID', 'Kebele ID', 'Fayda National ID', 'Passport'];
const HEALTH_STATUS = ['Fit for Work', 'Fit with Conditions', 'Pending'];
const TB_RESULTS    = ['Negative', 'Positive', 'Inconclusive'];

const RELATION_OPTS = ['Spouse', 'Parent', 'Sibling', 'Friend', 'Neighbour', 'Other'];

// ── Reusable sub-components ───────────────────────────────────────────────────

function Field({label, required, children, error}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}
        {required ? <Text style={{color: t.danger}}> *</Text> : null}
      </Text>
      {children}
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

function ChipRow({options, value, onChange, disabled, multi}) {
  return (
    <View style={styles.chipRow}>
      {options.map(opt => {
        const id = typeof opt === 'string' ? opt : opt.id;
        const label = typeof opt === 'string' ? opt : opt.label;
        const on = multi ? (value || []).includes(id) : value === id;
        return (
          <TouchableOpacity
            key={id}
            disabled={disabled}
            style={[styles.chip, on && styles.chipOn]}
            onPress={() => {
              if (multi) {
                const arr = value || [];
                onChange(arr.includes(id) ? arr.filter(x => x !== id) : [...arr, id]);
              } else {
                onChange(id);
              }
            }}>
            <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function ServiceChipRow({options, value, onChange, disabled}) {
  return (
    <View style={styles.serviceGrid}>
      {options.map(opt => {
        const on = (value || []).includes(opt.id);
        return (
          <TouchableOpacity
            key={opt.id}
            disabled={disabled}
            style={[styles.serviceChip, on && styles.serviceChipOn]}
            onPress={() => {
              const arr = value || [];
              onChange(arr.includes(opt.id) ? arr.filter(x => x !== opt.id) : [...arr, opt.id]);
            }}>
            <MaterialCommunityIcons
              name={opt.icon}
              size={20}
              color={on ? t.primary : t.textSoft}
            />
            <Text style={[styles.serviceChipText, on && styles.serviceChipTextOn]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function PhotoPick({label, uri, onPick, disabled}) {
  return (
    <TouchableOpacity
      style={styles.photoBox}
      disabled={disabled}
      onPress={onPick}
      activeOpacity={0.85}>
      {uri ? (
        <Image source={{uri}} style={styles.photoImg} resizeMode="cover" />
      ) : (
        <View style={styles.photoEmpty}>
          <MaterialCommunityIcons name="camera-plus-outline" size={22} color={t.textSoft} />
          <Text style={styles.photoLabel}>{label}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

function Toggle({label, value, onChange, disabled}) {
  return (
    <TouchableOpacity
      style={styles.toggleRow}
      disabled={disabled}
      onPress={() => onChange(!value)}>
      <Text style={styles.toggleLabel}>{label}</Text>
      <View style={[styles.toggle, value && styles.toggleOn]}>
        <MaterialCommunityIcons name={value ? 'check' : 'close'} size={14} color="#fff" />
      </View>
    </TouchableOpacity>
  );
}

function SectionLabel({icon, color: c = t.primary, children}) {
  return (
    <View style={styles.sectionLabel}>
      <MaterialCommunityIcons name={icon} size={16} color={c} />
      <Text style={[styles.sectionLabelText, {color: c}]}>{children}</Text>
    </View>
  );
}

function ReviewRow({k, v}) {
  return (
    <View style={styles.reviewRow}>
      <Text style={styles.reviewKey}>{k}</Text>
      <Text style={styles.reviewVal}>{v || '—'}</Text>
    </View>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export default function BrokerAddCandidate({navigation, route}) {
  const {userToken, userInfo} = useContext(AuthContext);
  // PartyContext kept for future use (e.g. updating party profile after registration)
  const {} = useContext(PartyContext);
  const preview  = route?.params?.preview;
  const viewOnly = route?.params?.mode === 'view' && !!preview;

  const [step,    setStep]    = useState(0);
  const [loading, setLoading] = useState(false);
  const [errors,  setErrors]  = useState({});

  const [form, setForm] = useState({
    // Step 0 — Personal
    full_name:           preview?.full_name   || '',
    phone:               preview?.phone       || preview?.loginPhone || '',
    email:               preview?.email       || '',
    gender:              preview?.gender      || 'female',
    age:                 preview?.age ? String(preview.age) : '',
    location:            preview?.location    || 'Addis Ababa',
    education:           preview?.education   || '',
    // Emergency contact
    emergency_name:      '',
    emergency_relation:  'Sibling',
    emergency_phone:     '',
    // Profile photo
    profile_photo:       '',

    // Step 1 — Services & Skills
    offered_services:    [],        // string[] — DomesticServiceType values
    employment_type:     'full-time',
    experience_years:    '',
    salary_expectation:  preview?.salary != null ? String(preview.salary) : '',
    special_skills:      [],        // string[]
    available_days:      [],        // for part-time
    accepts_live_in:     false,

    // Step 2 — ID Verify
    id_type:             'National ID',
    id_num:              '',
    id_expiry:           '',
    id_front_photo:      '',
    id_back_photo:       '',
    fayda_id_verified:   false,   // +30 pts — Fayda National ID
    id_verified_attested: false,  // +15 pts — standard ID broker-attested
    // Guarantor
    guarantor_name:      '',
    guarantor_phone:     '',
    guarantor_id_photo:  '',
    guarantor_verified:  false,   // +20 pts — verified guarantor + ID
    criminal_record_clean: false,
    address_verified:    false,
    police_clearance:    false,   // +10 pts — police cert uploaded

    // Step 3 — Health Docs
    medical_cert_photo:  '',
    medical_cert_date:   '',
    medical_cert_expiry: '',
    health_status:       'Fit for Work',
    clinic_name:         '',
    full_medical_cert:   false,   // +25 pts — HIV+HepB+TB all done
    tb_result:           'Negative',
    tb_test_date:        '',
    tb_test_photo:       '',
    hiv_tested:          false,
    hepatitis_tested:    false,
    first_aid_cert_photo:'',
    training_certified:  false,   // +10 pts — certified training doc
    work_reference_verified: false, // +5 pts — verified employer ref
    notes:               preview?.notes || '',
  });

  const set = (k, v) => {
    setForm(p => ({...p, [k]: v}));
    setErrors(p => ({...p, [k]: ''}));
  };

  // ── Image picker helper ─────────────────────────────────────────────────────
  const pick = async field => {
    Alert.alert('Upload Photo', 'Choose source:', [
      {
        text: '📷 Take Photo',
        onPress: async () => {
          try {
            const res = await launchCamera({mediaType: 'photo', quality: 0.8, saveToPhotos: false});
            if (res.assets?.[0]?.uri) set(field, res.assets[0].uri);
          } catch {}
        },
      },
      {
        text: '🖼️ From Gallery',
        onPress: async () => {
          try {
            const res = await launchImageLibrary({mediaType: 'photo', selectionLimit: 1});
            if (res.assets?.[0]?.uri) set(field, res.assets[0].uri);
          } catch {}
        },
      },
      {text: 'Cancel', style: 'cancel'},
    ]);
  };

  // ── Live trust score preview ────────────────────────────────────────────────
  const trustPreview = useMemo(() => {
    const scoreData = {
      // Identity
      fayda_id_verified:       form.fayda_id_verified,
      national_id_verified:    !form.fayda_id_verified && !!form.id_num && !!form.id_front_photo && !!form.id_verified_attested,
      // Health
      full_medical_cert:       form.full_medical_cert,
      health_verified:         !form.full_medical_cert && !!form.medical_cert_photo && form.health_status === 'Fit for Work',
      // Guarantor
      guarantor_verified:      form.guarantor_verified || (!!form.guarantor_name && !!form.guarantor_id_photo),
      // Background
      police_clearance:        form.police_clearance,
      background_checked:      form.criminal_record_clean,
      work_reference_verified: form.work_reference_verified,
      // Skills
      training_certified:      form.training_certified || !!form.first_aid_cert_photo,
    };
    const result = calculateTrustScore(scoreData);
    return {
      score:          result.total,
      tier:           result.tier || tierFromScore(result.total),
      badge:          result.badge || badgeFromScore(result.total),
      breakdown:      result.breakdown,
      id_verified:    scoreData.fayda_id_verified || scoreData.national_id_verified,
      health_verified:scoreData.full_medical_cert || scoreData.health_verified,
      tb_tested:      form.tb_result === 'Negative',
      has_guarantor:  scoreData.guarantor_verified,
    };
  }, [form]);

  // ── Per-step validation ─────────────────────────────────────────────────────
  const validateStep = () => {
    const e = {};
    if (step === 0) {
      if (form.full_name.trim().length < 2) e.full_name = 'Enter full name (min 2 chars).';
      if (!form.phone.trim() && !form.email.trim()) e.phone = 'Phone or email is required.';
      if (form.age && (isNaN(Number(form.age)) || Number(form.age) < 15 || Number(form.age) > 70))
        e.age = 'Age must be between 15 and 70.';
    }
    if (step === 1) {
      if (form.offered_services.length === 0) e.offered_services = 'Select at least one service.';
      if (!form.employment_type) e.employment_type = 'Select work arrangement.';
      if (form.salary_expectation && isNaN(Number(form.salary_expectation)))
        e.salary_expectation = 'Enter a valid amount.';
    }
    if (step === 2) {
      if (!form.id_num.trim()) e.id_num = 'Enter ID / document number.';
      if (!form.id_front_photo) e.id_front_photo = 'Upload front of ID photo.';
    }
    if (step === 3) {
      if (!form.medical_cert_photo) e.medical_cert_photo = 'Upload medical certificate.';
      if (!form.tb_result) e.tb_result = 'Select TB test result.';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const next = () => {
    if (validateStep()) setStep(s => Math.min(s + 1, STEPS.length - 1));
  };

  const back = () => {
    if (step === 0) navigation.goBack();
    else setStep(s => s - 1);
  };

  // ── Submit — calls POST /domestic-workers on party-service only ────────────
  // No candidate.besewonline.com, no /employer/candidates endpoint.
  // Domestic workers don't have app accounts — broker registers them directly.
  const onSubmit = async () => {
    if (viewOnly) { navigation.goBack(); return; }
    if (!validateStep()) return;

    setLoading(true);
    try {
      const brokerPartyId = userInfo?.party_id || '';

      // Build internal notes from all verification data
      const verificationNotes = [
        form.notes.trim(),
        `ID: ${form.id_type} ${form.id_num}${form.id_expiry ? ` (exp ${form.id_expiry})` : ''}`,
        form.guarantor_name
          ? `Guarantor: ${form.guarantor_name} (${form.emergency_relation}) ${form.guarantor_phone}`
          : '',
        `Criminal check: ${form.criminal_record_clean ? 'passed' : 'not confirmed'}`,
        `Address verified: ${form.address_verified ? 'yes' : 'no'}`,
        `Health: ${form.health_status}${form.clinic_name ? ` @ ${form.clinic_name}` : ''}`,
        `TB: ${form.tb_result}${form.tb_test_date ? ` (${form.tb_test_date})` : ''}`,
        `HIV tested: ${form.hiv_tested ? 'yes (consent given)' : 'no'}`,
        form.emergency_name
          ? `Emergency: ${form.emergency_name} (${form.emergency_relation}) ${form.emergency_phone}`
          : '',
        `Trust score: ${trustPreview.score}/100 (${trustPreview.tier})`,
      ].filter(Boolean).join(' | ');

      // ── POST /domestic-workers (party.besewonline.com) ─────────────────────
      // party_id is generated server-side if not provided — we omit it and let
      // the backend auto-generate. Field: broker_party_id links this worker to us.
      const workerPayload = {
        broker_party_id:    brokerPartyId,
        full_name:          form.full_name.trim(),
        phone_number:       form.phone.trim() || undefined,
        gender:             form.gender,
        age:                form.age ? Number(form.age) : undefined,
        offered_services:   form.offered_services,          // DomesticServiceType[]
        employment_type:    form.employment_type,            // 'full-time'|'part-time'|'live-in'|'live-out'
        preferred_location: form.location.trim() || undefined,
        experience_years:   form.experience_years ? Number(form.experience_years) : 0,
        salary_expectation: form.salary_expectation ? Number(form.salary_expectation) : undefined,
        salary_currency:    'ETB',
        accepts_live_in:    form.employment_type === 'live-in' || form.accepts_live_in,
        special_skills:     form.special_skills.length > 0 ? form.special_skills : undefined,
        available_days:     form.available_days.length > 0 ? form.available_days : undefined,
        // Verification flags — broker-attested in person
        // fayda_id_verified: +30 pts server-side; id_verified: +15 pts
        fayda_id_verified:  form.fayda_id_verified || false,
        id_verified:        !form.fayda_id_verified && (form.id_verified_attested || false),
        health_verified:    trustPreview.health_verified,
        background_checked: form.criminal_record_clean,
        // Trust score computed locally from documents
        trust_score:        trustPreview.score,
        trust_tier:         trustPreview.tier.toLowerCase(),
        availability_status: 'available',
      };

      const token = userToken || (await AsyncStorage.getItem('userToken'));
      const res = await fetch(`${PARTY_URL}/domestic-workers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...(token ? {Authorization: `Bearer ${String(token).replace(/^Bearer\s+/i, '').trim()}`} : {}),
        },
        body: JSON.stringify(workerPayload),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok && res.status !== 201) {
        // 409 = profile already exists for this worker phone
        if (res.status === 409) {
          Alert.alert(
            'Already registered',
            'A worker with this phone number is already on your roster.',
          );
          return;
        }
        Alert.alert(
          'Registration failed',
          (typeof data?.message === 'string' ? data.message : null) ||
          `Server error ${res.status}. Please try again.`,
        );
        return;
      }

      // ── Save trust meta locally for roster display ─────────────────────────
      const workerKey = form.phone.trim() || form.full_name.trim();
      await saveCandidateTrustMeta(workerKey, {
        trust_score:      trustPreview.score,
        trust_tier:       trustPreview.tier,
        id_verified:      trustPreview.id_verified,
        health_verified:  trustPreview.health_verified,
        tb_tested:        trustPreview.tb_tested,
        id_type:          form.id_type,
        id_num:           form.id_num,
        full_name:        form.full_name.trim(),
        offered_services: form.offered_services,
        notes:            verificationNotes,
      });

      const partyId = data?.party_id || data?.data?.party_id || '';
      Alert.alert(
        '✓ Worker Registered',
        `${form.full_name.trim()} added to your roster with Trust Score ${trustPreview.score}/100 (${trustPreview.tier}).` +
        (partyId ? `\n\nParty ID: ${partyId}` : ''),
        [{text: 'View Roster', onPress: () => navigation.navigate('my-domestic-workers')}],
      );
    } catch (err) {
      Alert.alert('Error', err?.message || 'Registration failed. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── Step renderers ──────────────────────────────────────────────────────────

  const renderPersonal = () => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Personal Information</Text>

      <SectionLabel icon="account-outline" color={t.primary}>Identity</SectionLabel>
      <Field label="Full name" required error={errors.full_name}>
        <TextInput style={[styles.input, errors.full_name && styles.inputError]}
          value={form.full_name} onChangeText={v => set('full_name', v)}
          placeholder="e.g. Almaz Bekele" placeholderTextColor={t.textSoft}
          editable={!viewOnly} autoCapitalize="words" />
      </Field>
      <View style={styles.row2}>
        <View style={{flex: 1}}>
          <Field label="Phone" required={!form.email.trim()} error={errors.phone}>
            <TextInput style={[styles.input, errors.phone && styles.inputError]}
              value={form.phone} onChangeText={v => set('phone', v)}
              placeholder="+2519…" placeholderTextColor={t.textSoft}
              keyboardType="phone-pad" editable={!viewOnly} />
          </Field>
        </View>
        <View style={{flex: 1}}>
          <Field label="Age" error={errors.age}>
            <TextInput style={[styles.input, errors.age && styles.inputError]}
              value={form.age} onChangeText={v => set('age', v.replace(/[^\d]/g, ''))}
              placeholder="e.g. 26" placeholderTextColor={t.textSoft}
              keyboardType="number-pad" editable={!viewOnly} />
          </Field>
        </View>
      </View>
      <Field label="Email" required={!form.phone.trim()}>
        <TextInput style={styles.input} value={form.email}
          onChangeText={v => set('email', v)} placeholder="optional if phone is set"
          placeholderTextColor={t.textSoft} keyboardType="email-address"
          autoCapitalize="none" editable={!viewOnly} />
      </Field>
      <Field label="Gender">
        <ChipRow options={GENDERS} value={form.gender} onChange={v => set('gender', v)} disabled={viewOnly} />
      </Field>
      <Field label="Location / Subcity">
        <TextInput style={styles.input} value={form.location}
          onChangeText={v => set('location', v)} placeholder="Bole, Addis Ababa"
          placeholderTextColor={t.textSoft} editable={!viewOnly} />
      </Field>
      <Field label="Education">
        <TextInput style={styles.input} value={form.education}
          onChangeText={v => set('education', v)} placeholder="High School / TVET"
          placeholderTextColor={t.textSoft} editable={!viewOnly} />
      </Field>

      <SectionLabel icon="camera-outline" color="#9C27B0">Profile Photo</SectionLabel>
      <PhotoPick label="Profile photo (optional)" uri={form.profile_photo}
        onPick={() => pick('profile_photo')} disabled={viewOnly} />

      <SectionLabel icon="phone-alert-outline" color="#DC2626">Emergency Contact</SectionLabel>
      <Field label="Contact name">
        <TextInput style={styles.input} value={form.emergency_name}
          onChangeText={v => set('emergency_name', v)} placeholder="Relative / guardian name"
          placeholderTextColor={t.textSoft} editable={!viewOnly} autoCapitalize="words" />
      </Field>
      <Field label="Relation">
        <ChipRow options={RELATION_OPTS} value={form.emergency_relation}
          onChange={v => set('emergency_relation', v)} disabled={viewOnly} />
      </Field>
      <Field label="Contact phone">
        <TextInput style={styles.input} value={form.emergency_phone}
          onChangeText={v => set('emergency_phone', v)} placeholder="+2519…"
          placeholderTextColor={t.textSoft} keyboardType="phone-pad" editable={!viewOnly} />
      </Field>
    </View>
  );

  const renderServices = () => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Services & Skills</Text>

      <SectionLabel icon="briefcase-outline" color={t.primary}>Service Type *</SectionLabel>
      {errors.offered_services
        ? <Text style={styles.errorText}>{errors.offered_services}</Text>
        : null}
      <ServiceChipRow options={SERVICE_OPTIONS} value={form.offered_services}
        onChange={v => set('offered_services', v)} disabled={viewOnly} />

      <SectionLabel icon="home-outline" color="#7C3AED">Work Arrangement *</SectionLabel>
      {errors.employment_type
        ? <Text style={styles.errorText}>{errors.employment_type}</Text>
        : null}
      <ChipRow options={ARRANGEMENT_OPTIONS} value={form.employment_type}
        onChange={v => set('employment_type', v)} disabled={viewOnly} />

      {/* Part-time days — shown only when part-time selected */}
      {form.employment_type === 'part-time' && (
        <Field label="Available days (part-time)">
          <ChipRow options={WORKING_DAYS} value={form.available_days}
            onChange={v => set('available_days', v)} disabled={viewOnly} multi />
        </Field>
      )}

      <Toggle label="Accepts live-in arrangement"
        value={form.accepts_live_in} onChange={v => set('accepts_live_in', v)} disabled={viewOnly} />

      <View style={styles.row2}>
        <View style={{flex: 1}}>
          <Field label="Experience (years)">
            <TextInput style={styles.input} value={form.experience_years}
              onChangeText={v => set('experience_years', v.replace(/[^\d]/g, ''))}
              placeholder="0" placeholderTextColor={t.textSoft}
              keyboardType="number-pad" editable={!viewOnly} />
          </Field>
        </View>
        <View style={{flex: 1}}>
          <Field label="Expected salary (ETB)" error={errors.salary_expectation}>
            <TextInput style={[styles.input, errors.salary_expectation && styles.inputError]}
              value={form.salary_expectation}
              onChangeText={v => set('salary_expectation', v.replace(/[^\d]/g, ''))}
              placeholder="e.g. 4000" placeholderTextColor={t.textSoft}
              keyboardType="number-pad" editable={!viewOnly} />
          </Field>
        </View>
      </View>

      <SectionLabel icon="star-outline" color={t.success}>Skills & Certifications</SectionLabel>
      <ChipRow options={SKILL_OPTIONS} value={form.special_skills}
        onChange={v => set('special_skills', v)} disabled={viewOnly} multi />

      <View style={styles.noteBox}>
        <MaterialCommunityIcons name="information-outline" size={15} color={t.primary} />
        <Text style={styles.noteText}>
          Selected services and skills are shown to households as anonymized trust signals.
        </Text>
      </View>
    </View>
  );

  const renderId = () => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>ID Verification</Text>

      <SectionLabel icon="card-account-details-outline" color={t.primary}>Identity Document</SectionLabel>

      {/* ID Type — Fayda = +30 pts, others = +15 pts */}
      <Field label="ID type">
        <ChipRow options={ID_TYPES} value={form.id_type}
          onChange={v => {
            set('id_type', v);
            // Reset fayda flag — only confirmed via in-person attestation toggle below
            set('fayda_id_verified', false);
          }}
          disabled={viewOnly} />
      </Field>

      {/* Points badge */}
      <View style={styles.idTrustBadge}>
        <MaterialCommunityIcons
          name={form.fayda_id_verified ? 'shield-check' : form.id_verified_attested ? 'shield-half-full' : 'shield-outline'}
          size={15}
          color={form.fayda_id_verified ? t.success : form.id_verified_attested ? t.primary : t.textSoft}
        />
        <Text style={[styles.idTrustBadgeText, {
          color: form.fayda_id_verified ? t.success
               : form.id_verified_attested ? t.primary
               : t.textMuted,
        }]}>
          {form.fayda_id_verified
            ? '✓ Fayda verified — +30 pts (highest trust)'
            : form.id_verified_attested
            ? '✓ Standard ID confirmed — +15 pts'
            : form.id_type === 'Fayda National ID'
            ? 'Fayda National ID selected — confirm below (+30 pts)'
            : '+15 pts — confirm ID in person below'}
        </Text>
      </View>
      <Field label="ID number" required error={errors.id_num}>
        <TextInput style={[styles.input, errors.id_num && styles.inputError]}
          value={form.id_num} onChangeText={v => set('id_num', v)}
          placeholder="ID / document number" placeholderTextColor={t.textSoft}
          editable={!viewOnly} />
      </Field>
      <Field label="Expiry date (optional)">
        <TextInput style={styles.input} value={form.id_expiry}
          onChangeText={v => set('id_expiry', v)} placeholder="DD/MM/YYYY"
          placeholderTextColor={t.textSoft} editable={!viewOnly} />
      </Field>
      <View style={styles.row2}>
        <View style={{flex: 1}}>
          <Text style={styles.photoRowLabel}>Front of ID *</Text>
          <PhotoPick label="Front of ID *" uri={form.id_front_photo}
            onPick={() => pick('id_front_photo')} disabled={viewOnly} />
          {errors.id_front_photo
            ? <Text style={styles.errorText}>{errors.id_front_photo}</Text>
            : null}
        </View>
        <View style={{flex: 1}}>
          <Text style={styles.photoRowLabel}>Back of ID</Text>
          <PhotoPick label="Back of ID" uri={form.id_back_photo}
            onPick={() => pick('id_back_photo')} disabled={viewOnly} />
        </View>
      </View>

      <Toggle label="Criminal record check passed"
        value={form.criminal_record_clean} onChange={v => set('criminal_record_clean', v)}
        disabled={viewOnly} />
      <Toggle label="Address verified by kebele"
        value={form.address_verified} onChange={v => set('address_verified', v)}
        disabled={viewOnly} />

      {/* In-person ID attestation — broker confirms they saw the physical document */}
      <View style={styles.attestationBox}>
        <View style={styles.attestationHeader}>
          <MaterialCommunityIcons name="account-check-outline" size={16} color={t.primary} />
          <Text style={styles.attestationTitle}>In-Person ID Attestation</Text>
        </View>
        <Text style={styles.attestationDesc}>
          As the registered broker, confirm you have physically seen and verified this worker's
          {form.id_type === 'Fayda National ID' ? ' Fayda National ID card' : ' identification document'}.
          {'\n'}This sets their ID as broker-verified and adds {form.id_type === 'Fayda National ID' ? '30' : '15'} trust points.
        </Text>
        <Toggle
          label={form.id_type === 'Fayda National ID'
            ? 'I have verified the Fayda ID in person (+30 pts)'
            : 'I have verified this ID document in person (+15 pts)'}
          value={form.id_type === 'Fayda National ID' ? form.fayda_id_verified : form.id_verified_attested}
          onChange={v => {
            if (form.id_type === 'Fayda National ID') {
              set('fayda_id_verified', v);
              set('id_verified_attested', v);
            } else {
              set('id_verified_attested', v);
              set('fayda_id_verified', false);
            }
          }}
          disabled={viewOnly}
        />
      </View>

      <SectionLabel icon="account-supervisor-outline" color="#7C3AED">Guarantor Details</SectionLabel>
      <Field label="Guarantor name">
        <TextInput style={styles.input} value={form.guarantor_name}
          onChangeText={v => set('guarantor_name', v)} placeholder="Guarantor full name"
          placeholderTextColor={t.textSoft} editable={!viewOnly} autoCapitalize="words" />
      </Field>
      <Field label="Guarantor phone">
        <TextInput style={styles.input} value={form.guarantor_phone}
          onChangeText={v => set('guarantor_phone', v)} placeholder="+2519…"
          placeholderTextColor={t.textSoft} keyboardType="phone-pad" editable={!viewOnly} />
      </Field>
      <Text style={styles.photoRowLabel}>Guarantor ID photo</Text>
      <PhotoPick label="Guarantor ID" uri={form.guarantor_id_photo}
        onPick={() => pick('guarantor_id_photo')} disabled={viewOnly} />

      <View style={styles.noteBox}>
        <MaterialCommunityIcons name="shield-lock-outline" size={15} color={t.primary} />
        <Text style={styles.noteText}>
          ID and guarantor photos are stored securely with the broker.
          Households only see anonymized trust signals — never the raw documents.
        </Text>
      </View>
    </View>
  );

  const renderHealth = () => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Health Documents & Badges</Text>

      <SectionLabel icon="file-certificate-outline" color={t.success}>Medical Certificate *</SectionLabel>
      <PhotoPick label="Upload medical certificate *" uri={form.medical_cert_photo}
        onPick={() => pick('medical_cert_photo')} disabled={viewOnly} />
      {errors.medical_cert_photo
        ? <Text style={styles.errorText}>{errors.medical_cert_photo}</Text>
        : null}
      <View style={styles.row2}>
        <View style={{flex: 1}}>
          <Field label="Issue date">
            <TextInput style={styles.input} value={form.medical_cert_date}
              onChangeText={v => set('medical_cert_date', v)} placeholder="DD/MM/YYYY"
              placeholderTextColor={t.textSoft} editable={!viewOnly} />
          </Field>
        </View>
        <View style={{flex: 1}}>
          <Field label="Expiry">
            <TextInput style={styles.input} value={form.medical_cert_expiry}
              onChangeText={v => set('medical_cert_expiry', v)} placeholder="DD/MM/YYYY"
              placeholderTextColor={t.textSoft} editable={!viewOnly} />
          </Field>
        </View>
      </View>
      <Field label="Health status">
        <ChipRow options={HEALTH_STATUS} value={form.health_status}
          onChange={v => set('health_status', v)} disabled={viewOnly} />
      </Field>
      <Field label="Clinic / hospital">
        <TextInput style={styles.input} value={form.clinic_name}
          onChangeText={v => set('clinic_name', v)} placeholder="Clinic name"
          placeholderTextColor={t.textSoft} editable={!viewOnly} />
      </Field>

      <SectionLabel icon="lungs" color="#DC2626">TB Test (required for live-in)</SectionLabel>
      <Field label="TB result" required error={errors.tb_result}>
        <ChipRow options={TB_RESULTS} value={form.tb_result}
          onChange={v => set('tb_result', v)} disabled={viewOnly} />
      </Field>
      <View style={styles.row2}>
        <View style={{flex: 1}}>
          <Field label="TB test date">
            <TextInput style={styles.input} value={form.tb_test_date}
              onChangeText={v => set('tb_test_date', v)} placeholder="DD/MM/YYYY"
              placeholderTextColor={t.textSoft} editable={!viewOnly} />
          </Field>
        </View>
        <View style={{flex: 1}}>
          <Text style={styles.photoRowLabel}>TB test document</Text>
          <PhotoPick label="TB doc" uri={form.tb_test_photo}
            onPick={() => pick('tb_test_photo')} disabled={viewOnly} />
        </View>
      </View>

      <Toggle label="HIV test done (with written consent)"
        value={form.hiv_tested} onChange={v => set('hiv_tested', v)} disabled={viewOnly} />

      <SectionLabel icon="medical-bag" color="#9C27B0">First Aid Certificate</SectionLabel>
      <PhotoPick label="First aid certificate (optional)" uri={form.first_aid_cert_photo}
        onPick={() => pick('first_aid_cert_photo')} disabled={viewOnly} />

      <Field label="Additional notes">
        <TextInput style={[styles.input, {height: 80, textAlignVertical: 'top', paddingTop: 10}]}
          value={form.notes} onChangeText={v => set('notes', v)}
          placeholder="Internal notes (not visible to household)"
          placeholderTextColor={t.textSoft} multiline editable={!viewOnly} />
      </Field>
    </View>
  );

  const renderReview = () => {
    const serviceNames = form.offered_services
      .map(id => SERVICE_OPTIONS.find(s => s.id === id)?.label || id)
      .join(', ');
    const arrangementLabel = ARRANGEMENT_OPTIONS.find(a => a.id === form.employment_type)?.label || form.employment_type;
    const tierColor = {gold: '#D97706', silver: '#64748B', bronze: '#92400E', probation: '#DC2626'}[trustPreview.tier.toLowerCase()] || t.primary;

    return (
      <View>
        {/* Trust score hero */}
        <View style={[styles.card, {marginBottom: 12}]}>
          <Text style={styles.cardTitle}>Trust Score Preview</Text>
          <View style={styles.trustHero}>
            <View style={{alignItems: 'center', marginRight: 16}}>
              <Text style={[styles.trustScore, {color: tierColor}]}>{trustPreview.score}</Text>
              <Text style={styles.trustSub}>/ 100</Text>
            </View>
            <View style={{flex: 1}}>
              <Text style={[styles.trustTier, {color: tierColor}]}>{trustPreview.tier.toUpperCase()}</Text>
              <Text style={styles.trustSub}>Based on documents provided</Text>
              <View style={styles.flagRow}>
                {[
                  {label: 'ID',      ok: trustPreview.id_verified,  icon: 'card-account-details'},
                  {label: 'Health',  ok: trustPreview.health_verified, icon: 'heart-pulse'},
                  {label: 'TB',      ok: trustPreview.tb_tested,    icon: 'lungs'},
                  {label: 'Guarantor', ok: trustPreview.has_guarantor, icon: 'account-supervisor'},
                ].map(f => (
                  <View key={f.label} style={[styles.flag, f.ok && styles.flagOn]}>
                    <MaterialCommunityIcons name={f.icon} size={13}
                      color={f.ok ? t.success : t.textSoft} />
                    <Text style={[styles.flagText, {color: f.ok ? t.success : t.textSoft}]}>
                      {f.label}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        </View>

        {/* Anonymized profile preview */}
        <View style={[styles.card, {marginBottom: 12, borderColor: t.primarySoft, borderWidth: 2}]}>
          <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 8}}>
            <MaterialCommunityIcons name="eye-outline" size={18} color={t.primary} />
            <Text style={[styles.cardTitle, {color: t.primary, marginBottom: 0}]}>
              Anonymized Household View
            </Text>
          </View>
          <Text style={styles.anonNote}>
            This is how households will see this worker — name and contact hidden.
          </Text>
          {[
            ['Role',         serviceNames || '—'],
            ['Arrangement',  arrangementLabel],
            ['Experience',   form.experience_years ? `${form.experience_years} years` : 'Not specified'],
            ['Expected Salary', form.salary_expectation ? `${Number(form.salary_expectation).toLocaleString()} ETB/mo` : 'Not specified'],
            ['Skills',       form.special_skills.join(', ') || '—'],
            ['ID Verified',  trustPreview.id_verified ? '✓ Yes' : '✗ No'],
            ['Health Cert',  trustPreview.health_verified ? '✓ Yes' : '✗ No'],
            ['TB Tested',    trustPreview.tb_tested ? '✓ Negative' : '✗ No'],
          ].map(([k, v]) => (
            <ReviewRow key={k} k={k} v={v} />
          ))}
        </View>

        {/* Full registration summary */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Registration Summary</Text>
          {[
            ['Full Name',      form.full_name],
            ['Phone',          form.phone || '—'],
            ['Gender',         form.gender],
            ['Age',            form.age || '—'],
            ['Location',       form.location || '—'],
            ['Education',      form.education || '—'],
            ['Emergency',      form.emergency_name ? `${form.emergency_name} (${form.emergency_relation}) ${form.emergency_phone}` : '—'],
            ['ID Type',        form.id_type],
            ['ID Number',      form.id_num || '—'],
            ['Guarantor',      form.guarantor_name ? `${form.guarantor_name} · ${form.guarantor_phone}` : '—'],
            ['Health Status',  form.health_status],
            ['TB Result',      form.tb_result],
            ['HIV Tested',     form.hiv_tested ? 'Yes (consent given)' : 'No'],
          ].map(([k, v]) => (
            <ReviewRow key={k} k={k} v={v} />
          ))}
        </View>
      </View>
    );
  };

  // ── Main render ─────────────────────────────────────────────────────────────
  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="dark-content" backgroundColor={t.bg} />

      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={back}>
          <MaterialCommunityIcons name="arrow-left" size={22} color={t.text} />
        </TouchableOpacity>
        <View style={{flex: 1}}>
          <Text style={styles.title}>{viewOnly ? 'Worker Profile' : 'Register Worker'}</Text>
          <Text style={styles.subtitle}>
            {viewOnly ? 'Roster view' : `${STEPS[step].label} · step ${step + 1} of ${STEPS.length}`}
          </Text>
        </View>
      </View>

      {/* Step progress bar */}
      {!viewOnly && (
        <View style={styles.stepBar}>
          {STEPS.map((s, i) => (
            <TouchableOpacity
              key={s.key}
              style={styles.stepItem}
              onPress={() => i < step && setStep(i)}>
              <View style={[styles.stepDot, {
                backgroundColor: i < step ? t.success : i === step ? t.primary : t.border,
              }]}>
                {i < step
                  ? <MaterialCommunityIcons name="check" size={12} color="#fff" />
                  : <MaterialCommunityIcons name={s.icon} size={12} color="#fff" />}
              </View>
              <Text style={[styles.stepLabel, {
                color: i === step ? t.primary : i < step ? t.success : t.textSoft,
              }]}>
                {s.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Scrollable content */}
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled">

        {step === 0 && renderPersonal()}
        {step === 1 && renderServices()}
        {step === 2 && renderId()}
        {step === 3 && renderHealth()}
        {step === 4 && renderReview()}

        {!viewOnly && (
          <View style={styles.navRow}>
            {step > 0 && (
              <TouchableOpacity style={styles.secondaryBtn} onPress={back}>
                <Text style={styles.secondaryText}>Back</Text>
              </TouchableOpacity>
            )}
            {step < STEPS.length - 1 ? (
              <TouchableOpacity style={styles.primaryBtn} onPress={next}>
                <Text style={styles.primaryText}>Continue</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.primaryBtn, loading && {opacity: 0.6}]}
                disabled={loading}
                onPress={onSubmit}>
                {loading
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={styles.primaryText}>Register Worker</Text>}
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root:        {flex: 1, backgroundColor: t.bg},
  topBar:      {flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: 12, paddingTop: 10, paddingBottom: 8},
  backBtn:     {width: 40, height: 40, borderRadius: 20, backgroundColor: t.surface,
    borderWidth: 1, borderColor: t.border, alignItems: 'center', justifyContent: 'center'},
  title:       {fontFamily: 'Nunito-Bold', fontSize: scale(18), color: t.text},
  subtitle:    {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: t.textMuted, marginTop: 1},
  // Step bar
  stepBar:     {flexDirection: 'row', paddingHorizontal: 10, paddingBottom: 8, backgroundColor: t.surface,
    borderBottomWidth: 1, borderBottomColor: t.borderSoft},
  stepItem:    {flex: 1, alignItems: 'center'},
  stepDot:     {width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center'},
  stepLabel:   {marginTop: 4, fontFamily: 'Kanit-Regular', fontSize: scale(9), textAlign: 'center'},
  // Scroll + card
  scroll:      {padding: 16, paddingBottom: 48},
  card:        {backgroundColor: t.surface, borderRadius: t.radius, borderWidth: 1,
    borderColor: t.borderSoft, padding: 14, ...t.shadow},
  cardTitle:   {fontFamily: 'JosefinSans-Bold', fontSize: scale(15), color: t.text, marginBottom: 12},
  // Section label
  sectionLabel:{flexDirection: 'row', alignItems: 'center', gap: 6,
    marginTop: 12, marginBottom: 8, paddingBottom: 6,
    borderBottomWidth: 1, borderBottomColor: t.borderSoft},
  sectionLabelText: {fontFamily: 'Nunito-Bold', fontSize: scale(12)},
  // Field
  field:       {marginBottom: 12},
  label:       {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: t.textMuted, marginBottom: 6},
  input:       {borderWidth: 1, borderColor: t.border, backgroundColor: '#FAFBFC',
    borderRadius: t.radiusSm, paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 12 : 10,
    fontFamily: 'Kanit-Regular', fontSize: scale(13), color: t.text},
  inputError:  {borderColor: t.danger},
  errorText:   {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: t.danger, marginTop: 3},
  // Chips
  chipRow:     {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  chip:        {borderWidth: 1, borderColor: t.border, backgroundColor: '#FAFBFC',
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999},
  chipOn:      {backgroundColor: t.primarySoft, borderColor: t.primary},
  chipText:    {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: t.textMuted},
  chipTextOn:  {color: t.primary, fontFamily: 'Nunito-Bold'},
  // Service grid chips
  serviceGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 8},
  serviceChip: {width: '46%', flexDirection: 'row', alignItems: 'center', gap: 8,
    borderWidth: 1, borderColor: t.border, backgroundColor: '#FAFBFC',
    paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12},
  serviceChipOn:     {backgroundColor: t.primarySoft, borderColor: t.primary},
  serviceChipText:   {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: t.textMuted, flex: 1},
  serviceChipTextOn: {color: t.primary, fontFamily: 'Nunito-Bold'},
  // Photo
  photoRowLabel: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: t.textMuted, marginBottom: 4, marginTop: 4},
  idTrustBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: t.primarySoft, borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 6, marginBottom: 12,
  },
  idTrustBadgeText: {fontFamily: 'Kanit-Regular', fontSize: scale(11), flex: 1},
  attestationBox: {
    borderWidth: 1.5, borderColor: t.primary + '40',
    backgroundColor: t.primarySoft, borderRadius: 14,
    padding: 14, marginTop: 8, marginBottom: 8,
  },
  attestationHeader: {flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8},
  attestationTitle:  {fontFamily: 'Nunito-Bold', fontSize: scale(12), color: t.primary},
  attestationDesc:   {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: t.textMuted, lineHeight: scale(16), marginBottom: 10},
  photoBox:    {height: 110, borderRadius: 12, borderWidth: 1.5, borderColor: t.border,
    borderStyle: 'dashed', overflow: 'hidden', backgroundColor: '#FAFBFC', marginBottom: 10},
  photoImg:    {width: '100%', height: '100%'},
  photoEmpty:  {flex: 1, alignItems: 'center', justifyContent: 'center', padding: 8},
  photoLabel:  {marginTop: 4, fontFamily: 'Kanit-Regular', fontSize: scale(10),
    color: t.textSoft, textAlign: 'center'},
  // Toggle
  toggleRow:   {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 10, borderTopWidth: 1, borderTopColor: t.borderSoft},
  toggleLabel: {flex: 1, fontFamily: 'Kanit-Regular', fontSize: scale(12), color: t.text},
  toggle:      {width: 28, height: 28, borderRadius: 14, backgroundColor: t.textSoft,
    alignItems: 'center', justifyContent: 'center'},
  toggleOn:    {backgroundColor: t.success},
  // Note box
  noteBox:     {flexDirection: 'row', gap: 8, backgroundColor: t.primarySoft,
    borderRadius: 10, padding: 10, marginTop: 8},
  noteText:    {flex: 1, fontFamily: 'Kanit-Regular', fontSize: scale(11),
    color: t.textMuted, lineHeight: scale(15)},
  // Row layout
  row2:        {flexDirection: 'row', gap: 10},
  // Trust hero
  trustHero:   {flexDirection: 'row', alignItems: 'flex-start', gap: 12,
    backgroundColor: t.primarySoft, borderRadius: 14, padding: 14, marginBottom: 12},
  trustScore:  {fontFamily: 'JosefinSans-Bold', fontSize: scale(36)},
  trustTier:   {fontFamily: 'Nunito-Bold', fontSize: scale(14)},
  trustSub:    {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: t.textMuted, marginTop: 2},
  flagRow:     {flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8},
  flag:        {flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 8, paddingVertical: 5, borderRadius: 999, backgroundColor: t.borderSoft},
  flagOn:      {backgroundColor: t.successSoft},
  flagText:    {fontFamily: 'Kanit-Regular', fontSize: scale(9)},
  // Anon note
  anonNote:    {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: t.textMuted,
    marginBottom: 10, backgroundColor: t.primarySoft, borderRadius: 8, padding: 8},
  // Review rows
  reviewRow:   {flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 8, borderTopWidth: 1, borderTopColor: t.borderSoft},
  reviewKey:   {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: t.textMuted, flex: 1},
  reviewVal:   {flex: 1.4, textAlign: 'right', fontFamily: 'Nunito-Bold',
    fontSize: scale(11), color: t.text, marginLeft: 12},
  // Nav
  navRow:      {flexDirection: 'row', gap: 10, marginTop: 16},
  secondaryBtn:{flex: 1, height: 50, borderRadius: 14, borderWidth: 1,
    borderColor: t.border, backgroundColor: t.surface,
    alignItems: 'center', justifyContent: 'center'},
  secondaryText: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: t.text},
  primaryBtn:  {flex: 1.4, height: 50, borderRadius: 14, backgroundColor: t.primary,
    alignItems: 'center', justifyContent: 'center'},
  primaryText: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#fff'},
});
