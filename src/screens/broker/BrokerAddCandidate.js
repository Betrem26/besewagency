/**
 * Broker Add Candidate — multi-step registration
 * Personal → National ID → Health → Review
 * Submits POST /employer/candidates/manual + local trust meta for list display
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
import {PartyContext} from '../../Hooks/useContext/PartyContext';
import {calculateTrustScore} from '../../Hooks/useContext/TrustScoreContext';
import {JOB_ROLE_OPTIONS} from '../../styles/brokerTheme';
import {hh, hhShadow} from '../../styles/householdTheme';
import {
  saveCandidateTrustMeta,
  tierFromScore,
} from '../../utils/brokerCandidateTrust';

/** Household tokens under brokerTheme key names used in this screen */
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

const STEPS = [
  {key: 'personal', label: 'Personal', icon: 'account-outline'},
  {key: 'id', label: 'National ID', icon: 'card-account-details-outline'},
  {key: 'health', label: 'Health', icon: 'heart-pulse'},
  {key: 'review', label: 'Review', icon: 'check-circle-outline'},
];

const GENDERS = [
  {id: 'female', label: 'Female'},
  {id: 'male', label: 'Male'},
  {id: 'other', label: 'Other'},
];

const ID_TYPES = ['National ID', 'Kebele ID', 'Passport', 'Driving Licence'];
const HEALTH_STATUS = ['Fit for Work', 'Fit with Conditions', 'Pending'];
const TB_RESULTS = ['Negative', 'Positive', 'Inconclusive'];

function Field({label, required, children}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}
        {required ? <Text style={{color: t.danger}}> *</Text> : null}
      </Text>
      {children}
    </View>
  );
}

