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
    accountApiRole: 'broker',  // account-service supports 'broker' as a distinct role
    partyType: 3,              // party_type.id: 3 = BROKER
  },
];

const STEPS = ['Account type', 'Details', 'Security', 'Verify Phone'];

function Field({
  fieldKey,
  icon,
  placeholder,
  value,
  onChange,
  secure = false,
  showPass = false,
  onTogglePass,
  keyboard,
  half = false,
}) {
  const hidden = secure && !showPass;
  const key = secure ? `${fieldKey}-${hidden ? 'hide' : 'show'}` : fieldKey;
  return (
    <View style={[s.field, half && s.halfField]}>
      <MaterialCommunityIcons
        name={icon}
        size={18}
        color="#9CA3AF"
      />
      <TextInput
        key={key}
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
  const {registerWithAPI, sendOTP, verifyOTP} = useContext(AuthContext);

  const [step, setStep] = useState(0);
  const [role, setRole] = useState(null);
  const [isLoading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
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
    subcity: '',
    woreda: '',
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
          subcity: form.subcity.trim(),
          woreda: form.woreda.trim(),
        }),
      );

      // NOTE: broker party profile is registered AFTER OTP verification (in handleVerifyOtp),
      // not here — the account must be active (OTP verified) before party-service accepts it.

      // Send OTP to activate account then move to verification step
      await sendOTP(phonenumber);
      setOtpSent(true);
      setStep(3); // OTP step
    } catch {
      showErr('Network error. Please check your connection.');
    }
    setLoading(false);
  };

  const handleVerifyOtp = async () => {
    if (!otp || otp.length < 4) {
      showErr('Please enter the OTP code sent to your phone.');
      return;
    }
    setLoading(true);
    try {
      const phonenumber = fullPhone();
      const result = await verifyOTP(phonenumber, otp);
      if (!result.success) {
        showErr(result.message || 'Invalid OTP. Please try again.');
        setLoading(false);
        return;
      }

      // OTP verified — account is now active.
      // For brokers: now register the party profile (requires active account).
      if (role?.key === 'broker') {
        try {
          // Auto-login to get a token so party-service accepts the request
          const {loginWithPhone: loginFn} = require('../../Hooks/useContext/AuthContext');
          // We can't call context functions from require — use the stored password approach.
          // Instead, we POST /accounts/login directly to get a token without requiring
          // the user to log in again manually.
          const pendingRaw = await AsyncStorage.getItem('pendingRegistration');
          const pending = pendingRaw ? JSON.parse(pendingRaw) : {};
          const loginRes = await fetch(
            'https://account.besewonline.com/accounts/login',
            {
              method: 'POST',
              headers: {'Content-Type': 'application/json', Accept: 'application/json'},
              body: JSON.stringify({
                emailOrPhone: phonenumber,
                password: form.password,
              }),
            },
          );
          if (loginRes.ok) {
            const loginData = await loginRes.json();
            const token = loginData.access_token || loginData.token;
            if (token) {
              await AsyncStorage.setItem('userToken', token);
              // Now register broker party profile with the fresh token
              const {registerBrokerProfile} = require('../../services/BrokerApiService');
              const brokerResult = await registerBrokerProfile({
                name:         form.name.trim(),
                phone_number: phonenumber,
                region:       pending.region  || undefined,
                subcity:      pending.subcity || undefined,
                woreda:       pending.woreda  || undefined,
                commission_rate: 10,
              });
              if (brokerResult?.party_id) {
                await AsyncStorage.setItem('pendingBrokerPartyId', brokerResult.party_id);
              }
            }
          }
        } catch (_) {
          // Party profile creation failed — not critical, broker can complete profile after login
        }
      }

      showOk('Phone verified! You can now sign in with your phone and password.', true);
    } catch {
      showErr('Network error. Please try again.');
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
              {step === 3
                ? 'Verify Phone'
                : role?.key === 'broker'
                  ? 'Register as Broker'
                  : role?.key === 'agency'
                    ? 'Register as Agency'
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
                Agency (role: agency) and Broker (role: broker) are separate
                account roles for the mobile app.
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
                {role.key === 'broker'
                  ? 'Enter broker / license holder details'
                  : 'Enter agency organization details'}
              </Text>
              <Field
                icon="account-outline"
                placeholder={
                  role.key === 'broker'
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
                  fieldKey="region"
                  icon="map-marker-outline"
                  placeholder="Region (e.g. Addis Ababa)"
                  value={form.region}
                  onChange={v => updateForm('region', v)}
                  half
                />
                <Field
                  fieldKey="subcity"
                  icon="city-variant-outline"
                  placeholder="Subcity / City (e.g. Bole)"
                  value={form.subcity}
                  onChange={v => {
                    updateForm('subcity', v);
                    updateForm('city', v);
                  }}
                  half
                />
              </View>
              <Field
                fieldKey="woreda"
                icon="map-marker-radius-outline"
                placeholder="Woreda (e.g. 03)"
                value={form.woreda}
                onChange={v => updateForm('woreda', v)}
              />
            </>
          )}

          {step === 2 && (
            <>
              <Text style={s.cardTitle}>Account security</Text>
              <Text style={s.cardSub}>
                Create a password for your account.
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

          {step === 3 && (
            <>
              <Text style={s.cardTitle}>Verify Phone</Text>
              <Text style={s.cardSub}>
                An OTP code was sent to {fullPhone()}.{'\n'}Enter it below to activate your account.
              </Text>
              <View style={s.field}>
                <MaterialCommunityIcons name="message-text-outline" size={18} color="#9CA3AF"/>
                <TextInput
                  style={[s.input, {letterSpacing: 6, fontSize: scale(20), textAlign: 'center'}]}
                  placeholder="000000"
                  placeholderTextColor="#9CA3AF"
                  value={otp}
                  onChangeText={v => setOtp(v.replace(/\D/g,'').slice(0,6))}
                  keyboardType="number-pad"
                  maxLength={6}
                />
              </View>
              <TouchableOpacity
                style={{alignSelf:'flex-end', marginBottom:8}}
                onPress={async () => {
                  setLoading(true);
                  await sendOTP(fullPhone());
                  setLoading(false);
                  showOk('OTP resent to your phone.', false);
                }}>
                <Text style={[s.signinBlue, {fontSize: scale(12)}]}>Resend OTP</Text>
              </TouchableOpacity>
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
              } else if (step === 2) {
                handleRegister();
              } else if (step === 3) {
                handleVerifyOtp();
              }
            }}
            disabled={isLoading}
            activeOpacity={0.88}>
            {isLoading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Text style={s.actionText}>
                  {step === 0 ? 'Continue'
                    : step === 1 ? 'Continue'
                    : step === 2 ? 'Create Account'
                    : 'Verify & Sign In'}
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
  halfField: {
    flex: 1,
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
