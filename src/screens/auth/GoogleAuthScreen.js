/**
 * Google OAuth via Account Service
 * Flow: GET /auth/google?prompt=select_account
 *    → Google consent
 *    → GET /auth/google/callback
 *    → redirect to frontend with JWT (access_token / refresh_token)
 */
import React, {useContext, useRef, useState} from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, StatusBar,
} from 'react-native';
import {WebView} from 'react-native-webview';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {scale} from 'react-native-size-matters';
import {color} from '../../styles/Styles';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {useLocalization} from '../../Hooks/useContext/Preference';
import SuccessFailModal from '../../components/modal/SuccessFailModal';
import {ACCOUNT_URL} from '../../config/api';

const ACCOUNT_HOST = ACCOUNT_URL.replace('https://', '');

function parseParams(url) {
  try {
    const qIndex = url.indexOf('?');
    const hIndex = url.indexOf('#');
    let query = '';
    if (qIndex >= 0) {
      query = url.slice(qIndex + 1, hIndex >= 0 && hIndex > qIndex ? hIndex : undefined);
    } else if (hIndex >= 0) {
      query = url.slice(hIndex + 1);
    }
    const params = {};
    query.split('&').forEach(pair => {
      if (!pair) return;
      const [k, v] = pair.split('=');
      if (k) params[decodeURIComponent(k)] = decodeURIComponent(v || '');
    });
    return params;
  } catch {
    return {};
  }
}

function extractAuthFromUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const params = parseParams(url);
  const access_token =
    params.access_token || params.accessToken || params.token || params.jwt;
  const refresh_token = params.refresh_token || params.refreshToken;
  if (!access_token) return null;

  let user = null;
  if (params.user) {
    try { user = JSON.parse(params.user); } catch (_) {}
  }
  if (!user && (params.party_id || params.profile_name || params.role)) {
    user = {
      party_id: params.party_id,
      profile_name: params.profile_name,
      role: params.role,
      status: params.status || 'active',
    };
  }
  return {access_token, refresh_token, user};
}

export default function GoogleAuthScreen({navigation}) {
  const {GOOGLE_AUTH_URL, loginWithGoogleTokens} = useContext(AuthContext);
  const {translate} = useLocalization();
  const t = (k) => translate(`auth.${k}`);
  const [loading, setLoading] = useState(true);
  const [finishing, setFinishing] = useState(false);
  const [modal, setModal] = useState({visible: false, fail: false, title: '', message: ''});
  const handled = useRef(false);

  const showError = (msg) =>
    setModal({visible: true, fail: true, title: t('google_signin_failed'), message: msg});

  const finishWithTokens = async (auth) => {
    if (handled.current) return;
    handled.current = true;
    setFinishing(true);
    const result = await loginWithGoogleTokens(auth);
    setFinishing(false);
    if (!result.success) {
      handled.current = false;
      showError(result.message || 'Could not complete Google sign-in.');
    }
    // success → AuthContext sets loggedIn → TopLevelStack remounts to app
  };

  const onNavChange = (navState) => {
    const url = navState?.url || '';
    // Still on Google or Account OAuth endpoints — keep going
    if (
      url.includes('accounts.google.com') ||
      url.includes(`${ACCOUNT_HOST}/auth/google`)
    ) {
      return;
    }
    const auth = extractAuthFromUrl(url);
    if (auth?.access_token) {
      finishWithTokens(auth);
    }
  };

  const onWebViewError = (syntheticEvent) => {
    const {nativeEvent} = syntheticEvent;
    // ERR_TIMED_OUT (-8) or any connection error — the emulator has no internet
    // Show a friendly message and go back instead of a broken white page
    setLoading(false);
    showError(
      'Google sign-in is not available in this environment.\n\nPlease use phone + password to sign in instead.',
    );
  };

  const onHttpError = (syntheticEvent) => {
    const {nativeEvent} = syntheticEvent;
    if (nativeEvent.statusCode >= 500) {
      setLoading(false);
      showError('Google sign-in is temporarily unavailable. Please use phone + password.');
    }
  };

  const onShouldStart = (request) => {
    const url = request?.url || '';
    const auth = extractAuthFromUrl(url);
    if (auth?.access_token) {
      finishWithTokens(auth);
      return false;
    }
    return true;
  };

  return (
    <View style={s.root}>
      <StatusBar backgroundColor={color.primary} barStyle="light-content" />
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()}>
          <AntDesign name="arrowleft" size={20} color="#fff" />
        </TouchableOpacity>
        <Text style={s.headerTitle}>{t('continue_with_google')}</Text>
        <View style={{width: 36}} />
      </View>

      {(loading || finishing) && (
        <View style={s.loading}>
          <ActivityIndicator color={color.primary} size="large" />
          <Text style={s.loadingText}>
            {finishing ? t('signing_in') : t('opening_google')}
          </Text>
        </View>
      )}

      <WebView
        source={{uri: GOOGLE_AUTH_URL}}
        onLoadStart={() => setLoading(true)}
        onLoadEnd={() => setLoading(false)}
        onNavigationStateChange={onNavChange}
        onShouldStartLoadWithRequest={onShouldStart}
        onError={onWebViewError}
        onHttpError={onHttpError}
        startInLoadingState
        javaScriptEnabled
        domStorageEnabled
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        style={s.webview}
      />

      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v => setModal(p => ({...p, visible: v}))}
        fail={modal.fail}
        title={modal.title}
        message={modal.message}
        handleClose={() => {
          setModal(p => ({...p, visible: false}));
          if (modal.fail) navigation.goBack();
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#fff'},
  header: {
    backgroundColor: color.primary,
    paddingTop: 48,
    paddingBottom: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: {
    fontSize: scale(16), fontFamily: 'Nunito-Bold', color: '#fff',
  },
  webview: {flex: 1},
  loading: {
    position: 'absolute', zIndex: 2, top: 100, left: 0, right: 0,
    alignItems: 'center', padding: 20,
  },
  loadingText: {
    marginTop: 10, fontSize: scale(13), fontFamily: 'Kanit-Regular', color: '#6B7280',
  },
});
