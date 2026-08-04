/**
 * Phone OTP verify — Account/Profile after sign-in
 * Account API: POST /accounts/send-otp | POST /accounts/resend-otp | POST /accounts/verify-otp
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
import {hh, hhShadow} from '../../styles/householdTheme';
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
  compact = false,
}) {
  const {sendOTP, verifyOTP, resendOTP} = useContext(AuthContext);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [sent, setSent] = useState(false);
  const [verified, setVerified] = useState(false);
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
      setMessage(`Code sent to ${phonenumber}`);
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
      setMessage('A new code was sent.');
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
      setVerified(true);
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

  if (verified) {
    return (
      <View style={[s.card, compact && s.cardCompact]}>
        <View style={s.verifiedRow}>
          <View style={s.verifiedIcon}>
            <MaterialCommunityIcons name="check-decagram" size={22} color={hh.success} />
          </View>
          <View style={{flex: 1}}>
            <Text style={s.verifiedTitle}>Phone verified</Text>
            <Text style={s.verifiedSub}>{phonenumber}</Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={[s.card, compact && s.cardCompact]}>
      <View style={s.head}>
        <View style={s.iconWell}>
          <MaterialCommunityIcons
            name="shield-key-outline"
            size={20}
            color={hh.primary}
          />
        </View>
        <View style={{flex: 1}}>
          <Text style={s.title}>{title}</Text>
          <Text style={s.sub}>
            {phonenumber
              ? `We'll send a 6-digit code to ${phonenumber}`
              : 'Enter your phone above, then request a code'}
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
            <>
              <MaterialCommunityIcons name="message-text-outline" size={18} color="#fff" />
              <Text style={s.btnText}>Send verification code</Text>
            </>
          )}
        </TouchableOpacity>
      ) : (
        <>
          <Text style={s.codeLabel}>Enter code</Text>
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
                selectTextOnFocus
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
              <Text style={s.btnText}>Confirm code</Text>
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
        <View style={[s.msgBox, fail ? s.msgFail : s.msgOk]}>
          <MaterialCommunityIcons
            name={fail ? 'alert-circle-outline' : 'check-circle-outline'}
            size={16}
            color={fail ? hh.danger : hh.success}
          />
          <Text style={[s.msg, {color: fail ? hh.danger : hh.success}]}>
            {message}
          </Text>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: hh.card,
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: hh.lineSoft,
    ...hhShadow.card,
  },
  cardCompact: {
    marginTop: 4,
    marginBottom: 4,
    backgroundColor: hh.primarySoft,
    borderColor: hh.primaryWash,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
    gap: 12,
  },
  iconWell: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: hh.primaryWash,
  },
  title: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(14),
    color: hh.ink,
  },
  sub: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: hh.muted,
    marginTop: 3,
    lineHeight: 16,
  },
  codeLabel: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(11),
    color: hh.inkSoft,
    marginBottom: 8,
  },
  btn: {
    backgroundColor: hh.primary,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  btnText: {fontFamily: 'Nunito-Bold', fontSize: scale(14), color: '#fff'},
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 6,
  },
  otpBox: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: hh.line,
    backgroundColor: '#fff',
    fontFamily: 'Nunito-Bold',
    fontSize: scale(18),
    color: hh.ink,
  },
  otpOn: {
    borderColor: hh.primary,
    backgroundColor: '#fff',
  },
  resend: {alignSelf: 'center', marginTop: 12, paddingVertical: 4},
  resendText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(12),
    color: hh.primary,
  },
  msgBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  msgFail: {backgroundColor: hh.dangerSoft},
  msgOk: {backgroundColor: hh.successSoft},
  msg: {
    flex: 1,
    fontFamily: 'Kanit-Regular',
    fontSize: scale(12),
    lineHeight: 17,
  },
  verifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  verifiedIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: hh.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifiedTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(14),
    color: hh.ink,
  },
  verifiedSub: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(12),
    color: hh.muted,
    marginTop: 2,
  },
});
