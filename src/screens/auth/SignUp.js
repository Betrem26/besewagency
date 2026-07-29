/**
 * SignUp — Create Account
 * Flow: Role → Details → Security → Create Account → Sign In
 * Phone OTP verification lives on Account / Profile after sign-in.
 */
import React, {useContext, useState} from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  TextInput, StatusBar, KeyboardAvoidingView,
  Platform, ScrollView, ActivityIndicator,
} from 'react-native';
import {color} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import SuccessFailModal from '../../components/modal/SuccessFailModal';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ROLES = [
  {
    id: 1,
    key: 'agency',
    label: 'Agency',
    sub: 'Staffing agency / company account',
    icon: 'office-building-outline',
    color: '#3680E1',
    appRole: 'agent',
    accountApiRole: 'agency',
    partyType: 2,
  },
  {
    id: 2,
    key: 'broker',
    label: 'Broker',
    sub: 'Licensed domestic worker broker',
    icon: 'handshake-outline',
    color: '#9C27B0',
    appRole: 'broker',
    // Party /available accepts Account role employee|agency|admin (or app_role broker)
    accountApiRole: 'employee',
    partyType: 2,
  },
  {
    id: 3,
    key: 'household',
    label: 'Household',
    sub: 'Home employer hiring domestic workers',
    icon: 'home-heart',
    color: '#E91E63',
    appRole: 'household',
    accountApiRole: 'user',
    partyType: 1,
  },
];

const STEPS = ['Role', 'Details', 'Security'];