function ChipRow({options, value, onChange, disabled}) {
  return (
    <View style={styles.chipRow}>
      {options.map(opt => {
        const id = typeof opt === 'string' ? opt : opt.id;
        const label = typeof opt === 'string' ? opt : opt.label;
        const on = value === id;
        return (
          <TouchableOpacity
            key={id}
            disabled={disabled}
            style={[styles.chip, on && styles.chipOn]}
            onPress={() => onChange(id)}>
            <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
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
        <Image source={{uri}} style={styles.photoImg} />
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
        <MaterialCommunityIcons
          name={value ? 'check' : 'close'}
          size={14}
          color="#fff"
        />
      </View>
    </TouchableOpacity>
  );
}

export default function BrokerAddCandidate({navigation, route}) {
  const {registerCandidateManual} = useContext(PartyContext);
  const preview = route?.params?.preview;
  const viewOnly = route?.params?.mode === 'view' && !!preview;

  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    full_name: preview?.full_name || '',
    phone: preview?.phone || preview?.loginPhone || '',
    email: preview?.email || '',
    gender: preview?.gender || 'female',
    position: preview?.position || 'Housemaid',
    location: preview?.location || 'Addis Ababa',
    education: preview?.education || '',
    salary: preview?.salary != null ? String(preview.salary) : '',
    notes: preview?.notes || '',
    // National ID
    id_type: 'National ID',
    id_num: '',
    id_expiry: '',
    id_front_photo: '',
    id_back_photo: '',
    criminal_record_clean: false,
    address_verified: false,
    // Health
    medical_cert_photo: '',
    medical_cert_date: '',
    medical_cert_expiry: '',
    health_status: 'Fit for Work',
    clinic_name: '',
    tb_result: 'Negative',
    tb_test_date: '',
    tb_test_photo: '',
    hiv_tested: false,
    first_aid_cert_photo: '',
  });

  const set = (k, v) => setForm(p => ({...p, [k]: v}));

  const pick = async field => {
    Alert.alert(
      'Upload Document Photo',
      'Choose photo source:',
      [
        {
          text: '📷 Take Photo (Camera)',
          onPress: async () => {
            try {
              const res = await launchCamera({mediaType: 'photo', quality: 0.8, saveToPhotos: false});
              if (res.assets?.[0]?.uri) set(field, res.assets[0].uri);
            } catch (e) {
              console.log('Camera error', e);
            }
          },
        },
        {
          text: '🖼️ Choose from Gallery',
          onPress: async () => {
            try {
              const res = await launchImageLibrary({mediaType: 'photo', selectionLimit: 1});
              if (res.assets?.[0]?.uri) set(field, res.assets[0].uri);
            } catch (e) {
              console.log('Gallery error', e);
            }
          },
        },
        {text: 'Cancel', style: 'cancel'},
      ],
    );
  };

  const trustPreview = useMemo(() => {
    const scoreData = {
      national_id_verified: !!form.id_num && !!form.id_front_photo,
      address_verified: !!form.address_verified,
      criminal_record_clean: !!form.criminal_record_clean,
      biometric_matched: !!form.id_front_photo,
      medical_cert_valid:
        !!form.medical_cert_photo && form.health_status === 'Fit for Work',
      tb_test_negative: form.tb_result === 'Negative',
      additional_tests_done: !!form.hiv_tested,
      first_aid_certified: !!form.first_aid_cert_photo,
      family_refs_verified: false,
      employer_refs_positive: false,
      community_ref_verified: false,
      peer_refs_verified: false,
      avg_rating: 0,
      completion_rate: 0,
      punctuality_score: 0,
      reliability_score: 0,
      no_disputes: true,
      positive_feedback_ratio: 0,
      training_completed: false,
      platform_engagement: 1,
    };
    const {total} = calculateTrustScore(scoreData);
    return {
      score: total,
      tier: tierFromScore(total),
      id_verified: scoreData.national_id_verified,
      health_verified: scoreData.medical_cert_valid,
      tb_tested: scoreData.tb_test_negative,
      scoreData,
    };
  }, [form]);

  const validateStep = () => {
    if (step === 0) {
      if (form.full_name.trim().length < 2) return 'Enter full name.';
      if (!form.phone.trim() && !form.email.trim())
        return 'Phone or email is required.';
    }
    if (step === 1) {
      if (!form.id_num.trim()) return 'Enter National ID / document number.';
      if (!form.id_front_photo) return 'Upload front of ID photo.';
    }
    if (step === 2) {
      if (!form.medical_cert_photo) return 'Upload medical certificate.';
      if (!form.tb_result) return 'Select TB test result.';
    }
    return null;
  };

  const next = () => {
    const err = validateStep();
    if (err) {
      Alert.alert('Incomplete', err);
      return;
    }
    setStep(s => Math.min(s + 1, STEPS.length - 1));
  };

  const back = () => {
    if (step === 0) navigation.goBack();
    else setStep(s => s - 1);
  };

  const onSubmit = async () => {
    if (viewOnly) {
      navigation.goBack();
      return;
    }
    const err = validateStep();
    if (err) {
      Alert.alert('Incomplete', err);
      return;
    }
    setLoading(true);
    try {
      const verificationNotes = [
        form.notes.trim(),
        `ID: ${form.id_type} ${form.id_num}${form.id_expiry ? ` (exp ${form.id_expiry})` : ''}`,
        `ID verified photo: ${form.id_front_photo ? 'yes' : 'no'}`,
        `Criminal check clean: ${form.criminal_record_clean ? 'yes' : 'no'}`,
        `Address verified: ${form.address_verified ? 'yes' : 'no'}`,
        `Health: ${form.health_status}${form.clinic_name ? ` @ ${form.clinic_name}` : ''}`,
        `TB: ${form.tb_result}${form.tb_test_date ? ` (${form.tb_test_date})` : ''}`,
        `HIV tested: ${form.hiv_tested ? 'yes' : 'no'}`,
        `Trust score: ${trustPreview.score}/100 (${trustPreview.tier})`,
      ]
        .filter(Boolean)
        .join('\n');

      const payload = {
        full_name: form.full_name.trim(),
        ...(form.phone.trim() ? {phone: form.phone.trim()} : {}),
        ...(form.email.trim() ? {email: form.email.trim().toLowerCase()} : {}),
        gender: form.gender,
        position: form.position,
        department: 'Domestic',
        location: form.location.trim() || undefined,
        education: form.education.trim() || undefined,
        notes: verificationNotes,
        employment_type: 'full_time',
        salary_currency: 'ETB',
        salary_period: 'monthly',
        ...(form.salary ? {salary: Number(form.salary)} : {}),
      };

      const res = await registerCandidateManual(payload);
      if (!res?.success) {
        Alert.alert('Not registered', res?.message || 'Party rejected the candidate.');
        return;
      }

      const key = form.phone.trim() || form.email.trim() || form.full_name.trim();
      await saveCandidateTrustMeta(key, {
        trust_score: trustPreview.score,
        trust_tier: trustPreview.tier,
        id_verified: trustPreview.id_verified,
        health_verified: trustPreview.health_verified,
        tb_tested: trustPreview.tb_tested,
        id_type: form.id_type,
        id_num: form.id_num,
        full_name: form.full_name.trim(),
        position: form.position,
      });

      Alert.alert(
        'Candidate registered',
        `${payload.full_name} added with Trust Score ${trustPreview.score}/100 (${trustPreview.tier}). Party will send invite SMS/email.`,
        [{text: 'View roster', onPress: () => navigation.navigate('broker-cand-home')}],
      );
    } finally {
      setLoading(false);
    }
  };

  const renderPersonal = () => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Personal details</Text>
      <Field label="Full name" required>
        <TextInput
          style={styles.input}
          value={form.full_name}
          onChangeText={v => set('full_name', v)}
          placeholder="e.g. Almaz Bekele"
          placeholderTextColor={t.textSoft}
          editable={!viewOnly}
        />
      </Field>
      <Field label="Phone" required={!form.email.trim()}>
        <TextInput
          style={styles.input}
          value={form.phone}
          onChangeText={v => set('phone', v)}
          placeholder="+2519…"
          placeholderTextColor={t.textSoft}
          keyboardType="phone-pad"
          editable={!viewOnly}
        />
      </Field>
      <Field label="Email" required={!form.phone.trim()}>
        <TextInput
          style={styles.input}
          value={form.email}
          onChangeText={v => set('email', v)}
          placeholder="optional if phone is set"
          placeholderTextColor={t.textSoft}
          keyboardType="email-address"
          autoCapitalize="none"
          editable={!viewOnly}
        />
      </Field>
      <Field label="Gender">
        <ChipRow
          options={GENDERS}
          value={form.gender}
          onChange={v => set('gender', v)}
          disabled={viewOnly}
        />
      </Field>
      <Field label="Role / position">
        <ChipRow
          options={JOB_ROLE_OPTIONS}
          value={form.position}
          onChange={v => set('position', v)}
          disabled={viewOnly}
        />
      </Field>
      <Field label="Location">
        <TextInput
          style={styles.input}
          value={form.location}
          onChangeText={v => set('location', v)}
          placeholder="Addis Ababa / subcity"
          placeholderTextColor={t.textSoft}
          editable={!viewOnly}
        />
      </Field>
      <Field label="Education">
        <TextInput
          style={styles.input}
          value={form.education}
          onChangeText={v => set('education', v)}
          placeholder="High School / TVET"
          placeholderTextColor={t.textSoft}
          editable={!viewOnly}
        />
      </Field>
      <Field label="Expected salary (ETB)">
        <TextInput
          style={styles.input}
          value={form.salary}
          onChangeText={v => set('salary', v.replace(/[^\d]/g, ''))}
          placeholder="optional"
          placeholderTextColor={t.textSoft}
          keyboardType="number-pad"
          editable={!viewOnly}
        />
      </Field>
    </View>
  );

  const renderId = () => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>National ID verification</Text>
      <Field label="ID type">
        <ChipRow
          options={ID_TYPES}
          value={form.id_type}
          onChange={v => set('id_type', v)}
          disabled={viewOnly}
        />
      </Field>
      <Field label="ID number" required>
        <TextInput
          style={styles.input}
          value={form.id_num}
          onChangeText={v => set('id_num', v)}
          placeholder="National ID number"
          placeholderTextColor={t.textSoft}
          editable={!viewOnly}
        />
      </Field>
      <Field label="Expiry (optional)">
        <TextInput
          style={styles.input}
          value={form.id_expiry}
          onChangeText={v => set('id_expiry', v)}
          placeholder="DD/MM/YYYY"
          placeholderTextColor={t.textSoft}
          editable={!viewOnly}
        />
      </Field>
      <View style={styles.photoRow}>
        <View style={{flex: 1}}>
          <PhotoPick
            label="Front of ID *"
            uri={form.id_front_photo}
            disabled={viewOnly}
            onPick={() => pick('id_front_photo')}
          />
        </View>
        <View style={{flex: 1}}>
          <PhotoPick
            label="Back of ID"
            uri={form.id_back_photo}
            disabled={viewOnly}
            onPick={() => pick('id_back_photo')}
          />
        </View>
      </View>
      <Toggle
        label="Criminal record check passed"
        value={form.criminal_record_clean}
        onChange={v => set('criminal_record_clean', v)}
        disabled={viewOnly}
      />
      <Toggle
        label="Address verified by kebele"
        value={form.address_verified}
        onChange={v => set('address_verified', v)}
        disabled={viewOnly}
      />
      <View style={styles.noteBox}>
        <MaterialCommunityIcons name="shield-lock-outline" size={16} color={t.primary} />
        <Text style={styles.noteText}>
          ID photos stay with the broker. Households only see anonymized trust signals.
        </Text>
      </View>
    </View>
  );

  const renderHealth = () => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Health verification</Text>
      <PhotoPick
        label="Medical certificate *"
        uri={form.medical_cert_photo}
        disabled={viewOnly}
        onPick={() => pick('medical_cert_photo')}
      />
      <View style={styles.row2}>
        <View style={{flex: 1}}>
          <Field label="Issue date">
            <TextInput
              style={styles.input}
              value={form.medical_cert_date}
              onChangeText={v => set('medical_cert_date', v)}
              placeholder="DD/MM/YYYY"
              placeholderTextColor={t.textSoft}
              editable={!viewOnly}
            />
          </Field>
        </View>
        <View style={{flex: 1}}>
          <Field label="Expiry">
            <TextInput
              style={styles.input}
              value={form.medical_cert_expiry}
              onChangeText={v => set('medical_cert_expiry', v)}
              placeholder="DD/MM/YYYY"
              placeholderTextColor={t.textSoft}
              editable={!viewOnly}
            />
          </Field>
        </View>
      </View>
      <Field label="Health status">
        <ChipRow
          options={HEALTH_STATUS}
          value={form.health_status}
          onChange={v => set('health_status', v)}
          disabled={viewOnly}
        />
      </Field>
      <Field label="Clinic / hospital">
        <TextInput
          style={styles.input}
          value={form.clinic_name}
          onChangeText={v => set('clinic_name', v)}
          placeholder="Clinic name"
          placeholderTextColor={t.textSoft}
          editable={!viewOnly}
        />
      </Field>
      <Text style={[styles.cardTitle, {marginTop: 8}]}>TB test (live-in)</Text>
      <Field label="TB result" required>
        <ChipRow
          options={TB_RESULTS}
          value={form.tb_result}
          onChange={v => set('tb_result', v)}
          disabled={viewOnly}
        />
      </Field>
      <Field label="TB test date">
        <TextInput
          style={styles.input}
          value={form.tb_test_date}
          onChangeText={v => set('tb_test_date', v)}
          placeholder="DD/MM/YYYY"
          placeholderTextColor={t.textSoft}
          editable={!viewOnly}
        />
      </Field>
      <PhotoPick
        label="TB test document"
        uri={form.tb_test_photo}
        disabled={viewOnly}
        onPick={() => pick('tb_test_photo')}
      />
      <Toggle
        label="HIV test done (with consent)"
        value={form.hiv_tested}
        onChange={v => set('hiv_tested', v)}
        disabled={viewOnly}
      />
      <PhotoPick
        label="First aid certificate"
        uri={form.first_aid_cert_photo}
        disabled={viewOnly}
        onPick={() => pick('first_aid_cert_photo')}
      />
    </View>
  );

  const renderReview = () => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Review & trust score</Text>
      <View style={styles.trustHero}>
        <Text style={styles.trustScore}>{trustPreview.score}</Text>
        <View>
          <Text style={styles.trustTier}>{trustPreview.tier}</Text>
          <Text style={styles.trustSub}>Trust score / 100</Text>
        </View>
      </View>
      <View style={styles.flagRow}>
        <View style={[styles.flag, trustPreview.id_verified && styles.flagOn]}>
          <MaterialCommunityIcons
            name="card-account-details"
            size={14}
            color={trustPreview.id_verified ? t.success : t.textSoft}
          />
          <Text style={styles.flagText}>ID</Text>
        </View>
        <View style={[styles.flag, trustPreview.health_verified && styles.flagOn]}>
          <MaterialCommunityIcons
            name="heart-pulse"
            size={14}
            color={trustPreview.health_verified ? t.success : t.textSoft}
          />
          <Text style={styles.flagText}>Health</Text>
        </View>
        <View style={[styles.flag, trustPreview.tb_tested && styles.flagOn]}>
          <MaterialCommunityIcons
            name="lungs"
            size={14}
            color={trustPreview.tb_tested ? t.success : t.textSoft}
          />
          <Text style={styles.flagText}>TB</Text>
        </View>
      </View>
      {[
        ['Name', form.full_name],
        ['Phone', form.phone || '—'],
        ['Role', form.position],
        ['ID', `${form.id_type} · ${form.id_num || '—'}`],
        ['Health', form.health_status],
        ['TB', form.tb_result],
        ['Location', form.location || '—'],
      ].map(([k, v]) => (
        <View key={k} style={styles.reviewRow}>
          <Text style={styles.reviewKey}>{k}</Text>
          <Text style={styles.reviewVal}>{v}</Text>
        </View>
      ))}
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="dark-content" backgroundColor={t.bg} />
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={back}>
          <MaterialCommunityIcons name="arrow-left" size={22} color={t.text} />
        </TouchableOpacity>
        <View style={{flex: 1}}>
          <Text style={styles.title}>
            {viewOnly ? 'Candidate' : 'Register candidate'}
          </Text>
          <Text style={styles.subtitle}>
            {viewOnly ? 'Roster profile' : `${STEPS[step].label} · step ${step + 1}/${STEPS.length}`}
          </Text>
        </View>
      </View>

      {!viewOnly && (
        <View style={styles.stepBar}>
          {STEPS.map((s, i) => (
            <TouchableOpacity
              key={s.key}
              style={styles.stepItem}
              onPress={() => i < step && setStep(i)}>
              <View
                style={[
                  styles.stepDot,
                  {
                    backgroundColor:
                      i < step ? t.success : i === step ? t.primary : t.border,
                  },
                ]}>
                {i < step ? (
                  <MaterialCommunityIcons name="check" size={12} color="#fff" />
                ) : (
                  <MaterialCommunityIcons name={s.icon} size={12} color="#fff" />
                )}
              </View>
              <Text
                style={[
                  styles.stepLabel,
                  {color: i === step ? t.primary : i < step ? t.success : t.textSoft},
                ]}>
                {s.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {step === 0 && renderPersonal()}
        {step === 1 && renderId()}
        {step === 2 && renderHealth()}
        {step === 3 && renderReview()}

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
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.primaryText}>Register on Party</Text>
                )}
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: t.bg},
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 8,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: t.surface,
    borderWidth: 1,
    borderColor: t.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {fontFamily: 'Nunito-Bold', fontSize: scale(18), color: t.text},
  subtitle: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: t.textMuted,
    marginTop: 1,
  },
  stepBar: {
    flexDirection: 'row',
    paddingHorizontal: 10,
    paddingBottom: 8,
  },
  stepItem: {flex: 1, alignItems: 'center'},
  stepDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLabel: {
    marginTop: 4,
    fontFamily: 'Kanit-Regular',
    fontSize: scale(9),
    textAlign: 'center',
  },
  scroll: {padding: 16, paddingBottom: 40},
  card: {
    backgroundColor: t.surface,
    borderRadius: t.radius,
    borderWidth: 1,
    borderColor: t.borderSoft,
    padding: 14,
    ...t.shadow,
  },
  cardTitle: {
    fontFamily: 'JosefinSans-Bold',
    fontSize: scale(15),
    color: t.text,
    marginBottom: 12,
  },
  field: {marginBottom: 12},
  label: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: t.textMuted,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: t.border,
    backgroundColor: '#FAFBFC',
    borderRadius: t.radiusSm,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 12 : 10,
    fontFamily: 'Kanit-Regular',
    fontSize: scale(13),
    color: t.text,
  },
  chipRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  chip: {
    borderWidth: 1,
    borderColor: t.border,
    backgroundColor: '#FAFBFC',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  chipOn: {backgroundColor: t.primarySoft, borderColor: t.primary},
  chipText: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: t.textMuted},
  chipTextOn: {color: t.primary, fontFamily: 'Nunito-Bold'},
  photoRow: {flexDirection: 'row', gap: 10, marginBottom: 10},
  photoBox: {
    height: 110,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: t.border,
    borderStyle: 'dashed',
    overflow: 'hidden',
    backgroundColor: '#FAFBFC',
    marginBottom: 10,
  },
  photoImg: {width: '100%', height: '100%'},
  photoEmpty: {flex: 1, alignItems: 'center', justifyContent: 'center', padding: 8},
  photoLabel: {
    marginTop: 4,
    fontFamily: 'Kanit-Regular',
    fontSize: scale(10),
    color: t.textSoft,
    textAlign: 'center',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: t.borderSoft,
  },
  toggleLabel: {flex: 1, fontFamily: 'Kanit-Regular', fontSize: scale(12), color: t.text},
  toggle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: t.textSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleOn: {backgroundColor: t.success},
  noteBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: t.primarySoft,
    borderRadius: 10,
    padding: 10,
    marginTop: 8,
  },
  noteText: {
    flex: 1,
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: t.textMuted,
    lineHeight: scale(15),
  },
  row2: {flexDirection: 'row', gap: 10},
  trustHero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: t.primarySoft,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  trustScore: {
    fontFamily: 'JosefinSans-Bold',
    fontSize: scale(36),
    color: t.primary,
  },
  trustTier: {fontFamily: 'Nunito-Bold', fontSize: scale(16), color: t.text},
  trustSub: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: t.textMuted},
  flagRow: {flexDirection: 'row', gap: 8, marginBottom: 12},
  flag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: t.borderSoft,
  },
  flagOn: {backgroundColor: t.successSoft},
  flagText: {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: t.text},
  reviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: t.borderSoft,
  },
  reviewKey: {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: t.textMuted},
  reviewVal: {
    flex: 1,
    textAlign: 'right',
    fontFamily: 'Nunito-Bold',
    fontSize: scale(12),
    color: t.text,
    marginLeft: 12,
  },
  navRow: {flexDirection: 'row', gap: 10, marginTop: 16},
  secondaryBtn: {
    flex: 1,
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: t.border,
    backgroundColor: t.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: t.text},
  primaryBtn: {
    flex: 1.4,
    height: 50,
    borderRadius: 14,
    backgroundColor: t.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#fff'},
});
