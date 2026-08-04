/**
 * BrokerVerifyPhone — Professional OTP verification screen
 */
import React, {useContext, useState, useEffect, useRef} from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, StatusBar,
  KeyboardAvoidingView, Platform, Animated,
  Dimensions,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {color} from '../../styles/Styles';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import SuccessFailModal from '../../components/modal/SuccessFailModal';

const {width} = Dimensions.get('window');
const OTP_LENGTH = 6;

export default function BrokerVerifyPhone({navigation}) {
  const {userInfo, sendOTP, verifyOTP, getAccountStatus} = useContext(AuthContext);
  const phone = userInfo?.phonenumber || userInfo?.phone_number || '';
  const maskedPhone = phone.replace(/(\+\d{4})\d+(\d{3})/, '$1·····$2');

  // OTP boxes — one ref per digit
  const inputRefs = useRef([...Array(OTP_LENGTH)].map(() => React.createRef()));
  const [digits,   setDigits]   = useState(Array(OTP_LENGTH).fill(''));
  const [loading,  setLoading]  = useState(false);
  const [otpSent,  setOtpSent]  = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [modal,    setModal]    = useState({visible:false, fail:false, title:'', message:''});

  // Animations
  const fadeAnim   = useRef(new Animated.Value(0)).current;
  const slideAnim  = useRef(new Animated.Value(30)).current;
  const shakeAnim  = useRef(new Animated.Value(0)).current;
  const pulseAnim  = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim,  {toValue:1, duration:500, useNativeDriver:true}),
      Animated.timing(slideAnim, {toValue:0, duration:500, useNativeDriver:true}),
    ]).start();
    handleSendOtp();
    startPulse();
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const startPulse = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {toValue:1.08, duration:800, useNativeDriver:true}),
        Animated.timing(pulseAnim, {toValue:1,    duration:800, useNativeDriver:true}),
      ])
    ).start();
  };

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, {toValue:8,  duration:60,  useNativeDriver:true}),
      Animated.timing(shakeAnim, {toValue:-8, duration:60,  useNativeDriver:true}),
      Animated.timing(shakeAnim, {toValue:6,  duration:60,  useNativeDriver:true}),
      Animated.timing(shakeAnim, {toValue:-6, duration:60,  useNativeDriver:true}),
      Animated.timing(shakeAnim, {toValue:0,  duration:60,  useNativeDriver:true}),
    ]).start();
  };

  const handleSendOtp = async () => {
    if (!phone) return;
    setLoading(true);
    const result = await sendOTP(phone);
    setLoading(false);
    if (result?.success !== false) {
      setOtpSent(true);
      setCooldown(60);
      // focus first box
      setTimeout(() => inputRefs.current[0]?.current?.focus(), 300);
    } else {
      setModal({visible:true, fail:true, title:'Error', message: result?.message || 'Could not send OTP.'});
    }
  };

  const handleDigitChange = (val, idx) => {
    const d = val.replace(/\D/g,'').slice(-1);
    const next = [...digits];
    next[idx] = d;
    setDigits(next);
    if (d && idx < OTP_LENGTH - 1) {
      inputRefs.current[idx + 1]?.current?.focus();
    }
    // auto-submit when last digit filled
    if (d && idx === OTP_LENGTH - 1) {
      const full = next.join('');
      if (full.length === OTP_LENGTH) handleVerify(full);
    }
  };

  const handleKeyPress = (e, idx) => {
    if (e.nativeEvent.key === 'Backspace' && !digits[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.current?.focus();
      const next = [...digits];
      next[idx - 1] = '';
      setDigits(next);
    }
  };

  const handleVerify = async (otpOverride) => {
    const otp = otpOverride || digits.join('');
    if (otp.length < OTP_LENGTH) { shake(); return; }
    setLoading(true);
    const result = await verifyOTP(phone, otp);
    setLoading(false);
    if (!result?.success) {
      shake();
      setDigits(Array(OTP_LENGTH).fill(''));
      setTimeout(() => inputRefs.current[0]?.current?.focus(), 100);
      setModal({visible:true, fail:true, title:'Invalid Code', message: result?.message || 'The code you entered is incorrect. Please try again.'});
      return;
    }
    await getAccountStatus();
    setModal({
      visible: true, fail: false,
      title: '🎉 Account Activated!',
      message: 'Your phone is verified. You are now live on the Besew Find Brokers directory.',
    });
  };

  const handleModalClose = () => {
    setModal(m => ({...m, visible: false}));
    if (!modal.fail) navigation.goBack();
  };

  const otpFilled = digits.every(d => d !== '');
  const progress  = digits.filter(d => d !== '').length / OTP_LENGTH;

  return (
    <KeyboardAvoidingView
      style={{flex:1}}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <StatusBar barStyle="light-content" backgroundColor={color.primary}/>

      {/* ── Background gradient ── */}
      <LinearGradient
        colors={[color.primary, '#3D5AF1', '#1A237E']}
        start={{x:0, y:0}} end={{x:1, y:1}}
        style={StyleSheet.absoluteFillObject}/>

      {/* ── Back button ── */}
      <TouchableOpacity
        style={s.backBtn}
        onPress={() => navigation.goBack()}>
        <MaterialCommunityIcons name="arrow-left" size={22} color="#fff"/>
      </TouchableOpacity>

      {/* ── Content ── */}
      <Animated.View style={[s.content, {opacity: fadeAnim, transform:[{translateY: slideAnim}]}]}>

        {/* Icon with pulse */}
        <Animated.View style={[s.iconCircle, {transform:[{scale: pulseAnim}]}]}>
          <LinearGradient
            colors={['rgba(255,255,255,0.3)','rgba(255,255,255,0.1)']}
            style={s.iconGrad}>
            <MaterialCommunityIcons name="message-lock-outline" size={40} color="#fff"/>
          </LinearGradient>
        </Animated.View>

        <Text style={s.title}>Phone Verification</Text>
        <Text style={s.subtitle}>
          {otpSent
            ? `We sent a 6-digit code to`
            : `We will send a verification code to`}
        </Text>
        <View style={s.phoneChip}>
          <MaterialCommunityIcons name="phone-check-outline" size={14} color={color.primary}/>
          <Text style={s.phoneText}>{maskedPhone}</Text>
        </View>

        {/* Progress bar */}
        <View style={s.progressTrack}>
          <Animated.View style={[s.progressFill, {width: `${progress * 100}%`}]}/>
        </View>

        {/* ── OTP Boxes ── */}
        <Animated.View style={[s.boxesRow, {transform:[{translateX: shakeAnim}]}]}>
          {digits.map((d, i) => (
            <View key={i} style={[
              s.boxWrap,
              d ? s.boxFilled : s.boxEmpty,
              i === digits.filter(x=>x).length && !d ? s.boxActive : null,
            ]}>
              <TextInput
                ref={inputRefs.current[i]}
                style={s.boxInput}
                value={d}
                onChangeText={v => handleDigitChange(v, i)}
                onKeyPress={e => handleKeyPress(e, i)}
                keyboardType="number-pad"
                maxLength={1}
                selectTextOnFocus
                caretHidden
              />
              {!d && <View style={s.boxCursor}/>}
            </View>
          ))}
        </Animated.View>

        {/* Resend */}
        <View style={s.resendRow}>
          {cooldown > 0 ? (
            <Text style={s.resendCooldown}>
              Resend in <Text style={{fontFamily:'Nunito-Bold', color:'#fff'}}>{cooldown}s</Text>
            </Text>
          ) : (
            <TouchableOpacity onPress={handleSendOtp} disabled={loading}>
              <Text style={s.resendBtn}>
                Didn't receive it?{' '}
                <Text style={{fontFamily:'Nunito-Bold', color:'#fff', textDecorationLine:'underline'}}>
                  Resend code
                </Text>
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Verify button */}
        <TouchableOpacity
          style={[s.verifyBtn, (!otpFilled || loading) && {opacity:0.5}]}
          onPress={() => handleVerify()}
          disabled={!otpFilled || loading}
          activeOpacity={0.85}>
          <LinearGradient
            colors={otpFilled ? ['#FF6B35','#F44336'] : ['rgba(255,255,255,0.2)','rgba(255,255,255,0.1)']}
            start={{x:0,y:0}} end={{x:1,y:0}}
            style={s.verifyGrad}>
            {loading ? (
              <ActivityIndicator color="#fff" size="small"/>
            ) : (
              <>
                <MaterialCommunityIcons name="shield-check" size={20} color="#fff" style={{marginRight:8}}/>
                <Text style={s.verifyText}>Verify & Activate Account</Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>

        {/* Info note */}
        <View style={s.infoNote}>
          <MaterialCommunityIcons name="information-outline" size={13} color="rgba(255,255,255,0.5)" style={{marginRight:5}}/>
          <Text style={s.infoText}>
            Once verified, you appear in the Besew Find Brokers directory for households to contact.
          </Text>
        </View>

      </Animated.View>

      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v => setModal(m => ({...m, visible:v}))}
        fail={modal.fail}
        title={modal.title}
        message={modal.message}
        handleClose={handleModalClose}
      />
    </KeyboardAvoidingView>
  );
}

const BOX = (width - 80) / OTP_LENGTH;

const s = StyleSheet.create({
  backBtn: {
    position:'absolute', top:52, left:20, zIndex:10,
    width:40, height:40, borderRadius:20,
    backgroundColor:'rgba(255,255,255,0.15)',
    alignItems:'center', justifyContent:'center',
  },
  content: {
    flex:1, alignItems:'center',
    paddingTop: 100, paddingHorizontal: 24,
  },
  iconCircle: {marginBottom: 24},
  iconGrad: {
    width:88, height:88, borderRadius:44,
    alignItems:'center', justifyContent:'center',
  },
  title: {
    fontSize: scale(26), fontFamily:'Nunito-Bold',
    color:'#fff', marginBottom:8, textAlign:'center',
  },
  subtitle: {
    fontSize: scale(13), fontFamily:'Kanit-Regular',
    color:'rgba(255,255,255,0.7)', textAlign:'center',
  },
  phoneChip: {
    flexDirection:'row', alignItems:'center', gap:6,
    backgroundColor:'rgba(255,255,255,0.15)',
    borderRadius:20, paddingHorizontal:14, paddingVertical:7,
    marginTop:8, marginBottom:24,
    borderWidth:1, borderColor:'rgba(255,255,255,0.25)',
  },
  phoneText: {
    fontSize: scale(14), fontFamily:'Nunito-Bold', color:'#fff',
  },

  // Progress
  progressTrack: {
    width:'100%', height:3, backgroundColor:'rgba(255,255,255,0.15)',
    borderRadius:2, marginBottom:24, overflow:'hidden',
  },
  progressFill: {
    height:'100%', backgroundColor:'#FF6B35', borderRadius:2,
  },

  // OTP boxes
  boxesRow: {
    flexDirection:'row', gap:8, marginBottom:24,
  },
  boxWrap: {
    width:BOX, height:BOX * 1.2, borderRadius:14,
    alignItems:'center', justifyContent:'center',
    borderWidth:2,
  },
  boxEmpty:  {backgroundColor:'rgba(255,255,255,0.08)', borderColor:'rgba(255,255,255,0.2)'},
  boxFilled: {backgroundColor:'rgba(255,255,255,0.25)', borderColor:'rgba(255,255,255,0.8)'},
  boxActive: {backgroundColor:'rgba(255,255,255,0.12)', borderColor:'#FF6B35'},
  boxInput: {
    position:'absolute', width:'100%', height:'100%',
    textAlign:'center', fontSize:scale(22), fontFamily:'Nunito-Bold',
    color:'#fff', backgroundColor:'transparent',
    opacity: 1,
  },
  boxCursor: {
    width:2, height:scale(22), backgroundColor:'rgba(255,255,255,0.6)',
    borderRadius:1,
  },

  // Resend
  resendRow:     {marginBottom:28},
  resendCooldown:{fontSize:scale(13), fontFamily:'Kanit-Regular', color:'rgba(255,255,255,0.55)'},
  resendBtn:     {fontSize:scale(13), fontFamily:'Kanit-Regular', color:'rgba(255,255,255,0.55)', textAlign:'center'},

  // Verify button
  verifyBtn: {width:'100%', borderRadius:16, overflow:'hidden', marginBottom:20, elevation:6},
  verifyGrad: {
    flexDirection:'row', alignItems:'center', justifyContent:'center',
    paddingVertical:16,
  },
  verifyText: {color:'#fff', fontSize:scale(15), fontFamily:'Nunito-Bold'},

  // Info
  infoNote: {
    flexDirection:'row', alignItems:'flex-start',
    paddingHorizontal:8,
  },
  infoText: {
    flex:1, fontSize:scale(11), fontFamily:'Kanit-Regular',
    color:'rgba(255,255,255,0.45)', lineHeight:16, textAlign:'center',
  },
});
