/**
 * PostJobRequest — professional multi-need request wizard
 * Role(s) → Schedule → Budget → Location
 * Users can select preset roles AND add custom needs.
 */
import React, {useContext, useMemo, useState} from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, StatusBar, ActivityIndicator, Alert,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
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

const STEPS = ['Needs', 'Schedule', 'Budget', 'Location'];

function ProgressBar({step}) {
  const pct = ((step + 1) / STEPS.length) * 100;
  return (
    <View style={st.progressWrap}>
      <View style={st.progressTrack}>
        <View style={[st.progressFill, {width: `${pct}%`}]} />
      </View>
      <View style={st.stepRow}>
        {STEPS.map((label, i) => {
          const done = i < step;
          const active = i === step;
          return (
            <View key={label} style={st.stepCol}>
              <View
                style={[
                  st.stepDot,
                  done && st.stepDotDone,
                  active && st.stepDotActive,
                ]}>
                {done ? (
                  <AntDesign name="check" size={11} color="#fff" />
                ) : (
                  <Text style={[st.stepNum, (done || active) && {color: '#fff'}]}>
                    {i + 1}
                  </Text>
                )}
              </View>
              <Text
                style={[
                  st.stepLabel,
                  active && st.stepLabelActive,
                  done && st.stepLabelDone,
                ]}
                numberOfLines={1}>
                {label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function SelectRow({selected, title, subtitle, onPress}) {
  return (
    <TouchableOpacity
      style={[st.selectRow, selected && st.selectRowOn]}
      onPress={onPress}
      activeOpacity={0.85}>
      <View style={{flex: 1}}>
        <Text style={[st.selectTitle, selected && {color: color.primary}]}>
          {title}
        </Text>
        {!!subtitle && <Text style={st.selectSub}>{subtitle}</Text>}
      </View>
      <View style={[st.check, selected && st.checkOn]}>
        {selected ? <AntDesign name="check" size={12} color="#fff" /> : null}
      </View>
    </TouchableOpacity>
  );
}

export default function PostJobRequest({navigation}) {
  const {userInfo, logout, userToken} = useContext(AuthContext);
  const {submitJobRequest} = useContext(JobRequestContext);
  const hhId = userInfo?.party_id || userInfo?.account_id || userInfo?._id || 'demo_hh';

  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [customNeed, setCustomNeed] = useState('');
  const [form, setForm] = useState({
    roles: [], // multi-select + custom needs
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

  const salaryDisplay = useMemo(() => {
    const n = Number(form.offered_salary);
    return n ? n.toLocaleString() : '';
  }, [form.offered_salary]);

  const toggleRole = name => {
    setForm(p => ({
      ...p,
      roles: p.roles.includes(name)
        ? p.roles.filter(r => r !== name)
        : [...p.roles, name],
    }));
  };

  const addCustomNeed = () => {
    const value = customNeed.trim().replace(/\s+/g, ' ');
    if (!value) {
      Alert.alert('Add a need', 'Type the worker role or need you require.');
      return;
    }
    if (value.length < 2) {
      Alert.alert('Too short', 'Please enter a clearer role name.');
      return;
    }
    const exists = form.roles.some(
      r => r.toLowerCase() === value.toLowerCase(),
    );
    if (exists) {
      Alert.alert('Already added', `"${value}" is already in your list.`);
      return;
    }
    setForm(p => ({...p, roles: [...p.roles, value]}));
    setCustomNeed('');
  };

  const removeRole = name => {
    setForm(p => ({...p, roles: p.roles.filter(r => r !== name)}));
  };

  const toggleDay = day => {
    setForm(p => ({
      ...p,
      working_days: p.working_days.includes(day)
        ? p.working_days.filter(d => d !== day)
        : [...p.working_days, day],
    }));
  };

  const toggleLang = name => {
    setForm(p => ({
      ...p,
      languages: p.languages.includes(name)
        ? p.languages.filter(l => l !== name)
        : [...p.languages, name],
    }));
  };

  const validate = () => {
    if (step === 0 && form.roles.length === 0) {
      return 'Add at least one role or custom need.';
    }
    if (step === 1) {
      if (!form.arrangement) return 'Select a work arrangement.';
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

  const goBack = () => {
    if (step > 0) setStep(step - 1);
    else if (navigation.canGoBack()) navigation.goBack();
    else navigation.getParent()?.navigate?.('hh-home');
  };

  const next = () => {
    const err = validate();
    if (err) {
      Alert.alert('Incomplete', err);
      return;
    }
    if (step < 3) setStep(s => s + 1);
    else submit();
  };

  const submit = async () => {
    setLoading(true);
    try {
      const token =
        userToken ||
        (await AsyncStorage.getItem('userToken')) ||
        '';
      const isDemo =
        userInfo?._demo === true ||
        (await AsyncStorage.getItem('isDemoSession')) === 'true';
      if (!String(token).trim() || isDemo) {
        Alert.alert(
          'Real login required',
          'You are in Quick Demo mode (no JWT). Sign out, then Sign In with your household phone + password — do not use Quick Demo Access. After that, Submit will reach brokers.',
          [
            {text: 'OK', style: 'cancel'},
            {text: 'Log out', style: 'destructive', onPress: () => logout?.()},
          ],
        );
        setLoading(false);
        return;
      }
      const enumNames = JOB_TYPES.map(j => j.name);
      const primary =
        form.roles.find(r =>
          enumNames.some(n => n.toLowerCase() === String(r).toLowerCase()),
        ) || null;
      if (!primary) {
        Alert.alert(
          'Select a standard role',
          'Brokers only receive requests with a standard job type (Housemaid, Nanny, Cook, etc.). Add at least one from the common list; custom needs can be extra.',
        );
        setLoading(false);
        return;
      }
      const extras = form.roles.filter(
        r => !enumNames.some(n => n.toLowerCase() === String(r).toLowerCase()),
      );
      const request = await submitJobRequest(hhId, {
        job_type: primary,
        roles: form.roles,
        job_types: form.roles,
        arrangement: form.arrangement,
        working_days: form.working_days,
        offered_salary: Number(form.offered_salary),
        languages: form.languages,
        experience_level: form.experience_level,
        notes: [
          form.notes.trim(),
          extras.length ? `Additional needs: ${extras.join(', ')}` : '',
          form.roles.length > 1 && form.roles[0] !== primary
            ? `Also selected: ${form.roles.filter(r => r !== primary).join(', ')}`
            : form.roles.length > 1
              ? `Additional needs: ${form.roles.slice(1).join(', ')}`
              : '',
        ]
          .filter(Boolean)
          .filter((v, i, a) => a.indexOf(v) === i)
          .join('\n'),
        region: form.region,
        subcity: form.subcity,
        woreda: form.woreda.trim(),
        location_summary: `${form.subcity}, Woreda ${form.woreda.trim()}, Addis Ababa`,
      });
      Alert.alert(
        'Request submitted',
        `Brokers will match for: ${form.roles.join(', ')}. You will receive anonymized proposals.`,
        [
          {
            text: 'Track request',
            onPress: () =>
              navigation.replace('request-details', {
                requestId: request.id || request._id,
                householdId: hhId,
              }),
          },
        ],
      );
    } catch (e) {
      const msg = String(e?.message || '');
      const tokenIssue =
        /invalid or expired token|unauthorized|session expired|log in again/i.test(
          msg,
        );
      if (tokenIssue) {
        Alert.alert(
          'Session expired',
          'Party rejected your token. If you used Quick Demo Access, that has no JWT — log out and Sign In with phone + password. If you already used real login, Account and Party JWT_SECRET may not match (backend).',
          [
            {text: 'OK', style: 'cancel'},
            {
              text: 'Log out',
              style: 'destructive',
              onPress: () => logout?.(),
            },
          ],
        );
      } else {
        Alert.alert(
          'Not sent to brokers',
          msg ||
            'Server rejected the request. Fix the details and try again — local-only requests never appear for brokers.',
        );
      }
    }
    setLoading(false);
  };

  const presetSelected = name => form.roles.includes(name);
  const customRoles = form.roles.filter(
    r => !JOB_TYPES.some(j => j.name.toLowerCase() === r.toLowerCase()),
  );

  return (
    <View style={st.root}>
      <StatusBar backgroundColor="#fff" barStyle="dark-content" />

      <View style={st.header}>
        <TouchableOpacity style={st.backBtn} onPress={goBack} hitSlop={10}>
          <AntDesign name="arrowleft" size={20} color="#111827" />
        </TouchableOpacity>
        <View style={{flex: 1}}>
          <Text style={st.hTitle}>New worker request</Text>
          <Text style={st.hSub}>
            Step {step + 1} of {STEPS.length} · {STEPS[step]}
          </Text>
        </View>
        <View style={st.badge}>
          <MaterialCommunityIcons name="shield-check" size={12} color={color.primary} />
          <Text style={st.badgeText}>Broker match</Text>
        </View>
      </View>

      <ProgressBar step={step} />

      <KeyboardAvoidingView
        style={{flex: 1}}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={st.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>

          {/* STEP 0 — Needs (multi + custom) */}
          {step === 0 && (
            <View style={st.card}>
              <Text style={st.title}>Who do you need?</Text>
              <Text style={st.subtitle}>
                Select one or more roles. If your need is not listed, add a custom role below.
              </Text>

              {/* Selected summary */}
              {form.roles.length > 0 && (
                <View style={st.selectedBox}>
                  <View style={st.selectedHead}>
                    <Text style={st.selectedTitle}>
                      Selected needs ({form.roles.length})
                    </Text>
                    <TouchableOpacity onPress={() => set('roles', [])}>
                      <Text style={st.clearAll}>Clear</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={st.tagRow}>
                    {form.roles.map(role => (
                      <View key={role} style={st.tag}>
                        <Text style={st.tagText}>{role}</Text>
                        <TouchableOpacity
                          onPress={() => removeRole(role)}
                          hitSlop={8}
                          style={st.tagX}>
                          <AntDesign name="close" size={12} color="#fff" />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              <Text style={st.groupLabel}>Common roles</Text>
              <View style={st.roleGrid}>
                {JOB_TYPES.map(role => {
                  const on = presetSelected(role.name);
                  return (
                    <TouchableOpacity
                      key={role.id}
                      style={[st.roleCard, on && st.roleCardOn]}
                      onPress={() => toggleRole(role.name)}
                      activeOpacity={0.88}>
                      <MaterialCommunityIcons
                        name={role.icon}
                        size={22}
                        color={on ? color.primary : '#6B7280'}
                      />
                      <Text
                        style={[st.roleName, on && {color: color.primary}]}
                        numberOfLines={2}>
                        {role.name}
                      </Text>
                      <View style={[st.miniCheck, on && st.miniCheckOn]}>
                        {on ? (
                          <AntDesign name="check" size={10} color="#fff" />
                        ) : null}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={st.groupLabel}>Add a custom need</Text>
              <Text style={st.helper}>
                Examples: Laundry specialist, Live-in couple, Pet care, Office cleaner…
              </Text>
              <View style={st.addRow}>
                <TextInput
                  style={st.addInput}
                  placeholder="Type your own role or need"
                  placeholderTextColor="#9CA3AF"
                  value={customNeed}
                  onChangeText={setCustomNeed}
                  onSubmitEditing={addCustomNeed}
                  returnKeyType="done"
                  maxLength={60}
                />
                <TouchableOpacity
                  style={[st.addBtn, !customNeed.trim() && {opacity: 0.45}]}
                  onPress={addCustomNeed}
                  activeOpacity={0.85}>
                  <AntDesign name="plus" size={18} color="#fff" />
                  <Text style={st.addBtnText}>Add</Text>
                </TouchableOpacity>
              </View>

              {customRoles.length > 0 && (
                <Text style={st.helper}>
                  Custom: {customRoles.join(' · ')}
                </Text>
              )}
            </View>
          )}

          {/* STEP 1 */}
          {step === 1 && (
            <View style={st.card}>
              <Text style={st.title}>Work type & schedule</Text>
              <Text style={st.subtitle}>
                Living arrangement and preferred working days.
              </Text>

              <Text style={st.groupLabel}>Arrangement</Text>
              {ARRANGEMENT_TYPES.map(a => (
                <SelectRow
                  key={a.id}
                  title={a.name}
                  subtitle={a.desc}
                  selected={form.arrangement === a.name}
                  onPress={() => set('arrangement', a.name)}
                />
              ))}

              <Text style={[st.groupLabel, {marginTop: 10}]}>Working days</Text>
              <View style={st.weekRow}>
                {WORKING_DAYS.map(day => {
                  const on = form.working_days.includes(day);
                  return (
                    <TouchableOpacity
                      key={day}
                      style={[st.dayBtn, on && st.dayBtnOn]}
                      onPress={() => toggleDay(day)}>
                      <Text style={[st.dayText, on && st.dayTextOn]}>{day}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Text style={st.helper}>
                {form.working_days.length} day
                {form.working_days.length === 1 ? '' : 's'} selected
              </Text>
            </View>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <View style={st.card}>
              <Text style={st.title}>Requirements & budget</Text>
              <Text style={st.subtitle}>
                Monthly salary in ETB · Labor Law floor 2,000 ETB
              </Text>

              <Text style={st.groupLabel}>Offered monthly salary</Text>
              <View style={st.salaryBox}>
                <Text style={st.salaryCurrency}>ETB</Text>
                <TextInput
                  style={st.salaryInput}
                  keyboardType="numeric"
                  placeholder="4500"
                  placeholderTextColor="#C0C4CC"
                  value={form.offered_salary}
                  onChangeText={v => set('offered_salary', v.replace(/[^\d]/g, ''))}
                />
                {!!salaryDisplay && (
                  <Text style={st.salaryHint}>{salaryDisplay} / month</Text>
                )}
              </View>

              <Text style={st.groupLabel}>Minimum experience</Text>
              {EXPERIENCE_LEVELS.map(e => (
                <SelectRow
                  key={e.id}
                  title={e.name}
                  selected={form.experience_level === e.name}
                  onPress={() => set('experience_level', e.name)}
                />
              ))}

              <Text style={st.groupLabel}>Preferred languages</Text>
              <View style={st.chipRow}>
                {LANGUAGE_OPTIONS.map(l => {
                  const on = form.languages.includes(l.name);
                  return (
                    <TouchableOpacity
                      key={l.id}
                      style={[st.chip, on && st.chipOn]}
                      onPress={() => toggleLang(l.name)}>
                      <Text style={[st.chipText, on && st.chipTextOn]}>
                        {l.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={st.groupLabel}>Notes for broker (optional)</Text>
              <TextInput
                style={st.notes}
                multiline
                placeholder="Children ages, dietary needs, special duties…"
                placeholderTextColor="#9CA3AF"
                value={form.notes}
                onChangeText={v => set('notes', v)}
                textAlignVertical="top"
              />
            </View>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <View style={st.card}>
              <Text style={st.title}>Location</Text>
              <Text style={st.subtitle}>
                Brokers match by sub-city and woreda. Exact address stays private.
              </Text>

              {form.roles.length > 0 && (
                <View style={st.reviewNeeds}>
                  <Text style={st.groupLabel}>You are requesting</Text>
                  <Text style={st.reviewNeedsText}>{form.roles.join(' · ')}</Text>
                </View>
              )}

              <Text style={st.groupLabel}>Region</Text>
              <View style={st.lockedField}>
                <MaterialCommunityIcons
                  name="map-marker-outline"
                  size={18}
                  color="#9CA3AF"
                />
                <Text style={st.lockedText}>{form.region}</Text>
              </View>

              <Text style={st.groupLabel}>Sub-city</Text>
              <View style={st.chipRow}>
                {ADDIS_SUBCITIES.map(sc => {
                  const on = form.subcity === sc;
                  return (
                    <TouchableOpacity
                      key={sc}
                      style={[st.chip, on && st.chipOn]}
                      onPress={() => set('subcity', sc)}>
                      <Text style={[st.chipText, on && st.chipTextOn]}>{sc}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={st.groupLabel}>Woreda / area</Text>
              <View style={st.field}>
                <TextInput
                  style={st.fieldInput}
                  placeholder="e.g. Woreda 08 · near Megenagna"
                  placeholderTextColor="#9CA3AF"
                  value={form.woreda}
                  onChangeText={v => set('woreda', v)}
                />
              </View>

              <View style={st.infoBanner}>
                <MaterialCommunityIcons
                  name="lock-outline"
                  size={18}
                  color={color.primary}
                />
                <Text style={st.infoText}>
                  You never browse candidates. Licensed brokers send anonymized proposals only.
                </Text>
              </View>
            </View>
          )}
        </ScrollView>

        <View style={st.footer}>
          {step > 0 ? (
            <TouchableOpacity
              style={st.secondaryBtn}
              onPress={goBack}
              disabled={loading}>
              <Text style={st.secondaryText}>Back</Text>
            </TouchableOpacity>
          ) : (
            <View style={{width: 96}} />
          )}
          <TouchableOpacity
            style={[st.primaryBtn, loading && {opacity: 0.7}]}
            onPress={next}
            disabled={loading}
            activeOpacity={0.9}>
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Text style={st.primaryText}>
                  {step === 3 ? 'Submit request' : 'Continue'}
                </Text>
                <AntDesign name="arrowright" size={16} color="#fff" />
              </>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const st = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#F3F5F9'},

  header: {
    backgroundColor: '#fff',
    paddingTop: 48,
    paddingBottom: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E6E8EE',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(17), color: '#111827'},
  hSub: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: '#6B7280',
    marginTop: 1,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: color.white_primary,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
  },
  badgeText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(10),
    color: color.primary,
  },

  progressWrap: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 14,
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E5E7EB',
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressFill: {height: '100%', backgroundColor: color.primary, borderRadius: 2},
  stepRow: {flexDirection: 'row'},
  stepCol: {flex: 1, alignItems: 'center'},
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  stepDotDone: {backgroundColor: '#22C55E'},
  stepDotActive: {backgroundColor: color.primary},
  stepNum: {fontFamily: 'Nunito-Bold', fontSize: scale(10), color: '#6B7280'},
  stepLabel: {fontFamily: 'Kanit-Regular', fontSize: scale(9), color: '#9CA3AF'},
  stepLabelActive: {color: color.primary, fontFamily: 'Nunito-Bold'},
  stepLabelDone: {color: '#16A34A'},

  scroll: {padding: 16, paddingBottom: 24},
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EBEDF2',
  },
  title: {fontFamily: 'Nunito-Bold', fontSize: scale(18), color: '#111827'},
  subtitle: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(12),
    color: '#6B7280',
    marginTop: 4,
    marginBottom: 14,
    lineHeight: 18,
  },
  groupLabel: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(12),
    color: '#374151',
    marginBottom: 8,
    marginTop: 6,
  },
  helper: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: '#9CA3AF',
    marginBottom: 8,
    lineHeight: 16,
  },

  selectedBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  selectedHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  selectedTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(12),
    color: '#111827',
  },
  clearAll: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(11),
    color: color.primary,
  },
  tagRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: color.primary,
    borderRadius: 8,
    paddingLeft: 10,
    paddingRight: 6,
    paddingVertical: 6,
  },
  tagText: {fontFamily: 'Nunito-Bold', fontSize: scale(11), color: '#fff'},
  tagX: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  roleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  roleCard: {
    width: '31.5%',
    minHeight: 88,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleCardOn: {
    borderColor: color.primary,
    backgroundColor: color.white_primary,
  },
  roleName: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(11),
    color: '#374151',
    textAlign: 'center',
    marginTop: 6,
  },
  miniCheck: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniCheckOn: {
    backgroundColor: color.primary,
    borderColor: color.primary,
  },

  addRow: {flexDirection: 'row', gap: 8, marginBottom: 6},
  addInput: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 12,
    fontFamily: 'Kanit-Regular',
    fontSize: scale(13),
    color: '#111827',
  },
  addBtn: {
    height: 46,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: color.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  addBtnText: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#fff'},

  selectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#fff',
    marginBottom: 8,
  },
  selectRowOn: {
    borderColor: color.primary,
    backgroundColor: color.white_primary,
  },
  selectTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(13),
    color: '#111827',
  },
  selectSub: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: '#6B7280',
    marginTop: 1,
  },
  check: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: {backgroundColor: color.primary, borderColor: color.primary},

  weekRow: {flexDirection: 'row', justifyContent: 'space-between'},
  dayBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  dayBtnOn: {backgroundColor: color.primary, borderColor: color.primary},
  dayText: {fontFamily: 'Nunito-Bold', fontSize: scale(10), color: '#4B5563'},
  dayTextOn: {color: '#fff'},

  salaryBox: {
    backgroundColor: '#F9FAFB',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 12,
  },
  salaryCurrency: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(11),
    color: color.primary,
  },
  salaryInput: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(28),
    color: '#111827',
    padding: 0,
  },
  salaryHint: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: '#6B7280',
    marginTop: 2,
  },

  chipRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6},
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  chipOn: {backgroundColor: color.primary, borderColor: color.primary},
  chipText: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(12),
    color: '#374151',
  },
  chipTextOn: {color: '#fff', fontFamily: 'Nunito-Bold'},

  notes: {
    minHeight: 88,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    padding: 12,
    fontFamily: 'Kanit-Regular',
    fontSize: scale(13),
    color: '#111827',
  },

  reviewNeeds: {
    backgroundColor: color.white_primary,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  reviewNeedsText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(13),
    color: color.primary,
  },

  lockedField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 10,
  },
  lockedText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(13),
    color: '#374151',
  },
  field: {
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  fieldInput: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(13),
    color: '#111827',
    paddingVertical: 12,
  },

  infoBanner: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: color.white_primary,
    borderRadius: 12,
    padding: 12,
    marginTop: 8,
  },
  infoText: {
    flex: 1,
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: '#374151',
    lineHeight: 16,
  },

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 18,
    backgroundColor: '#fff',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E5E7EB',
  },
  secondaryBtn: {
    width: 96,
    height: 48,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(13),
    color: '#374151',
  },
  primaryBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: color.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(14),
    color: '#fff',
  },
});
