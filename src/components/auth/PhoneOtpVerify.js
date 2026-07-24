/**
 * Phone OTP verify — used on Account/Profile after sign-in
 * Account API: POST /account/otp/send|resend|verify
 */
import React, {useContext, useEffect, useRef, useState} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {color} from '../../styles/Styles';
import {AuthContext} from '../../Hooks/useContext/AuthContext';

const normalizeEt = phone => {
  if (!phone) return '';
  let p = String(phone).replace(/[\s\-()]/g, '');
  if (p.startsWith('0') && p.length >= 9) p = `+251${p.slice(1)}`;
  if (p.startsWith('251') && !p.startsWith('+')) p = `+${p}`;
  if (!p.startsWith('+') && /^9\d{8}$/.test(p)) p = `+251${p}`;
  return p;
};

export default function PhoneOtpVerify({
  phone,
  title = 'Verify phone',
  onVerified,
}) {
  const {sendOTP, verifyOTP, resendOTP} = useContext(AuthContext);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [sent, setSent] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [fail, setFail] = useState(false);
  const refs = [useRef(), useRef(), useRef(), useRef(), useRef(), useRef()];

  const phonenumber = normalizeEt(phone);

  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const t = setTimeout(() => setResendIn(v => v - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const send = async () => {
    if (!phonenumber || phonenumber.length < 10) {
      setFail(true);
      setMessage('Add a valid phone number (+251…) first, then verify.');
      return;
    }
    setLoading(true);
    setMessage('');
    const res = await sendOTP(phonenumber);
    setLoading(false);
    if (res.success) {
      setSent(true);
      setResendIn(60);
      setFail(false);
      setMessage(`OTP sent to ${phonenumber}`);
    } else {
      setFail(true);
      setMessage(res.message || 'Could not send OTP');
    }
  };

  const resend = async () => {
    if (resendIn > 0) return;
    setLoading(true);
    const res = await resendOTP(phonenumber);
    setLoading(false);
    if (res.success) {
      setResendIn(60);
      setFail(false);
      setMessage('A new OTP was sent.');
    } else {
      setFail(true);
      setMessage(res.message || 'Could not resend OTP');
    }
  };

  const verify = async () => {
    const code = otp.join('');
    if (code.length < 6) {
      setFail(true);
      setMessage('Enter the full 6-digit code.');
      return;
    }
    setLoading(true);
    const res = await verifyOTP(phonenumber, code);
    setLoading(false);
    if (res.success) {
      setFail(false);
      setMessage('Phone verified successfully.');
      onVerified?.(phonenumber);
    } else {
      setFail(true);
      setMessage(res.message || 'Invalid OTP');
    }
  };

  const onDigit = (i, v) => {
    const next = [...otp];
    next[i] = v.slice(-1);
    setOtp(next);
    if (v && i < 5) refs[i + 1].current?.focus();
    if (!v && i > 0) refs[i - 1].current?.focus();
  };

  return (
    <View style={s.card}>
      <View style={s.head}>
        <MaterialCommunityIcons
          name="message-lock-outline"
          size={22}
          color={color.primary}
        />
        <View style={{flex: 1, marginLeft: 10}}>
          <Text style={s.title}>{title}</Text>
          <Text style={s.sub}>
            {phonenumber
              ? `Verify ${phonenumber} with a one-time code`
              : 'Save your phone number, then request an OTP'}
          </Text>
        </View>
      </View>

      {!sent ? (
        <TouchableOpacity
          style={[s.btn, loading && {opacity: 0.7}]}
          onPress={send}
          disabled={loading}
          activeOpacity={0.88}>
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={s.btnText}>Send OTP</Text>
          )}
        </TouchableOpacity>
      ) : (
        <>
          <View style={s.otpRow}>
            {otp.map((d, i) => (
              <TextInput
                key={i}
                ref={refs[i]}
                style={[s.otpBox, d && s.otpOn]}
                value={d}
                onChangeText={v => onDigit(i, v)}
                keyboardType="number-pad"
                maxLength={1}
                textAlign="center"
              />
            ))}
          </View>
          <TouchableOpacity
            style={[s.btn, loading && {opacity: 0.7}]}
            onPress={verify}
            disabled={loading}
            activeOpacity={0.88}>
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={s.btnText}>Verify OTP</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={s.resend}
            onPress={resend}
            disabled={resendIn > 0 || loading}>
            <Text style={[s.resendText, resendIn > 0 && {opacity: 0.45}]}>
              {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend code'}
            </Text>
          </TouchableOpacity>
        </>
      )}

      {!!message && (
        <Text style={[s.msg, {color: fail ? '#C62828' : '#2E7D32'}]}>
          {message}
        </Text>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    elevation: 2,
    borderLeftWidth: 4,
    borderLeftColor: color.primary,
  },
  head: {flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12},
  title: {fontFamily: 'Nunito-Bold', fontSize: scale(14), color: '#111827'},
  sub: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: '#6B7280',
    marginTop: 2,
  },
  btn: {
    backgroundColor: color.primary,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  btnText: {fontFamily: 'Nunito-Bold', fontSize: scale(14), color: '#fff'},
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 6,
  },
  otpBox: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    fontFamily: 'Nunito-Bold',
    fontSize: scale(16),
    color: '#111827',
  },
  otpOn: {borderColor: color.primary, backgroundColor: '#EEF4FF'},
  resend: {alignSelf: 'center', marginTop: 10},
  resendText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(12),
    color: color.primary,
  },
  msg: {
    marginTop: 10,
    fontFamily: 'Kanit-Regular',
    fontSize: scale(12),
    lineHeight: 18,
  },
});
