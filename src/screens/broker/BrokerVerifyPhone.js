/**
 * BrokerVerifyPhone — OTP phone verification for brokers.
 *
 * Shown after login when account status is 'pending_otp'.
 * Once verified:  account becomes active → broker appears in Find Brokers on web.
 */
import React, {useContext, useState, useEffect} from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, StatusBar,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {color, textStyles} from '../../styles/Styles';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import SuccessFailModal from '../../components/modal/SuccessFailModal';

export default function BrokerVerifyPhone({navigation}) {
  const {userInfo, sendOTP, verifyOTP, getAccountStatus} = useContext(AuthContext);

  const phone = userInfo?.phonenumber || userInfo?.phone_number || '';
  const [otp,        setOtp]        = useState('');
  const [loading,    setLoading]    = useState(false);
  const [otpSent,    setOtpSent]    = useState(false);
  const [cooldown,   setCooldown]   = useState(0);
  const [modal, setModal] = useState({visible:false, fail:false, title:'', message:''});

  // Auto-send OTP when screen mounts
  useEffect(() => {
    handleSendOtp();
  }, []);

  // Countdown timer for resend cooldown
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleSendOtp = async () => {
    if (!phone) return;
    setLoading(true);
    const result = await sendOTP(phone);
    setLoading(false);
    if (result?.success !== false) {
      setOtpSent(true);
      setCooldown(60);
    } else {
      setModal({visible:true, fail:true, title:'Error', message: result?.message || 'Could not send OTP. Please try again.'});
    }
  };

  const handleVerify = async () => {
    if (!otp || otp.length < 4) {
      setModal({visible:true, fail:true, title:'Error', message:'Please enter the 6-digit OTP code.'});
      return;
    }
    setLoading(true);
    const result = await verifyOTP(phone, otp);
    setLoading(false);
    if (!result?.success) {
      setModal({visible:true, fail:true, title:'Invalid OTP', message: result?.message || 'Incorrect code. Please try again.'});
      return;
    }
    // Account is now active — refresh status in context
    await getAccountStatus();
    setModal({
      visible: true, fail: false,
      title: 'Phone Verified!',
      message: 'Your account is now active. You will now appear in the Besew Find Brokers directory.',
    });
  };

  const handleModalClose = () => {
    setModal(m => ({...m, visible: false}));
    if (!modal.fail) {
      // Success — go back to profile
      navigation.goBack();
    }
  };

  return (
    <KeyboardAvoidingView
      style={s.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <StatusBar backgroundColor={color.primary} barStyle="light-content"/>

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons name="arrow-left" size={22} color="#fff"/>
        </TouchableOpacity>
        <View style={{flex:1}}>
          <Text style={s.headerTitle}>Verify Phone</Text>
          <Text style={s.headerSub}>Required to activate your broker account</Text>
        </View>
      </View>

      {/* Card */}
      <View style={s.card}>
        <MaterialCommunityIcons name="cellphone-check" size={48} color={color.primary} style={{alignSelf:'center', marginBottom:16}}/>

        <Text style={[textStyles.text_Bold, {fontSize: scale(20), textAlign:'center', marginBottom:8}]}>
          Verify Your Phone
        </Text>

        <Text style={[textStyles.text_regular_gray, {fontSize: scale(13), textAlign:'center', lineHeight:20, marginBottom:24}]}>
          {otpSent
            ? `An OTP code was sent to ${phone}.\nEnter it below to activate your account.`
            : `We will send a verification code to ${phone}.`}
        </Text>

        {/* OTP input */}
        <View style={s.inputRow}>
          <MaterialCommunityIcons name="message-text-outline" size={20} color="#9CA3AF" style={{marginRight:10}}/>
          <TextInput
            style={s.input}
            placeholder="000000"
            placeholderTextColor="#9CA3AF"
            value={otp}
            onChangeText={v => setOtp(v.replace(/\D/g,'').slice(0,6))}
            keyboardType="number-pad"
            maxLength={6}
            textAlign="center"
          />
        </View>

        {/* Resend */}
        <TouchableOpacity
          onPress={handleSendOtp}
          disabled={cooldown > 0 || loading}
          style={{alignSelf:'flex-end', marginBottom:20}}>
          <Text style={[{color: cooldown > 0 ? '#9CA3AF' : color.primary, fontSize:scale(12), fontFamily:'Nunito-Bold'}]}>
            {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
          </Text>
        </TouchableOpacity>

        {/* Verify button */}
        <TouchableOpacity
          style={[s.btn, {opacity: loading || otp.length < 4 ? 0.6 : 1}]}
          onPress={handleVerify}
          disabled={loading || otp.length < 4}
          activeOpacity={0.85}>
          {loading
            ? <ActivityIndicator color="#fff" size="small"/>
            : <Text style={s.btnText}>Verify & Activate →</Text>}
        </TouchableOpacity>

        {/* Info note */}
        <View style={s.infoBox}>
          <MaterialCommunityIcons name="information-outline" size={14} color="#2196F3" style={{marginRight:6, marginTop:1}}/>
          <Text style={{fontSize:scale(11), color:'#1565C0', flex:1, fontFamily:'Kanit-Regular', lineHeight:16}}>
            Once verified, your broker profile becomes active and you will appear in the household Find Brokers directory.
          </Text>
        </View>
      </View>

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

const s = StyleSheet.create({
  root:      {flex:1, backgroundColor: color.primary},
  header:    {paddingTop:52, paddingBottom:20, paddingHorizontal:20, flexDirection:'row', alignItems:'center'},
  backBtn:   {width:36, height:36, borderRadius:18, backgroundColor:'rgba(255,255,255,0.2)', alignItems:'center', justifyContent:'center', marginRight:12},
  headerTitle: {fontSize:scale(18), fontFamily:'Nunito-Bold', color:'#fff'},
  headerSub: {fontSize:scale(11), fontFamily:'Kanit-Regular', color:'rgba(255,255,255,0.75)', marginTop:2},
  card:      {backgroundColor:'#fff', borderRadius:24, marginHorizontal:16, padding:24, elevation:8},
  inputRow:  {flexDirection:'row', alignItems:'center', backgroundColor:'#F9FAFB', borderWidth:1.5, borderColor:'#E5E7EB', borderRadius:12, paddingHorizontal:14, paddingVertical:4, marginBottom:8},
  input:     {flex:1, fontSize:scale(24), fontFamily:'Nunito-Bold', color:'#111827', paddingVertical:12, letterSpacing:8},
  btn:       {backgroundColor:color.primary, borderRadius:14, paddingVertical:16, alignItems:'center', justifyContent:'center', elevation:6, marginBottom:16},
  btnText:   {color:'#fff', fontSize:scale(16), fontFamily:'Nunito-Bold'},
  infoBox:   {flexDirection:'row', backgroundColor:'#E3F2FD', borderRadius:10, padding:12, marginTop:4},
});
