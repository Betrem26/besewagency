/**
 * LogIn Screen — phone + password + Continue with Google
 * Account API: POST /accounts/login { emailOrPhone, password }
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
import {useLocalization} from '../../Hooks/useContext/Preference';
import SuccessFailModal from '../../components/modal/SuccessFailModal';

const COUNTRY_CODE = '+251';

export default function LogIn({navigation}) {
  const {loginWithPhone} = useContext(AuthContext);
  const {translate} = useLocalization();
  const t = (k) => translate(`auth.${k}`);

  const [localPhone, setLocalPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [isLoading, setLoading] = useState(false);
  const [modal, setModal] = useState({visible: false, fail: false, title: '', message: ''});

  const showError = (msg) =>
    setModal({visible: true, fail: true, title: t('sign_in_failed'), message: msg});

  const fullPhone = () => {
    let local = localPhone.replace(/\D/g, '');
    if (local.startsWith('0')) local = local.slice(1);
    return `${COUNTRY_CODE}${local}`;
  };

  const handleLogin = async () => {
    const digits = localPhone.replace(/\D/g, '').replace(/^0/, '');
    if (digits.length < 9) {
      showError(t('invalid_phone'));
      return;
    }
    if (!password.trim()) {
      showError(t('enter_password_error'));
      return;
    }
    if (password.trim().length < 8) {
      showError(t('password_min_length'));
      return;
    }
    setLoading(true);
    // No appRole override — role is determined from stored registration data
    const result = await loginWithPhone(fullPhone(), password);
    setLoading(false);
    if (!result.success) {
      showError(result.message || 'Sign in failed. Please try again.');
    }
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
          <Text style={s.title}>{t('welcome_back')}</Text>
          <Text style={s.subtitle}>{t('sign_in_subtitle')}</Text>

          {/* Phone */}
          <Text style={s.label}>{t('phone_number')}</Text>
          <View style={s.field}>
            <MaterialCommunityIcons name="phone-outline" size={20} color="#9CA3AF" />
            <Text style={s.cc}>{COUNTRY_CODE}</Text>
            <TextInput
              style={s.input}
              placeholder="9XXXXXXXX"
              placeholderTextColor="#9CA3AF"
              value={localPhone}
              onChangeText={t2 => setLocalPhone(t2.replace(/[^\d]/g, '').slice(0, 10))}
              keyboardType="phone-pad"
              autoCorrect={false}
              maxLength={10}
            />
          </View>

          {/* Password */}
          <Text style={s.label}>{t('password')}</Text>
          <View style={s.field}>
            <MaterialCommunityIcons name="lock-outline" size={20} color="#9CA3AF" />
            <TextInput
              style={s.input}
              placeholder={t('enter_password')}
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
            <Text style={s.forgotText}>{t('forgot_password')}</Text>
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
                <Text style={s.signInText}>{t('sign_in')}</Text>
                <AntDesign name="arrowright" size={18} color="#fff" />
              </>
            )}
          </TouchableOpacity>

          {/* Divider */}
          <View style={s.orRow}>
            <View style={s.orLine} />
            <Text style={s.orText}>{t('or')}</Text>
            <View style={s.orLine} />
          </View>

          {/* Continue with Google */}
          <TouchableOpacity
            style={s.googleBtn}
            onPress={() => navigation.navigate('google-auth')}
            activeOpacity={0.88}>
            <MaterialCommunityIcons name="google" size={22} color="#EA4335" />
            <Text style={s.googleText}>{t('continue_with_google')}</Text>
          </TouchableOpacity>

          <View style={s.signUpRow}>
            <Text style={s.signUpGray}>{t('no_account')} </Text>
            <TouchableOpacity onPress={() => navigation.navigate('terms')}>
              <Text style={s.signUpBlue}>{t('create_account')}</Text>
            </TouchableOpacity>
          </View>
        </View>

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
  footer: {
    fontSize: scale(10), fontFamily: 'Kanit-Regular',
    color: 'rgba(255,255,255,0.6)', textAlign: 'center',
    marginTop: 16, paddingHorizontal: 16,
  },
});
