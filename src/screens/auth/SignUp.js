/**
 * SignUp Screen — Besew Platform
 * Role-based account creation using Account Service API
 * POST /auth/register → POST /account/otp/verify → navigate to dashboard
 */
import React, {useContext, useState, useRef} from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Image,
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

const BASE = 'https://account.besewonline.com';

// ── Role definitions ──────────────────────────────────────────────────────────
const ROLES = [
  {
    id: 1,
    key: 'agency',
    label: 'Agency',
    sub: 'Staffing agency / BPO company',
    icon: 'office-building-outline',
    color: '#3680E1',
    accountType: 1,
    requiresLicense: true,
  },
  {
    id: 2,
    key: 'broker',
    label: 'Broker',
    sub: 'Licensed individual broker',
    icon: 'handshake-outline',
    color: '#9C27B0',
    accountType: 2,
    requiresLicense: false,
  },
  {
    id: 3,
    key: 'bpo',
    label: 'BPO',
    sub: 'Business process outsourcing',
    icon: 'domain',
    color: '#00897B',
    accountType: 3,
    requiresLicense: true,
  },
  {
    id: 4,
    key: 'household',
    label: 'Household',
    sub: 'Home employer hiring domestic workers',
    icon: 'home-heart',
    color: '#E91E63',
    accountType: 4,
    requiresLicense: false,
  },
];

const STEPS = ['Role', 'Details', 'Security', 'Verify'];

