/**
 * Forgot Password Screen
 * Uses: POST /password-reset/initiate → POST /password-reset/complete
 * Account Service: https://account.besewonline.com
 */
import React, {useState} from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  TextInput, StatusBar, KeyboardAvoidingView,
  Platform, ScrollView, ActivityIndicator,
} from 'react-native';
import {color} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import SuccessFailModal from '../../components/modal/SuccessFailModal';

const BASE = 'https://account.besewonline.com';

// 3 steps: enter phone/email → enter OTP → set new password
const STEP = {PHONE:0, OTP:1, NEWPASS:2, DONE:3};

export default function ForgotPassword({navigation}) {
  const [step,     setStep]    = useState(STEP.PHONE);
  const [phone,    setPhone]   = useState('');
  const [otp,      setOtp]     = useState('');
  const [newPass,  setNewPass] = useState('');
  const [confirm,  setConfirm] = useState('');
  const [showPass, setShow]    = useState(false);
  const [loading,  setLoading] = useState(false);
  const [modal,    setModal]   = useState({visible:false,fail:false,title:'',message:''});

  const showErr = (msg) => setModal({visible:true,fail:true, title:'Error',   message:msg});
  const showOk  = (msg) => setModal({visible:true,fail:false,title:'Success', message:msg});

  // Step 1 — send OTP
  const handleSendOTP = async () => {
    if (!phone.trim()) { showErr('Please enter your phone number or email.'); return; }
    setLoading(true);
    try {
      const res  = await fetch(`${BASE}/password-reset/initiate`, {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({phoneNumber: phone.trim()}),
      });
      const data = await res.json();
      if (res.ok) {
        showOk('OTP sent to your phone number. Please check your SMS.');
        setTimeout(()=>{ setModal(p=>({...p,visible:false})); setStep(STEP.OTP); }, 1500);
      } else {
        showErr(data.message || data.msg || 'Could not send OTP. Please check the number.');
      }
    } catch { showErr('Network error. Please check your connection.'); }
    setLoading(false);
  };

  // Step 2 — verify OTP only
  const handleVerifyOTP = async () => {
    if (!otp.trim() || otp.length < 4) { showErr('Please enter the OTP code.'); return; }
    setLoading(true);
    try {
      const res  = await fetch(`${BASE}/password-reset/verify-otp`, {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({phoneNumber: phone.trim(), otp: otp.trim()}),
      });
      const data = await res.json();
      if (res.ok) {
        setStep(STEP.NEWPASS);
      } else {
        showErr(data.message || 'Invalid OTP. Please try again.');
      }
    } catch { showErr('Network error.'); }
    setLoading(false);
  };

  // Step 3 — complete reset
  const handleReset = async () => {
    if (!newPass || newPass.length < 6) { showErr('Password must be at least 6 characters.'); return; }
    if (newPass !== confirm)             { showErr("Passwords don't match."); return; }
    setLoading(true);
    try {
      const res  = await fetch(`${BASE}/password-reset/complete`, {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({
          phoneNumber: phone.trim(),
          otp:         otp.trim(),
          newPassword: newPass,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setStep(STEP.DONE);
      } else {
        showErr(data.message || 'Could not reset password. Please try again.');
      }
    } catch { showErr('Network error.'); }
    setLoading(false);
  };

  return (
    <KeyboardAvoidingView style={s.root}
      behavior={Platform.OS==='ios'?'padding':'height'}>
      <StatusBar backgroundColor={color.primary} barStyle="light-content"/>

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={()=>navigation.goBack()}>
          <AntDesign name="arrowleft" size={22} color="#fff"/>
        </TouchableOpacity>
        <View style={s.headerCenter}>
          <MaterialCommunityIcons name="lock-reset" size={40} color="#fff"/>
          <Text style={s.headerTitle}>Reset Password</Text>
          <Text style={s.headerSub}>Account Service · besewonline.com</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">

        {/* Progress steps */}
        <View style={s.stepBar}>
          {['Phone','OTP','New Password','Done'].map((label,i)=>(
            <View key={i} style={s.stepItem}>
              <View style={[s.stepDot,
                {backgroundColor: i<=step ? color.primary : '#E5E7EB'}]}>
                {i < step
                  ? <AntDesign name="check" size={12} color="#fff"/>
                  : <Text style={[s.stepNum,{color: i<=step?'#fff':'#9CA3AF'}]}>{i+1}</Text>}
              </View>
              <Text style={[s.stepLabel,{color:i<=step?color.primary:'#9CA3AF'}]}>{label}</Text>
            </View>
          ))}
        </View>

        <View style={s.card}>
          {/* ── Step 0: Phone/Email ── */}
          {step === STEP.PHONE && (
            <>
              <Text style={s.cardTitle}>Enter Phone Number</Text>
              <Text style={s.cardSub}>
                We'll send a 4-digit OTP to your registered phone number via SMS.
              </Text>
              <Text style={s.label}>Phone Number</Text>
              <View style={s.field}>
                <MaterialCommunityIcons name="phone-outline" size={20} color="#9CA3AF"/>
                <TextInput style={s.input} placeholder="+251XXXXXXXXX"
                  placeholderTextColor="#9CA3AF" value={phone}
                  onChangeText={setPhone} keyboardType="phone-pad"/>
              </View>
              <ActionBtn label="Send OTP" loading={loading} onPress={handleSendOTP}/>
            </>
          )}

          {/* ── Step 1: OTP ── */}
          {step === STEP.OTP && (
            <>
              <Text style={s.cardTitle}>Enter OTP Code</Text>
              <Text style={s.cardSub}>
                Check your SMS for the 4-digit code sent to {phone}
              </Text>
              <Text style={s.label}>OTP Code</Text>
              <View style={s.field}>
                <MaterialCommunityIcons name="message-text-outline" size={20} color="#9CA3AF"/>
                <TextInput style={s.input} placeholder="Enter 4-digit code"
                  placeholderTextColor="#9CA3AF" value={otp}
                  onChangeText={setOtp} keyboardType="number-pad" maxLength={6}/>
              </View>
              <ActionBtn label="Verify OTP" loading={loading} onPress={handleVerifyOTP}/>
              <TouchableOpacity style={s.resendBtn} onPress={handleSendOTP}>
                <Text style={s.resendText}>Resend OTP</Text>
              </TouchableOpacity>
            </>
          )}

          {/* ── Step 2: New password ── */}
          {step === STEP.NEWPASS && (
            <>
              <Text style={s.cardTitle}>Set New Password</Text>
              <Text style={s.cardSub}>Choose a strong password (min. 6 characters)</Text>
              <Text style={s.label}>New Password</Text>
              <View style={s.field}>
                <MaterialCommunityIcons name="lock-outline" size={20} color="#9CA3AF"/>
                <TextInput style={s.input} placeholder="New password"
                  placeholderTextColor="#9CA3AF" value={newPass}
                  onChangeText={setNewPass} secureTextEntry={!showPass}/>
                <TouchableOpacity onPress={()=>setShow(p=>!p)}>
                  <MaterialCommunityIcons name={showPass?'eye-off':'eye'} size={20} color="#9CA3AF"/>
                </TouchableOpacity>
              </View>
              <Text style={s.label}>Confirm Password</Text>
              <View style={s.field}>
                <MaterialCommunityIcons name="lock-check-outline" size={20} color="#9CA3AF"/>
                <TextInput style={s.input} placeholder="Confirm password"
                  placeholderTextColor="#9CA3AF" value={confirm}
                  onChangeText={setConfirm} secureTextEntry={!showPass}/>
              </View>
              <ActionBtn label="Reset Password" loading={loading} onPress={handleReset}/>
            </>
          )}

          {/* ── Step 3: Done ── */}
          {step === STEP.DONE && (
            <View style={s.doneWrap}>
              <View style={s.doneIcon}>
                <MaterialCommunityIcons name="check-circle" size={64} color={color.green}/>
              </View>
              <Text style={s.doneTitle}>Password Reset!</Text>
              <Text style={s.doneSub}>
                Your password has been reset successfully. You can now sign in with your new password.
              </Text>
              <TouchableOpacity style={s.signInBtn} onPress={()=>navigation.navigate('login')}>
                <Text style={s.signInText}>Go to Sign In</Text>
                <AntDesign name="arrowright" size={18} color="#fff"/>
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

function ActionBtn({label, loading, onPress}) {
  return (
    <TouchableOpacity style={s.actionBtn} onPress={onPress} disabled={loading} activeOpacity={0.88}>
      {loading
        ? <ActivityIndicator color="#fff" size="small"/>
        : <>
            <Text style={s.actionText}>{label}</Text>
            <AntDesign name="arrowright" size={18} color="#fff"/>
          </>}
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  root:   {flex:1, backgroundColor:color.primary},
  header: {paddingTop:50, paddingBottom:30, paddingHorizontal:20, position:'relative'},
  backBtn:{position:'absolute', top:50, left:20, padding:8,
    backgroundColor:'rgba(255,255,255,0.2)', borderRadius:20},
  headerCenter:{alignItems:'center', marginTop:10},
  headerTitle: {fontSize:scale(22), fontFamily:'Nunito-Bold', color:'#fff', marginTop:8},
  headerSub:   {fontSize:scale(11), fontFamily:'Kanit-Regular', color:'rgba(255,255,255,0.75)', marginTop:4},
  scroll: {flexGrow:1, paddingBottom:40},
  // Steps
  stepBar: {
    flexDirection:'row', justifyContent:'space-between',
    backgroundColor:'rgba(255,255,255,0.1)',
    marginHorizontal:16, borderRadius:14,
    paddingHorizontal:16, paddingVertical:12, marginBottom:4,
  },
  stepItem:  {alignItems:'center', flex:1},
  stepDot: {width:28, height:28, borderRadius:14, alignItems:'center', justifyContent:'center', marginBottom:4},
  stepNum:   {fontSize:scale(12), fontFamily:'Nunito-Bold'},
  stepLabel: {fontSize:scale(8),  fontFamily:'Kanit-Regular'},
  // Card
  card: {
    backgroundColor:'#fff', borderRadius:24, margin:16,
    padding:24, elevation:8,
  },
  cardTitle: {fontSize:scale(20), fontFamily:'Nunito-Bold', color:'#111827', marginBottom:6},
  cardSub:   {fontSize:scale(13), fontFamily:'Kanit-Regular', color:'#6B7280', marginBottom:20, lineHeight:20},
  label:     {fontSize:scale(13), fontFamily:'Nunito-Bold', color:'#374151', marginBottom:6},
  field: {
    flexDirection:'row', alignItems:'center', gap:10,
    backgroundColor:'#F9FAFB', borderWidth:1.5, borderColor:'#E5E7EB',
    borderRadius:12, paddingHorizontal:14, paddingVertical:4, marginBottom:16,
  },
  input: {
    flex:1, fontSize:scale(14), fontFamily:'Kanit-Regular',
    color:'#111827', paddingVertical:12,
  },
  actionBtn: {
    flexDirection:'row', alignItems:'center', justifyContent:'center', gap:8,
    backgroundColor:color.primary, borderRadius:14, paddingVertical:16, marginTop:4,
    elevation:6,
  },
  actionText:{fontSize:scale(15), fontFamily:'Nunito-Bold', color:'#fff'},
  resendBtn: {alignSelf:'center', marginTop:16},
  resendText:{fontSize:scale(13), fontFamily:'Nunito-Bold', color:color.primary},
  // Done
  doneWrap:  {alignItems:'center', paddingVertical:20},
  doneIcon:  {width:90, height:90, borderRadius:45, backgroundColor:color.light_green,
    alignItems:'center', justifyContent:'center', marginBottom:16},
  doneTitle: {fontSize:scale(22), fontFamily:'Nunito-Bold', color:'#111827', marginBottom:8},
  doneSub:   {fontSize:scale(13), fontFamily:'Kanit-Regular', color:'#6B7280',
    textAlign:'center', lineHeight:20, marginBottom:24},
  signInBtn: {
    flexDirection:'row', alignItems:'center', justifyContent:'center', gap:8,
    backgroundColor:color.primary, borderRadius:14, paddingVertical:14,
    paddingHorizontal:30, elevation:6,
  },
  signInText:{fontSize:scale(15), fontFamily:'Nunito-Bold', color:'#fff'},
});
