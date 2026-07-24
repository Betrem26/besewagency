/**
 * LogIn Screen — phone + password + Continue with Google
 * Account API: POST /auth/login { phonenumber, password }
 * Google:     GET /auth/google?prompt=select_account
 */
import React, {useContext, useState} from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Image,
  KeyboardAvoidingView, Platform,
  ScrollView, ActivityIndicator, TextInput, StatusBar,
} from 'react-native';
import {color} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import SuccessFailModal from '../../components/modal/SuccessFailModal';

const COUNTRY_CODE = '+251';

export default function LogIn({navigation}) {
  const {login, loginWithPhone} = useContext(AuthContext);

  const [localPhone, setLocalPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [isLoading, setLoading] = useState(false);
  const [modal, setModal] = useState({visible: false, fail: false, title: '', message: ''});

  const showError = (msg) =>
    setModal({visible: true, fail: true, title: 'Sign In Failed', message: msg});

  const fullPhone = () => {
    let local = localPhone.replace(/\D/g, '');
    if (local.startsWith('0')) local = local.slice(1);
    return `${COUNTRY_CODE}${local}`;
  };

  const handleLogin = async () => {
    const digits = localPhone.replace(/\D/g, '').replace(/^0/, '');
    if (digits.length < 9) {
      showError('Enter a valid Ethiopian phone number (9 digits).');
      return;
    }
    if (!password.trim()) {
      showError('Please enter your password.');
      return;
    }
    if (password.trim().length < 6) {
      showError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    const result = await loginWithPhone(fullPhone(), password);
    setLoading(false);
    if (!result.success) {
      showError(result.message || 'Sign in failed. Please try again.');
    }
  };

  const DEMO_ROLES = [
    {label: 'Agent', sub: 'Agency / BPO', icon: 'briefcase-account', color: '#3680E1', user: {account_type: 1, agency_name: 'Demo Agency', email: 'agent@demo.com', appRole: 'agent', app_role: 'agent', role: 'agency', _demo: true}},
    {label: 'Broker', sub: 'Licensed Broker', icon: 'handshake-outline', color: '#9C27B0', user: {account_type: 2, agency_name: 'Demo Broker', email: 'broker@demo.com', appRole: 'broker', app_role: 'broker', role: 'broker', _demo: true}},
    {label: 'Household', sub: 'Home Employer', icon: 'home-heart', color: '#E91E63', user: {account_type: 4, agency_name: 'Demo Household', email: 'household@demo.com', appRole: 'household', app_role: 'household', role: 'user', _demo: true}},
  ];

  const enterDemo = (user) => {
    setModal({
      visible: true,
      fail: true,
      title: 'Demo has no API token',
      message:
        'Quick Demo opens the UI only — it cannot submit household requests to Party (no JWT). Sign in with your real phone + password above, then try Submit again.',
    });
    // Still allow browsing UI if they insist — but mark demo so submit can block clearly
    login({...user, _demo: true});
  };

  return (
    <KeyboardAvoidingView
      style={{flex: 1, backgroundColor: color.primary}}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <StatusBar backgroundColor={color.primary} barStyle="light-content" />
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">

        <View style={s.brand}>
          <View style={s.logoWrap}>
            <Image
              source={require('../../assets/images/besewLogo.png')}
              style={s.logo}
              resizeMode="contain"
            />
          </View>
          <Text style={s.brandName}>Besew</Text>
          <Text style={s.brandSub}>Ethiopian Household Worker Platform</Text>
        </View>

        <View style={s.card}>
          <Text style={s.title}>Welcome back</Text>
          <Text style={s.subtitle}>Sign in with your phone number</Text>

          {/* Phone */}
          <Text style={s.label}>Phone Number</Text>
          <View style={s.field}>
            <MaterialCommunityIcons name="phone-outline" size={20} color="#9CA3AF" />
            <Text style={s.cc}>{COUNTRY_CODE}</Text>
            <TextInput
              style={s.input}
              placeholder="9XXXXXXXX"
              placeholderTextColor="#9CA3AF"
              value={localPhone}
              onChangeText={t => setLocalPhone(t.replace(/[^\d]/g, '').slice(0, 10))}
              keyboardType="phone-pad"
              autoCorrect={false}
              maxLength={10}
            />
          </View>

          {/* Password */}
          <Text style={s.label}>Password</Text>
          <View style={s.field}>
            <MaterialCommunityIcons name="lock-outline" size={20} color="#9CA3AF" />
            <TextInput
              style={s.input}
              placeholder="Enter password"
              placeholderTextColor="#9CA3AF"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPass}
            />
            <TouchableOpacity
              onPress={() => setShowPass(p => !p)}
              hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}>
              <MaterialCommunityIcons
                name={showPass ? 'eye-off' : 'eye'}
                size={20}
                color="#9CA3AF"
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={s.forgotRow}
            onPress={() => navigation.navigate('forgot-password')}>
            <Text style={s.forgotText}>Forgot password?</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[s.signInBtn, isLoading && {opacity: 0.75}]}
            onPress={handleLogin}
            disabled={isLoading}
            activeOpacity={0.88}>
            {isLoading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Text style={s.signInText}>Sign In</Text>
                <AntDesign name="arrowright" size={18} color="#fff" />
              </>
            )}
          </TouchableOpacity>

          {/* Divider */}
          <View style={s.orRow}>
            <View style={s.orLine} />
            <Text style={s.orText}>or</Text>
            <View style={s.orLine} />
          </View>

          {/* Continue with Google — Account Service OAuth */}
          <TouchableOpacity
            style={s.googleBtn}
            onPress={() => navigation.navigate('google-auth')}
            activeOpacity={0.88}>
            <MaterialCommunityIcons name="google" size={22} color="#EA4335" />
            <Text style={s.googleText}>Continue with Google</Text>
          </TouchableOpacity>

          <View style={s.signUpRow}>
            <Text style={s.signUpGray}>Don't have an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('terms')}>
              <Text style={s.signUpBlue}>Create Account</Text>
            </TouchableOpacity>
          </View>
        </View>

