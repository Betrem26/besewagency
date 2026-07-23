/**
 * PostJobRequest — 4-step wizard
 * Role → Schedule → Requirements & Budget → Location
 * Submits via JobRequestContext.submitJobRequest (no direct candidate access)
 */
import React, {useContext, useState} from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, StatusBar, ActivityIndicator, Alert,
} from 'react-native';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {color} from '../../styles/Styles';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {
  JobRequestContext,
  JOB_TYPES,
  ARRANGEMENT_TYPES,
  WORKING_DAYS,
  EXPERIENCE_LEVELS,
  LANGUAGE_OPTIONS,
  ADDIS_SUBCITIES,
} from '../../Hooks/useContext/JobRequestContext';

const STEPS = ['Role', 'Schedule', 'Budget', 'Location'];

export default function PostJobRequest({navigation}) {
  const {userInfo} = useContext(AuthContext);
  const {submitJobRequest} = useContext(JobRequestContext);
  const hhId = userInfo?._id || userInfo?.party_id || 'demo_hh';

  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    job_type: null,
    arrangement: null,
    working_days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    offered_salary: '',
    languages: [],
    experience_level: null,
    notes: '',
    region: 'Addis Ababa',
    subcity: null,
    woreda: '',
  });

  const set = (k, v) => setForm(p => ({...p, [k]: v}));

  const toggleDay = (day) => {
    setForm(p => ({
      ...p,
      working_days: p.working_days.includes(day)
        ? p.working_days.filter(d => d !== day)
        : [...p.working_days, day],
    }));
  };

  const toggleLang = (name) => {
    setForm(p => ({
      ...p,
      languages: p.languages.includes(name)
        ? p.languages.filter(l => l !== name)
        : [...p.languages, name],
    }));
  };

  const validate = () => {
    if (step === 0 && !form.job_type) return 'Select a worker role.';
    if (step === 1) {
      if (!form.arrangement) return 'Select live-in or live-out arrangement.';
      if (form.working_days.length === 0) return 'Select at least one working day.';
    }
    if (step === 2) {
      const salary = Number(form.offered_salary);
      if (!salary || salary < 2000) return 'Monthly salary must be at least 2,000 ETB.';
      if (!form.experience_level) return 'Select minimum experience.';
    }
    if (step === 3) {
      if (!form.subcity) return 'Select a sub-city.';
      if (!form.woreda.trim()) return 'Enter woreda / area.';
    }
    return null;
  };

  const next = () => {
    const err = validate();
    if (err) { Alert.alert('Incomplete', err); return; }
    if (step < 3) setStep(s => s + 1);
    else submit();
  };

  const submit = async () => {
    setLoading(true);
    try {
      const request = await submitJobRequest(hhId, {
        job_type: form.job_type,
        arrangement: form.arrangement,
        working_days: form.working_days,
        offered_salary: Number(form.offered_salary),
        languages: form.languages,
        experience_level: form.experience_level,
        notes: form.notes.trim(),
        region: form.region,
        subcity: form.subcity,
        woreda: form.woreda.trim(),
        // map location for brokers
        location_summary: `${form.subcity}, Woreda ${form.woreda.trim()}, Addis Ababa`,
      });
      Alert.alert(
        'Request submitted',
        'Licensed brokers can now match verified workers. You will receive anonymized proposals here.',
        [{
          text: 'Track request',
          onPress: () =>
            navigation.replace('request-details', {
              requestId: request.id,
              householdId: hhId,
            }),
        }],
      );
    } catch {
      Alert.alert('Error', 'Could not submit request. Please try again.');
    }
    setLoading(false);
  };

  return (
    <View style={s.root}>
      <StatusBar backgroundColor={color.primary} barStyle="light-content" />
      <View style={s.header}>
        <TouchableOpacity style={s.back} onPress={() => (step > 0 ? setStep(step - 1) : navigation.goBack())}>
          <AntDesign name="arrowleft" size={20} color="#fff" />
        </TouchableOpacity>
        <View style={{flex: 1}}>
          <Text style={s.hTitle}>Request a Worker</Text>
          <Text style={s.hSub}>Step {step + 1} of {STEPS.length} · {STEPS[step]}</Text>
        </View>
      </View>

      <View style={s.progress}>
        {STEPS.map((label, i) => (
          <View key={i} style={s.progItem}>
            <View style={[
              s.dot,
              i < step && {backgroundColor: color.green},
              i === step && {backgroundColor: '#fff'},
              i > step && {backgroundColor: 'rgba(255,255,255,0.35)'},
            ]}>
              {i < step
                ? <AntDesign name="check" size={12} color="#fff" />
                : <Text style={[s.dotN, {color: i === step ? color.primary : '#fff'}]}>{i + 1}</Text>}
            </View>
            <Text style={[s.progLabel, {opacity: i <= step ? 1 : 0.55}]}>{label}</Text>
          </View>
        ))}
      </View>

      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <View style={s.card}>

          {step === 0 && (
            <>
              <Text style={s.title}>Who do you need?</Text>
              <Text style={s.sub}>Select the primary domestic worker role</Text>
              {JOB_TYPES.slice(0, 4).map(role => (
                <TouchableOpacity
                  key={role.id}
                  style={[s.option, form.job_type === role.name && s.optionOn]}
                  onPress={() => set('job_type', role.name)}>
                  <View style={[s.optIcon, form.job_type === role.name && {backgroundColor: color.primary}]}>
                    <MaterialCommunityIcons
                      name={role.icon}
                      size={22}
                      color={form.job_type === role.name ? '#fff' : color.primary}
                    />
                  </View>
                  <Text style={[s.optText, form.job_type === role.name && {color: color.primary}]}>
                    {role.name}
                  </Text>
                  <View style={[s.radio, form.job_type === role.name && {borderColor: color.primary}]}>
                    {form.job_type === role.name && <View style={s.radioIn} />}
                  </View>
                </TouchableOpacity>
              ))}
              <Text style={[s.sub, {marginTop: 8}]}>Other roles</Text>
              <View style={s.chipWrap}>
                {JOB_TYPES.slice(4).map(role => (
                  <TouchableOpacity
                    key={role.id}
                    style={[s.chip, form.job_type === role.name && s.chipOn]}
                    onPress={() => set('job_type', role.name)}>
                    <Text style={[s.chipText, form.job_type === role.name && {color: '#fff'}]}>
                      {role.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          {step === 1 && (
            <>
              <Text style={s.title}>Work type & schedule</Text>
              <Text style={s.sub}>Live-in or live-out, and working days</Text>
              {ARRANGEMENT_TYPES.map(a => (
                <TouchableOpacity
                  key={a.id}
                  style={[s.option, form.arrangement === a.name && s.optionOn]}
                  onPress={() => set('arrangement', a.name)}>
                  <View style={{flex: 1}}>
                    <Text style={[s.optText, form.arrangement === a.name && {color: color.primary}]}>
                      {a.name}
                    </Text>
                    <Text style={s.optDesc}>{a.desc}</Text>
                  </View>
                  <View style={[s.radio, form.arrangement === a.name && {borderColor: color.primary}]}>
                    {form.arrangement === a.name && <View style={s.radioIn} />}
                  </View>
                </TouchableOpacity>
              ))}
              <Text style={[s.fieldLabel, {marginTop: 12}]}>Working days</Text>
              <View style={s.days}>
                {WORKING_DAYS.map(day => (
                  <TouchableOpacity
                    key={day}
                    style={[s.day, form.working_days.includes(day) && s.dayOn]}
                    onPress={() => toggleDay(day)}>
                    <Text style={[s.dayText, form.working_days.includes(day) && {color: '#fff'}]}>
                      {day}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          {step === 2 && (
            <>
              <Text style={s.title}>Requirements & budget</Text>
              <Text style={s.sub}>Salary in ETB · Ethiopian Labor Law minimum 2,000 ETB</Text>
              <Text style={s.fieldLabel}>Offered monthly salary (ETB)</Text>
              <View style={s.inputRow}>
                <Text style={s.currency}>ETB</Text>
                <TextInput
                  style={s.input}
                  keyboardType="numeric"
                  placeholder="e.g. 4500"
                  placeholderTextColor="#9CA3AF"
                  value={form.offered_salary}
                  onChangeText={v => set('offered_salary', v.replace(/[^\d]/g, ''))}
                />
              </View>
              <Text style={s.fieldLabel}>Minimum experience</Text>
              {EXPERIENCE_LEVELS.map(e => (
                <TouchableOpacity
                  key={e.id}
                  style={[s.option, form.experience_level === e.name && s.optionOn]}
                  onPress={() => set('experience_level', e.name)}>
                  <Text style={[s.optText, form.experience_level === e.name && {color: color.primary}]}>
                    {e.name}
                  </Text>
                  <View style={[s.radio, form.experience_level === e.name && {borderColor: color.primary}]}>
                    {form.experience_level === e.name && <View style={s.radioIn} />}
                  </View>
                </TouchableOpacity>
              ))}
              <Text style={s.fieldLabel}>Preferred languages</Text>
              <View style={s.chipWrap}>
                {LANGUAGE_OPTIONS.map(l => (
                  <TouchableOpacity
                    key={l.id}
                    style={[s.chip, form.languages.includes(l.name) && s.chipOn]}
                    onPress={() => toggleLang(l.name)}>
                    <Text style={[s.chipText, form.languages.includes(l.name) && {color: '#fff'}]}>
                      {l.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={s.fieldLabel}>Notes for the broker (optional)</Text>
              <TextInput
                style={[s.input, s.notes]}
                multiline
                placeholder="Special duties, children ages, dietary needs…"
                placeholderTextColor="#9CA3AF"
                value={form.notes}
                onChangeText={v => set('notes', v)}
              />
            </>
          )}

          {step === 3 && (
            <>
              <Text style={s.title}>Location</Text>
              <Text style={s.sub}>Sub-city / woreda in Addis Ababa (broker uses this for matching)</Text>
              <Text style={s.fieldLabel}>Region</Text>
              <View style={s.inputRow}>
                <MaterialCommunityIcons name="map-marker-outline" size={18} color="#9CA3AF" />
                <Text style={[s.input, {paddingVertical: 12}]}>{form.region}</Text>
              </View>
              <Text style={s.fieldLabel}>Sub-city</Text>
              <View style={s.chipWrap}>
                {ADDIS_SUBCITIES.map(sc => (
                  <TouchableOpacity
                    key={sc}
                    style={[s.chip, form.subcity === sc && s.chipOn]}
                    onPress={() => set('subcity', sc)}>
                    <Text style={[s.chipText, form.subcity === sc && {color: '#fff'}]}>{sc}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={s.fieldLabel}>Woreda / area</Text>
              <View style={s.inputRow}>
                <TextInput
                  style={s.input}
                  placeholder="e.g. Woreda 08 / near Megenagna"
                  placeholderTextColor="#9CA3AF"
                  value={form.woreda}
                  onChangeText={v => set('woreda', v)}
                />
              </View>
              <View style={s.mapHint}>
                <MaterialCommunityIcons name="map-outline" size={20} color={color.primary} />
                <Text style={s.mapHintText}>
                  Exact home address stays private. Brokers only see sub-city and woreda until contract.
                </Text>
              </View>
            </>
          )}
        </View>
      </ScrollView>

      <View style={s.footer}>
        <TouchableOpacity
          style={[s.cta, loading && {opacity: 0.7}]}
          onPress={next}
          disabled={loading}>
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Text style={s.ctaText}>{step === 3 ? 'Submit request' : 'Continue'}</Text>
              <AntDesign name="arrowright" size={18} color="#fff" />
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: {flex: 1, backgroundColor: color.primary},
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingTop: 48, paddingHorizontal: 16, paddingBottom: 10, gap: 12,
  },
  back: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center',
  },
  hTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(18), color: '#fff'},
  hSub: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: 'rgba(255,255,255,0.8)'},
  progress: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingBottom: 14,
  },
  progItem: {alignItems: 'center', flex: 1},
  dot: {
    width: 26, height: 26, borderRadius: 13,
    alignItems: 'center', justifyContent: 'center', marginBottom: 4,
  },
  dotN: {fontFamily: 'Nunito-Bold', fontSize: scale(11)},
  progLabel: {fontFamily: 'Kanit-Regular', fontSize: scale(9), color: '#fff'},
  scroll: {paddingHorizontal: 16, paddingBottom: 20},
  card: {
    backgroundColor: '#fff', borderRadius: 20, padding: 20, elevation: 6,
  },
  title: {fontFamily: 'Nunito-Bold', fontSize: scale(20), color: '#111827'},
  sub: {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: '#6B7280', marginBottom: 14, marginTop: 4},
  option: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    borderWidth: 1.5, borderColor: '#E5E7EB', borderRadius: 12,
    padding: 12, marginBottom: 8,
  },
  optionOn: {borderColor: color.primary, backgroundColor: color.white_primary},
  optIcon: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: color.white_primary, alignItems: 'center', justifyContent: 'center',
  },
  optText: {fontFamily: 'Nunito-Bold', fontSize: scale(14), color: '#111827'},
  optDesc: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#6B7280'},
  radio: {
    width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#D1D5DB',
    alignItems: 'center', justifyContent: 'center', marginLeft: 'auto',
  },
  radioIn: {width: 10, height: 10, borderRadius: 5, backgroundColor: color.primary},
  chipWrap: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8},
  chip: {
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20,
    backgroundColor: '#F3F4F6', borderWidth: 1, borderColor: '#E5E7EB',
  },
  chipOn: {backgroundColor: color.primary, borderColor: color.primary},
  chipText: {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: '#374151'},
  fieldLabel: {
    fontFamily: 'Nunito-Bold', fontSize: scale(12), color: '#374151', marginBottom: 6, marginTop: 8,
  },
  inputRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#F9FAFB', borderWidth: 1.5, borderColor: '#E5E7EB',
    borderRadius: 12, paddingHorizontal: 12, marginBottom: 8,
  },
  currency: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: color.primary},
  input: {flex: 1, fontFamily: 'Kanit-Regular', fontSize: scale(14), color: '#111827', paddingVertical: 12},
  notes: {
    minHeight: 80, textAlignVertical: 'top', backgroundColor: '#F9FAFB',
    borderWidth: 1.5, borderColor: '#E5E7EB', borderRadius: 12, padding: 12,
  },
  days: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  day: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: '#F3F4F6', alignItems: 'center', justifyContent: 'center',
  },
  dayOn: {backgroundColor: color.primary},
  dayText: {fontFamily: 'Nunito-Bold', fontSize: scale(11), color: '#374151'},
  mapHint: {
    flexDirection: 'row', gap: 10, backgroundColor: color.white_primary,
    borderRadius: 12, padding: 12, marginTop: 12,
  },
  mapHintText: {flex: 1, fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#374151', lineHeight: 16},
  footer: {padding: 16, backgroundColor: color.primary},
  cta: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#fff', borderRadius: 14, paddingVertical: 14,
  },
  ctaText: {fontFamily: 'Nunito-Bold', fontSize: scale(15), color: color.primary},
});