export default function SignUp({navigation}) {
  const {login, sendOTP, verifyOTP} = useContext(AuthContext);

  const [step,        setStep]       = useState(0);
  const [role,        setRole]       = useState(null);
  const [isLoading,   setLoading]    = useState(false);
  const [showPass,    setShowPass]   = useState(false);
  const [otpSent,     setOtpSent]    = useState(false);
  const [modal,       setModal]      = useState({visible:false,fail:false,title:'',message:''});

  // Form fields
  const [form, setForm] = useState({
    name: '', phone: '+251', email: '',
    password: '', confirm: '',
    region: '', city: '',
  });
  const [otp, setOtp] = useState(['','','','']);
  const otpRefs = [useRef(),useRef(),useRef(),useRef()];

  const set = (k,v) => setForm(p => ({...p, [k]:v}));
  const showErr = (msg) => setModal({visible:true,fail:true,  title:'Error',    message:msg});
  const showOk  = (msg) => setModal({visible:true,fail:false, title:'Success',  message:msg});

  const next = () => setStep(p => p+1);
  const back = () => { if(step > 0) setStep(p=>p-1); else navigation.goBack(); };

  // ── Step validation ──────────────────────────────────────────────────────
  const validateStep = () => {
    if (step === 0 && !role)             { showErr('Please select your account type.'); return false; }
    if (step === 1) {
      if (!form.name.trim())             { showErr('Please enter your name.'); return false; }
      if (!form.phone || form.phone.replace(/\s/g,'').length < 10)
                                         { showErr('Please enter a valid phone number.'); return false; }
    }
    if (step === 2) {
      if (!form.email.trim())            { showErr('Please enter your email address.'); return false; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) { showErr('Invalid email address.'); return false; }
      if (!form.password || form.password.length < 6)      { showErr('Password must be at least 6 characters.'); return false; }
      if (form.password !== form.confirm){ showErr("Passwords don't match."); return false; }
    }
    return true;
  };

  // ── Step 2 → 3: register account then send OTP ───────────────────────────
  const handleRegister = async () => {
    if (!validateStep()) return;
    setLoading(true);
    try {
      // Call real Account Service /auth/register
      const payload = {
        email:       form.email.trim(),
        password:    form.password,
        phoneNumber: form.phone.trim(),
        accountType: role.accountType,
        name:        form.name.trim(),
        agencyName:  form.name.trim(),
        region:      form.region,
        city:        form.city,
      };

      const res  = await fetch(`${BASE}/auth/register`, {
        method:'POST',
        headers:{'Content-Type':'application/json', Accept:'application/json'},
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        // Fallback: try legacy agency-profiles for agency/BPO
        if (role.accountType === 1 || role.accountType === 3) {
          await registerLegacy();
        } else {
          showErr(data.message || data.msg || 'Registration failed. Please try again.');
        }
        setLoading(false);
        return;
      }

      // Success — store partial user info, send OTP
      await AsyncStorage.setItem('pendingRegistration', JSON.stringify({...data, ...payload}));

      // Send OTP to phone
      const otpRes = await fetch(`${BASE}/account/otp/send`, {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({phoneNumber: form.phone.trim()}),
      });

      setOtpSent(true);
      next(); // go to OTP step
    } catch (err) {
      showErr('Network error. Please check your connection.');
    }
    setLoading(false);
  };

  // ── Legacy agency registration fallback ──────────────────────────────────
  const registerLegacy = async () => {
    try {
      // Send minimal JSON since we may not have a logo at this point
      const res = await fetch('https://agency.besewonline.com/agency-profiles', {
        method:'POST',
        headers:{'Content-Type':'application/json', Accept:'application/json'},
        body: JSON.stringify({
          account_type:    role.accountType,
          agency_name:     form.name.trim(),
          phone_number:    form.phone.trim(),
          email:           form.email.trim(),
          password:        form.password,
          region:          form.region || 'Addis Ababa',
          city:            form.city   || 'Addis Ababa',
        }),
      });
      const data = await res.json();
      if (res.ok) {
        showOk('Account created! You can now sign in.');
        setTimeout(()=>{ setModal(p=>({...p,visible:false})); navigation.navigate('login'); }, 2000);
      } else {
        showErr(data.message || 'Registration failed.');
      }
    } catch { showErr('Registration failed. Please try again.'); }
  };

  // ── Step 3: verify OTP ───────────────────────────────────────────────────
  const handleVerifyOTP = async () => {
    const code = otp.join('');
    if (code.length < 4) { showErr('Please enter the complete OTP code.'); return; }
    setLoading(true);
    try {
      const res  = await fetch(`${BASE}/account/otp/verify`, {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({phoneNumber: form.phone.trim(), otp: code}),
      });
      const data = await res.json();
      if (res.ok) {
        // OTP verified — log the user in
        const pending = JSON.parse(await AsyncStorage.getItem('pendingRegistration') || '{}');
        await AsyncStorage.removeItem('pendingRegistration');
        await login({
          ...pending,
          account_type: role.accountType,
          agency_name:  form.name.trim(),
          email:        form.email.trim(),
          token:        data.token || data.accessToken,
        });
      } else {
        showErr(data.message || 'Invalid OTP. Please try again.');
      }
    } catch { showErr('Network error.'); }
    setLoading(false);
  };

  // ── OTP input handling ───────────────────────────────────────────────────
  const handleOtpChange = (index, value) => {
    const updated = [...otp];
    updated[index] = value;
    setOtp(updated);
    if (value && index < 3) otpRefs[index+1].current?.focus();
    if (!value && index > 0) otpRefs[index-1].current?.focus();
  };

  const Field = ({icon, placeholder, value, onChange, secure, keyboard, half}) => (
    <View style={[s.field, half && {flex:1}]}>
      <MaterialCommunityIcons name={icon} size={18} color="#9CA3AF"/>
      <TextInput
        style={s.input}
        placeholder={placeholder}
        placeholderTextColor="#9CA3AF"
        value={value}
        onChangeText={onChange}
        secureTextEntry={secure && !showPass}
        keyboardType={keyboard || 'default'}
        autoCapitalize={keyboard==='email-address'?'none':'words'}
        autoCorrect={false}
      />
      {secure && (
        <TouchableOpacity onPress={()=>setShowPass(p=>!p)}>
          <MaterialCommunityIcons name={showPass?'eye-off':'eye'} size={18} color="#9CA3AF"/>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS==='ios'?'padding':'height'}>
      <StatusBar backgroundColor={color.primary} barStyle="light-content"/>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">

        {/* Header */}
        <View style={s.header}>
          <TouchableOpacity style={s.backBtn} onPress={back}>
            <AntDesign name="arrowleft" size={20} color="#fff"/>
          </TouchableOpacity>
          <View style={s.headerCenter}>
            <Text style={s.headerTitle}>Create Account</Text>
            <Text style={s.headerSub}>Besew Platform · Step {step+1} of {STEPS.length}</Text>
          </View>
        </View>

        {/* Progress bar */}
        <View style={s.progressBar}>
          {STEPS.map((label,i)=>(
            <View key={i} style={s.progItem}>
              <View style={[s.progDot,
                i < step  && {backgroundColor:color.green},
                i === step && {backgroundColor:color.primary},
                i > step  && {backgroundColor:'rgba(255,255,255,0.3)'},
              ]}>
                {i < step
                  ? <AntDesign name="check" size={12} color="#fff"/>
                  : <Text style={[s.progNum,{color:i<=step?'#fff':'rgba(255,255,255,0.6)'}]}>{i+1}</Text>}
              </View>
              <Text style={[s.progLabel,{color:i<=step?'#fff':'rgba(255,255,255,0.5)'}]}>{label}</Text>
            </View>
          ))}
        </View>

        <View style={s.card}>

          {/* ── Step 0: Select Role ── */}
          {step === 0 && (
            <>
              <Text style={s.cardTitle}>Who are you?</Text>
              <Text style={s.cardSub}>Select your account type to get started</Text>
              {ROLES.map((r,i)=>(
                <TouchableOpacity key={i}
                  style={[s.roleCard, role?.id===r.id && {borderColor:r.color, backgroundColor:r.color+'08'}]}
                  onPress={()=>setRole(r)} activeOpacity={0.85}>
                  <View style={[s.roleIcon,{backgroundColor:r.color+'18'}]}>
                    <MaterialCommunityIcons name={r.icon} size={26} color={r.color}/>
                  </View>
                  <View style={{flex:1, marginLeft:12}}>
                    <Text style={[s.roleLabel,{color:r.color}]}>{r.label}</Text>
                    <Text style={s.roleSub}>{r.sub}</Text>
                  </View>
                  <View style={[s.radioOuter,{borderColor:r.color}]}>
                    {role?.id===r.id && <View style={[s.radioInner,{backgroundColor:r.color}]}/>}
                  </View>
                </TouchableOpacity>
              ))}
            </>
          )}

          {/* ── Step 1: Personal/Organization Details ── */}
          {step === 1 && role && (
            <>
              <Text style={s.cardTitle}>{role.label} Details</Text>
              <Text style={s.cardSub}>Enter your {role.key==='household'?'household':'organization'} information</Text>
              <Field icon="account-outline"
                placeholder={role.key==='household'?'Your full name':'Organization / Agency name'}
                value={form.name} onChange={v=>set('name',v)}/>
              <Field icon="phone-outline" placeholder="+251XXXXXXXXX"
                value={form.phone} onChange={v=>set('phone',v)} keyboard="phone-pad"/>
              <View style={{flexDirection:'row',gap:10}}>
                <Field icon="map-marker-outline" placeholder="Region"
                  value={form.region} onChange={v=>set('region',v)} half/>
                <Field icon="city-variant-outline" placeholder="City"
                  value={form.city} onChange={v=>set('city',v)} half/>
              </View>
            </>
          )}

          {/* ── Step 2: Email & Password ── */}
          {step === 2 && (
            <>
              <Text style={s.cardTitle}>Account Security</Text>
              <Text style={s.cardSub}>Set your email and a strong password</Text>
              <Field icon="email-outline" placeholder="Email address"
                value={form.email} onChange={v=>set('email',v)} keyboard="email-address"/>
              <Field icon="lock-outline" placeholder="Create password (min. 6 chars)"
                value={form.password} onChange={v=>set('password',v)} secure/>
              <Field icon="lock-check-outline" placeholder="Confirm password"
                value={form.confirm} onChange={v=>set('confirm',v)} secure/>
              <View style={s.securityNote}>
                <MaterialCommunityIcons name="shield-outline" size={14} color={color.green}/>
                <Text style={s.securityText}>
                  Your data is encrypted and stored securely per Ethiopian Data Protection Law.
                </Text>
              </View>
            </>
          )}

          {/* ── Step 3: OTP Verification ── */}
          {step === 3 && (
            <>
              <View style={s.otpHeader}>
                <MaterialCommunityIcons name="message-lock-outline" size={48} color={color.primary}/>
                <Text style={s.cardTitle}>Verify Phone</Text>
                <Text style={s.cardSub}>
                  Enter the 4-digit code sent to{'\n'}{form.phone}
                </Text>
              </View>
              <View style={s.otpRow}>
                {otp.map((digit,i)=>(
                  <TextInput
                    key={i}
                    ref={otpRefs[i]}
                    style={[s.otpBox, digit && {borderColor:color.primary, backgroundColor:color.white_primary}]}
                    value={digit}
                    onChangeText={v=>handleOtpChange(i, v.slice(-1))}
                    keyboardType="number-pad"
                    maxLength={1}
                    textAlign="center"
                  />
                ))}
              </View>
              <TouchableOpacity style={s.resendBtn} onPress={handleRegister}>
                <Text style={s.resendText}>Resend Code</Text>
              </TouchableOpacity>
            </>
          )}

          {/* CTA button */}
          <TouchableOpacity
            style={[s.actionBtn, {backgroundColor: role?.color || color.primary}, isLoading&&{opacity:0.7}]}
            onPress={step < 2 ? (validateStep() ? next : undefined) : step===2 ? handleRegister : handleVerifyOTP}
            disabled={isLoading}
            activeOpacity={0.88}>
            {isLoading
              ? <ActivityIndicator color="#fff" size="small"/>
              : <>
                  <Text style={s.actionText}>
                    {step === 0 ? 'Continue' : step === 1 ? 'Continue' :
                     step === 2 ? 'Create Account' : 'Verify & Sign In'}
                  </Text>
                  <AntDesign name="arrowright" size={18} color="#fff"/>
                </>}
          </TouchableOpacity>

          {step === 0 && (
            <View style={s.signinRow}>
              <Text style={s.signinGray}>Already have an account? </Text>
              <TouchableOpacity onPress={()=>navigation.navigate('login')}>
                <Text style={s.signinBlue}>Sign In</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>

      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v=>setModal(p=>({...p,visible:v}))}
        fail={modal.fail} title={modal.title} message={modal.message}
        handleClose={()=>setModal(p=>({...p,visible:false}))}
      />
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  root:   {flex:1, backgroundColor:color.primary},
  scroll: {flexGrow:1, paddingBottom:30},
  // Header
  header: {paddingTop:50, paddingBottom:16, paddingHorizontal:20, flexDirection:'row', alignItems:'center'},
  backBtn:{width:36, height:36, borderRadius:18, backgroundColor:'rgba(255,255,255,0.2)',
    alignItems:'center', justifyContent:'center', marginRight:12},
  headerCenter:{flex:1},
  headerTitle: {fontSize:scale(20), fontFamily:'Nunito-Bold', color:'#fff'},
  headerSub:   {fontSize:scale(11), fontFamily:'Kanit-Regular', color:'rgba(255,255,255,0.75)', marginTop:2},
  // Progress
  progressBar: {
    flexDirection:'row', justifyContent:'space-between',
    paddingHorizontal:20, paddingBottom:20,
  },
  progItem:  {alignItems:'center', flex:1},
  progDot:   {width:28, height:28, borderRadius:14, alignItems:'center', justifyContent:'center', marginBottom:4},
  progNum:   {fontSize:scale(12), fontFamily:'Nunito-Bold'},
  progLabel: {fontSize:scale(9),  fontFamily:'Kanit-Regular'},
  // Card
  card: {
    backgroundColor:'#fff', borderRadius:24, marginHorizontal:16,
    padding:24, elevation:8,
  },
  cardTitle: {fontSize:scale(22), fontFamily:'Nunito-Bold', color:'#111827', marginBottom:4},
  cardSub:   {fontSize:scale(13), fontFamily:'Kanit-Regular', color:'#6B7280', marginBottom:20, lineHeight:20},
  // Role cards
  roleCard: {
    flexDirection:'row', alignItems:'center',
    borderWidth:1.5, borderColor:'#E5E7EB', borderRadius:14,
    padding:14, marginBottom:10,
  },
  roleIcon:  {width:48, height:48, borderRadius:24, alignItems:'center', justifyContent:'center'},
  roleLabel: {fontSize:scale(15), fontFamily:'Nunito-Bold'},
  roleSub:   {fontSize:scale(11), fontFamily:'Kanit-Regular', color:'#6B7280', marginTop:2},
  radioOuter:{width:22, height:22, borderRadius:11, borderWidth:2, alignItems:'center', justifyContent:'center'},
  radioInner:{width:12, height:12, borderRadius:6},
  // Fields
  field: {
    flexDirection:'row', alignItems:'center', gap:10,
    backgroundColor:'#F9FAFB', borderWidth:1.5, borderColor:'#E5E7EB',
    borderRadius:12, paddingHorizontal:14, paddingVertical:4,
    marginBottom:14,
  },
  input: {
    flex:1, fontSize:scale(14), fontFamily:'Kanit-Regular',
    color:'#111827', paddingVertical:12,
  },
  securityNote:{
    flexDirection:'row', alignItems:'flex-start', gap:6,
    backgroundColor:'#F0FDF4', borderRadius:10, padding:12, marginTop:4,
  },
  securityText:{fontSize:scale(11), fontFamily:'Kanit-Regular', color:'#16A34A', flex:1},
  // OTP
  otpHeader: {alignItems:'center', marginBottom:24},
  otpRow:    {flexDirection:'row', justifyContent:'center', gap:12, marginBottom:16},
  otpBox: {
    width:56, height:60, borderRadius:14, borderWidth:2, borderColor:'#E5E7EB',
    fontSize:scale(24), fontFamily:'Nunito-Bold', color:'#111827',
    backgroundColor:'#F9FAFB',
  },
  resendBtn: {alignSelf:'center', marginBottom:8},
  resendText:{fontSize:scale(13), fontFamily:'Nunito-Bold', color:color.primary},
  // Action button
  actionBtn: {
    flexDirection:'row', alignItems:'center', justifyContent:'center', gap:8,
    borderRadius:14, paddingVertical:16, marginTop:8, elevation:6,
  },
  actionText:{fontSize:scale(16), fontFamily:'Nunito-Bold', color:'#fff'},
  // Sign in link
  signinRow: {flexDirection:'row', justifyContent:'center', marginTop:20},
  signinGray:{fontSize:scale(13), fontFamily:'Kanit-Regular', color:'#6B7280'},
  signinBlue:{fontSize:scale(13), fontFamily:'Nunito-Bold',   color:color.primary},
});