<<<<<<< HEAD
=======
        <View style={s.divRow}>
          <View style={s.div} />
          <Text style={s.divText}>Quick Demo Access</Text>
          <View style={s.div} />
        </View>

        <View style={s.roleRow}>
          {DEMO_ROLES.map((r, i) => (
            <TouchableOpacity
              key={i}
              style={[s.roleCard, {borderTopColor: r.color, borderTopWidth: 3}]}
              onPress={() => enterDemo(r.user)}
              activeOpacity={0.85}>
              <View style={[s.roleIcon, {backgroundColor: r.color + '18'}]}>
                <MaterialCommunityIcons name={r.icon} size={24} color={r.color} />
              </View>
              <Text style={[s.roleLabel, {color: r.color}]}>{r.label}</Text>
              <Text style={s.roleSub}>{r.sub}</Text>
            </TouchableOpacity>
          ))}
        </View>

>>>>>>> origin/broker-role-and-party-wire
        <Text style={s.footer}>
          Besew Platform · Licensed Brokers · Verified Workers
        </Text>
      </ScrollView>

      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v => setModal(p => ({...p, visible: v}))}
        fail={modal.fail}
        title={modal.title}
        message={modal.message}
        handleClose={() => setModal(p => ({...p, visible: false}))}
      />
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  scroll: {flexGrow: 1, paddingBottom: 30},
  brand: {
    alignItems: 'center', paddingTop: 60, paddingBottom: 36,
    backgroundColor: color.primary,
  },
  logoWrap: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
  },
  logo: {width: 48, height: 48},
  brandName: {
    fontSize: scale(30), fontFamily: 'Nunito-Bold', color: '#fff', letterSpacing: 1,
  },
  brandSub: {
    fontSize: scale(12), fontFamily: 'Kanit-Regular',
    color: 'rgba(255,255,255,0.8)', marginTop: 4,
  },
  card: {
    backgroundColor: '#fff', borderRadius: 24, margin: 16, padding: 24, elevation: 8,
    shadowColor: '#000', shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.12, shadowRadius: 12,
  },
  title: {fontSize: scale(24), fontFamily: 'Nunito-Bold', color: '#111827', marginBottom: 4},
  subtitle: {
    fontSize: scale(14), fontFamily: 'Kanit-Regular', color: '#6B7280', marginBottom: 24,
  },
  label: {fontSize: scale(13), fontFamily: 'Nunito-Bold', color: '#374151', marginBottom: 6},
  field: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#F9FAFB', borderWidth: 1.5, borderColor: '#E5E7EB',
    borderRadius: 12, paddingHorizontal: 14, paddingVertical: 4, marginBottom: 16,
  },
  cc: {
    fontSize: scale(14), fontFamily: 'Nunito-Bold', color: '#111827',
    paddingRight: 4, borderRightWidth: 1, borderRightColor: '#E5E7EB', marginRight: 4,
  },
  input: {
    flex: 1, fontSize: scale(14), fontFamily: 'Kanit-Regular',
    color: '#111827', paddingVertical: 12,
  },
  forgotRow: {alignSelf: 'flex-end', marginBottom: 22, marginTop: -8},
  forgotText: {fontSize: scale(13), fontFamily: 'Nunito-Bold', color: color.primary},
  signInBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: color.primary, borderRadius: 14, paddingVertical: 16,
    shadowColor: color.primary, shadowOffset: {width: 0, height: 6},
    shadowOpacity: 0.35, shadowRadius: 10, elevation: 8,
  },
  signInText: {fontSize: scale(16), fontFamily: 'Nunito-Bold', color: '#fff'},
  orRow: {flexDirection: 'row', alignItems: 'center', marginVertical: 18},
  orLine: {flex: 1, height: 1, backgroundColor: '#E5E7EB'},
  orText: {
    marginHorizontal: 12, fontSize: scale(12),
    fontFamily: 'Kanit-Regular', color: '#9CA3AF',
  },
  googleBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#E5E7EB',
    borderRadius: 14, paddingVertical: 14,
  },
  googleText: {fontSize: scale(15), fontFamily: 'Nunito-Bold', color: '#374151'},
  signUpRow: {flexDirection: 'row', justifyContent: 'center', marginTop: 20},
  signUpGray: {fontSize: scale(13), fontFamily: 'Kanit-Regular', color: '#6B7280'},
  signUpBlue: {fontSize: scale(13), fontFamily: 'Nunito-Bold', color: color.primary},
  divRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, marginVertical: 16,
  },
  div: {flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.3)'},
  divText: {
    fontSize: scale(11), fontFamily: 'Kanit-Regular',
    color: 'rgba(255,255,255,0.7)', marginHorizontal: 10,
  },
  roleRow: {flexDirection: 'row', paddingHorizontal: 16, gap: 10},
  roleCard: {
    flex: 1, backgroundColor: '#fff', borderRadius: 14, padding: 14,
    alignItems: 'center', elevation: 3,
  },
  roleIcon: {
    width: 46, height: 46, borderRadius: 23,
    alignItems: 'center', justifyContent: 'center', marginBottom: 8,
  },
  roleLabel: {fontSize: scale(12), fontFamily: 'Nunito-Bold', marginBottom: 2},
  roleSub: {
    fontSize: scale(9), fontFamily: 'Kanit-Regular', color: '#9CA3AF', textAlign: 'center',
  },
  footer: {
    fontSize: scale(10), fontFamily: 'Kanit-Regular',
    color: 'rgba(255,255,255,0.6)', textAlign: 'center',
    marginTop: 16, paddingHorizontal: 16,
  },
});