/** Must live outside SignUp — defining it inside remounts TextInputs every keystroke and drops letters. */
function Field({
  icon,
  placeholder,
  value,
  onChange,
  secure,
  keyboard,
  half,
  showPass,
  onTogglePass,
  fieldKey = 'field',
}) {
  const hidden = !!(secure && !showPass);
  return (
    <View style={[s.field, half && {flex: 1}]}>
      <MaterialCommunityIcons name={icon} size={18} color="#9CA3AF" />
      <TextInput
        // Remount when show/hide toggles — Android often ignores secureTextEntry updates
        key={secure ? `${fieldKey}-${hidden ? 'hide' : 'show'}` : fieldKey}
        style={s.input}
        placeholder={placeholder}
        placeholderTextColor="#9CA3AF"
        value={value}
        onChangeText={onChange}
        secureTextEntry={hidden}
        keyboardType={keyboard || 'default'}
        autoCapitalize={
          secure || keyboard === 'email-address' ? 'none' : 'words'
        }
        autoCorrect={false}
        textContentType={secure ? 'password' : 'none'}
        importantForAutofill="no"
      />
      {secure ? (
        <TouchableOpacity
          onPress={onTogglePass}
          hitSlop={{top: 12, bottom: 12, left: 12, right: 12}}
          accessibilityRole="button"
          accessibilityLabel={hidden ? 'Show password' : 'Hide password'}>
          <MaterialCommunityIcons
            name={hidden ? 'eye-outline' : 'eye-off-outline'}
            size={20}
            color="#6B7280"
          />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export default function SignUp({navigation}) {
  const {registerWithAPI} = useContext(AuthContext);

  const [step, setStep] = useState(0);
  const [role, setRole] = useState(null);
  const [isLoading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [modal, setModal] = useState({
    visible: false,
    fail: false,
    title: '',
    message: '',
    goLogin: false,
  });

  const [form, setForm] = useState({
    name: '',
    phoneLocal: '',
    password: '',
    confirm: '',
    region: '',
    city: '',
  });

  const fullPhone = () => {
    let local = String(form.phoneLocal || '').replace(/\D/g, '');
    if (local.startsWith('0')) local = local.slice(1);
    return `+251${local}`;
  };

  const updateForm = (k, v) => setForm(p => ({...p, [k]: v}));
  const showErr = msg =>
    setModal({visible: true, fail: true, title: 'Error', message: msg, goLogin: false});
  const showOk = (msg, goLogin = false) =>
    setModal({visible: true, fail: false, title: 'Success', message: msg, goLogin});

  const next = () => setStep(p => p + 1);
  const back = () => {
    if (step > 0) setStep(p => p - 1);
    else navigation.goBack();
  };

  const validateStep = () => {
    if (step === 0 && !role) {
      showErr('Please select your account type.');
      return false;
    }
    if (step === 1) {
      if (!form.name.trim() || form.name.trim().length < 2) {
        showErr('Please enter your full name (min 2 characters).');
        return false;
      }
      const local = String(form.phoneLocal || '')
        .replace(/\D/g, '')
        .replace(/^0/, '');
      if (local.length !== 9) {
        showErr('Enter a valid Ethiopian mobile number (9 digits).');
        return false;
      }
    }
    if (step === 2) {
      if (!form.password || form.password.length < 6) {
        showErr('Password must be at least 6 characters.');
        return false;
      }
      if (form.password !== form.confirm) {
        showErr("Passwords don't match.");
        return false;
      }
    }
    return true;
  };

  const handleRegister = async () => {
    if (!validateStep()) return;
    setLoading(true);
    try {
      const phonenumber = fullPhone();
      const reg = await registerWithAPI({
        profile_name: form.name.trim(),
        password: form.password,
        phonenumber,
        role: role.accountApiRole,
        country: 'Ethiopia',
        appRole: role.appRole,
        app_role: role.appRole,
      });

      if (!reg.success) {
        showErr(reg.message || 'Registration failed. Please try again.');
        setLoading(false);
        return;
      }

      await AsyncStorage.setItem(
        'pendingRegistration',
        JSON.stringify({
          phonenumber,
          appRole: role.appRole,
          accountApiRole: role.accountApiRole,
          partyType: role.partyType,
          name: form.name.trim(),
          region: form.region.trim(),
          city: form.city.trim(),
        }),
      );

      showOk(
        'Account created. Sign in with your phone and password. Verify your phone anytime from Account / Profile.',
        true,
      );
    } catch {
      showErr('Network error. Please check your connection.');
    }
    setLoading(false);
  };

  const handleModalClose = () => {
    const goLogin = modal.goLogin;
    setModal(p => ({...p, visible: false, goLogin: false}));
    if (goLogin) navigation.navigate('login');
  };

  return (
    <KeyboardAvoidingView
      style={s.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <StatusBar backgroundColor={color.primary} barStyle="light-content" />
      <ScrollView
        contentContainerStyle={s.scroll}
        keyboardShouldPersistTaps="handled">
        <View style={s.header}>
          <TouchableOpacity style={s.backBtn} onPress={back}>
            <AntDesign name="arrowleft" size={20} color="#fff" />
          </TouchableOpacity>
          <View style={s.headerCenter}>
            <Text style={s.headerTitle}>
              {role?.key === 'broker'
                ? 'Register as Broker'
                : role?.key === 'agency'
                  ? 'Register as Agency'
                  : role?.key === 'household'
                    ? 'Register as Household'
                    : 'Create Account'}
            </Text>
            <Text style={s.headerSub}>
              Besew Platform · Step {step + 1} of {STEPS.length}
            </Text>
          </View>
        </View>

        <View style={s.progressBar}>
          {STEPS.map((label, i) => (
            <View key={i} style={s.progItem}>
              <View
                style={[
                  s.progDot,
                  i < step && {backgroundColor: color.green},
                  i === step && {backgroundColor: color.primary},
                  i > step && {backgroundColor: 'rgba(255,255,255,0.3)'},
                ]}>
                {i < step ? (
                  <AntDesign name="check" size={12} color="#fff" />
                ) : (
                  <Text
                    style={[
                      s.progNum,
                      {color: i <= step ? '#fff' : 'rgba(255,255,255,0.6)'},
                    ]}>
                    {i + 1}
                  </Text>
                )}
              </View>
              <Text
                style={[
                  s.progLabel,
                  {color: i <= step ? '#fff' : 'rgba(255,255,255,0.5)'},
                ]}>
                {label}
              </Text>
            </View>
          ))}
        </View>

        <View style={s.card}>
          {step === 0 && (
            <>
              <Text style={s.cardTitle}>Who are you?</Text>
              <Text style={s.cardSub}>
                Agency uses Account role agency; Broker uses employee
                (Party /available JWT). Household uses user. Hires go through brokers.
              </Text>
              {ROLES.map((r, i) => (
                <TouchableOpacity
                  key={i}
                  style={[
                    s.roleCard,
                    role?.id === r.id && {
                      borderColor: r.color,
                      backgroundColor: r.color + '08',
                    },
                  ]}
                  onPress={() => setRole(r)}
                  activeOpacity={0.85}>
                  <View style={[s.roleIcon, {backgroundColor: r.color + '18'}]}>
                    <MaterialCommunityIcons
                      name={r.icon}
                      size={26}
                      color={r.color}
                    />
                  </View>
                  <View style={{flex: 1, marginLeft: 12}}>
                    <Text style={[s.roleLabel, {color: r.color}]}>{r.label}</Text>
                    <Text style={s.roleSub}>{r.sub}</Text>
                  </View>
                  <View style={[s.radioOuter, {borderColor: r.color}]}>
                    {role?.id === r.id && (
                      <View style={[s.radioInner, {backgroundColor: r.color}]} />
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </>
          )}

          {step === 1 && role && (
            <>
              <Text style={s.cardTitle}>{role.label} details</Text>
              <Text style={s.cardSub}>
                {role.key === 'household'
                  ? 'Enter household information'
                  : role.key === 'broker'
                    ? 'Enter broker / license holder details'
                    : 'Enter agency organization details'}
              </Text>
              <Field
                icon="account-outline"
                placeholder={
                  role.key === 'household'
                    ? 'Your full name'
                    : role.key === 'broker'
                      ? 'Broker full name'
                      : 'Agency / organization name'
                }
                value={form.name}
                onChange={v => updateForm('name', v)}
              />
              <Text style={s.fieldLabel}>Phone Number</Text>
              <View style={s.field}>
                <MaterialCommunityIcons
                  name="phone-outline"
                  size={18}
                  color="#9CA3AF"
                />
                <Text style={s.cc}>+251</Text>
                <TextInput
                  style={s.input}
                  placeholder="9XXXXXXXX"
                  placeholderTextColor="#9CA3AF"
                  value={form.phoneLocal}
                  onChangeText={t =>
                    updateForm(
                      'phoneLocal',
                      t.replace(/[^\d]/g, '').slice(0, 10),
                    )
                  }
                  keyboardType="phone-pad"
                  maxLength={10}
                />
              </View>
              <View style={{flexDirection: 'row', gap: 10}}>
                <Field
                  icon="map-marker-outline"
                  placeholder="Region"
                  value={form.region}
                  onChange={v => updateForm('region', v)}
                  half
                />
                <Field
                  icon="city-variant-outline"
                  placeholder="City"
                  value={form.city}
                  onChange={v => updateForm('city', v)}
                  half
                />
              </View>
            </>
          )}

          {step === 2 && (
            <>
              <Text style={s.cardTitle}>Account security</Text>
              <Text style={s.cardSub}>
                Phone + password only. After sign-in, verify your phone from
                Account / Profile. Or use Continue with Google on Sign In.
              </Text>
              <Field
                fieldKey="password"
                icon="lock-outline"
                placeholder="Create password (min. 6 chars)"
                value={form.password}
                onChange={v => updateForm('password', v)}
                secure
                showPass={showPass}
                onTogglePass={() => setShowPass(p => !p)}
              />
              <Field
                fieldKey="confirm"
                icon="lock-check-outline"
                placeholder="Confirm password"
                value={form.confirm}
                onChange={v => updateForm('confirm', v)}
                secure
                showPass={showPass}
                onTogglePass={() => setShowPass(p => !p)}
              />
            </>
          )}

          <TouchableOpacity
            style={[
              s.actionBtn,
              {backgroundColor: role?.color || color.primary},
              isLoading && {opacity: 0.7},
            ]}
            onPress={() => {
              if (step < 2) {
                if (validateStep()) next();
              } else {
                handleRegister();
              }
            }}
            disabled={isLoading}
            activeOpacity={0.88}>
            {isLoading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Text style={s.actionText}>
                  {step === 0
                    ? 'Continue'
                    : step === 1
                      ? 'Continue'
                      : 'Create Account'}
                </Text>
                <AntDesign name="arrowright" size={18} color="#fff" />
              </>
            )}
          </TouchableOpacity>

          {step === 0 && (
            <View style={s.signinRow}>
              <Text style={s.signinGray}>Already have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('login')}>
                <Text style={s.signinBlue}>Sign In</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>

      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v => setModal(p => ({...p, visible: v}))}
        fail={modal.fail}
        title={modal.title}
        message={modal.message}
        handleClose={handleModalClose}
      />
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  root: {flex: 1, backgroundColor: color.primary},
  scroll: {flexGrow: 1, paddingBottom: 30},
  header: {
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerCenter: {flex: 1},
  headerTitle: {fontSize: scale(18), fontFamily: 'Nunito-Bold', color: '#fff'},
  headerSub: {
    fontSize: scale(11),
    fontFamily: 'Kanit-Regular',
    color: 'rgba(255,255,255,0.75)',
    marginTop: 2,
  },
  progressBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  progItem: {alignItems: 'center', flex: 1},
  progDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  progNum: {fontSize: scale(12), fontFamily: 'Nunito-Bold'},
  progLabel: {fontSize: scale(9), fontFamily: 'Kanit-Regular'},
  card: {
    backgroundColor: '#fff',
    borderRadius: 24,
    marginHorizontal: 16,
    padding: 24,
    elevation: 8,
  },
  cardTitle: {
    fontSize: scale(22),
    fontFamily: 'Nunito-Bold',
    color: '#111827',
    marginBottom: 4,
  },
  cardSub: {
    fontSize: scale(13),
    fontFamily: 'Kanit-Regular',
    color: '#6B7280',
    marginBottom: 20,
    lineHeight: 20,
  },
  fieldLabel: {
    fontSize: scale(13),
    fontFamily: 'Nunito-Bold',
    color: '#374151',
    marginBottom: 6,
  },
  cc: {
    fontSize: scale(14),
    fontFamily: 'Nunito-Bold',
    color: '#111827',
    paddingRight: 6,
    borderRightWidth: 1,
    borderRightColor: '#E5E7EB',
    marginRight: 4,
  },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  roleIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleLabel: {fontSize: scale(15), fontFamily: 'Nunito-Bold'},
  roleSub: {
    fontSize: scale(11),
    fontFamily: 'Kanit-Regular',
    color: '#6B7280',
    marginTop: 2,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {width: 12, height: 12, borderRadius: 6},
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F9FAFB',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 4,
    marginBottom: 14,
  },
  input: {
    flex: 1,
    fontSize: scale(14),
    fontFamily: 'Kanit-Regular',
    color: '#111827',
    paddingVertical: 12,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 14,
    paddingVertical: 16,
    marginTop: 8,
    elevation: 6,
  },
  actionText: {fontSize: scale(16), fontFamily: 'Nunito-Bold', color: '#fff'},
  signinRow: {flexDirection: 'row', justifyContent: 'center', marginTop: 20},
  signinGray: {
    fontSize: scale(13),
    fontFamily: 'Kanit-Regular',
    color: '#6B7280',
  },
  signinBlue: {
    fontSize: scale(13),
    fontFamily: 'Nunito-Bold',
    color: color.primary,
  },
});
